import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, ZoomIn, ZoomOut, RotateCcw } from 'lucide-react';

export interface ImagePreviewData {
  url: string;
  alt?: string;
  title?: string;
  subtitle?: string;
  bgTone?: string;
  mediaType?: 'image' | 'video';
}

interface ImagePreviewLightboxProps {
  image: ImagePreviewData | null;
  onClose: () => void;
}

const MIN_ZOOM = 0.1;
const MAX_ZOOM = 3;

export const ImagePreviewLightbox: React.FC<ImagePreviewLightboxProps> = ({
  image,
  onClose
}) => {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const [naturalSize, setNaturalSize] = useState<{ width: number; height: number } | null>(null);
  const [fitScale, setFitScale] = useState<number>(1);
  const [zoom, setZoom] = useState<number>(1);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [viewportSize, setViewportSize] = useState<{ width: number; height: number }>({
    width: typeof window !== 'undefined' ? window.innerWidth : 1200,
    height: typeof window !== 'undefined' ? window.innerHeight : 800
  });

  // Always-fresh refs so rapid wheel/pinch/keyboard events never read stale closure values
  const zoomRef = useRef<number>(1);
  const naturalSizeRef = useRef<{ width: number; height: number } | null>(null);
  const initializedUrlRef = useRef<string | null>(null);

  const dragStateRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    scrollLeft: number;
    scrollTop: number;
  }>({
    active: false,
    startX: 0,
    startY: 0,
    scrollLeft: 0,
    scrollTop: 0
  });

  const computeFitScale = useCallback((natW: number, natH: number) => {
    const vp = viewportRef.current;
    const vpW = vp && vp.clientWidth > 0 ? vp.clientWidth : window.innerWidth;
    const vpH = vp && vp.clientHeight > 0 ? vp.clientHeight : window.innerHeight - 68;
    const pad = window.innerWidth <= 640 ? 32 : 56;
    const availW = Math.max(160, vpW - pad);
    const availH = Math.max(160, vpH - pad);
    return Math.max(MIN_ZOOM, Math.min(availW / natW, availH / natH, 1));
  }, []);

  // Reset state whenever image opens, closes, or switches URL
  useEffect(() => {
    if (!image) {
      naturalSizeRef.current = null;
      initializedUrlRef.current = null;
      zoomRef.current = 1;
      setNaturalSize(null);
      setFitScale(1);
      setZoom(1);
      setIsDragging(false);
      return;
    }

    naturalSizeRef.current = null;
    initializedUrlRef.current = null;
    zoomRef.current = 1;
    setNaturalSize(null);
    setFitScale(1);
    setZoom(1);
    setIsDragging(false);

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const updateVpSize = () => {
      if (viewportRef.current) {
        setViewportSize({
          width: viewportRef.current.clientWidth,
          height: viewportRef.current.clientHeight
        });
      }
    };

    requestAnimationFrame(updateVpSize);
    window.addEventListener('resize', updateVpSize);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('resize', updateVpSize);
    };
  }, [image?.url]);

  // Apply zoom smoothly while preserving focal point (cursor coordinates or viewport center)
  const applyZoom = useCallback(
    (
      targetZoom: number,
      options?: {
        resetScrollTopOnExpand?: boolean;
        clientX?: number;
        clientY?: number;
      }
    ) => {
      const clamped = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Math.round(targetZoom * 10000) / 10000));
      const vp = viewportRef.current;
      const nat = naturalSizeRef.current;
      const prevZoom = zoomRef.current || 1;

      zoomRef.current = clamped;
      setZoom(clamped);

      if (!vp || !nat) {
        return;
      }

      const prevStageW = nat.width * prevZoom;
      const prevStageH = nat.height * prevZoom;
      const wasFitting = prevStageW <= vp.clientWidth && prevStageH <= vp.clientHeight;

      let anchorOffsetX = vp.clientWidth / 2;
      let anchorOffsetY = vp.clientHeight / 2;

      if (typeof options?.clientX === 'number' && typeof options?.clientY === 'number') {
        const rect = vp.getBoundingClientRect();
        anchorOffsetX = Math.max(0, Math.min(vp.clientWidth, options.clientX - rect.left));
        anchorOffsetY = Math.max(0, Math.min(vp.clientHeight, options.clientY - rect.top));
      }

      const prevPointX = vp.scrollLeft + anchorOffsetX;
      const prevPointY = vp.scrollTop + anchorOffsetY;

      const ratioX = prevStageW > vp.clientWidth ? prevPointX / prevStageW : 0.5;
      const ratioY = prevStageH > vp.clientHeight ? prevPointY / prevStageH : 0.5;

      requestAnimationFrame(() => {
        const el = viewportRef.current;
        if (!el) return;
        const newStageW = nat.width * clamped;
        const newStageH = nat.height * clamped;

        if (wasFitting && options?.resetScrollTopOnExpand && typeof options?.clientX !== 'number') {
          el.scrollLeft = Math.max(0, (el.scrollWidth - el.clientWidth) / 2);
          el.scrollTop = 0;
        } else {
          el.scrollLeft = Math.max(0, ratioX * newStageW - anchorOffsetX);
          el.scrollTop = Math.max(0, ratioY * newStageH - anchorOffsetY);
        }
      });
    },
    []
  );

  // Gradual integer-percentage manual zoom in (+5% to +10% per click, never double-jumps)
  const handleManualZoomIn = useCallback(() => {
    if (!naturalSizeRef.current) return;
    const currentPct = Math.round(zoomRef.current * 100);
    const next10 = Math.ceil((currentPct + 1) / 10) * 10;
    const nextPct = next10 - currentPct >= 5 ? next10 : currentPct + 10;
    applyZoom(Math.min(MAX_ZOOM, nextPct / 100), { resetScrollTopOnExpand: true });
  }, [applyZoom]);

  // Gradual integer-percentage manual zoom out (-5% to -10% per click, never double-jumps)
  const handleManualZoomOut = useCallback(() => {
    if (!naturalSizeRef.current) return;
    const currentPct = Math.round(zoomRef.current * 100);
    const prev10 = Math.floor((currentPct - 1) / 10) * 10;
    const nextPct = currentPct - prev10 >= 5 ? prev10 : currentPct - 10;
    applyZoom(Math.max(MIN_ZOOM, nextPct / 100), { resetScrollTopOnExpand: false });
  }, [applyZoom]);

  const handleResetFit = useCallback(() => {
    if (!naturalSizeRef.current) return;
    applyZoom(fitScale, { resetScrollTopOnExpand: false });
  }, [fitScale, applyZoom]);

  // Keyboard shortcuts: Esc, +, -, 0
  useEffect(() => {
    if (!image) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === '+' || e.key === '=') {
        e.preventDefault();
        handleManualZoomIn();
      } else if (e.key === '-' || e.key === '_') {
        e.preventDefault();
        handleManualZoomOut();
      } else if (e.key === '0') {
        e.preventDefault();
        handleResetFit();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [image, onClose, handleManualZoomIn, handleManualZoomOut, handleResetFit]);

  const syncNaturalSize = useCallback(
    (natW: number, natH: number, url: string) => {
      if (!natW || !natH) return;
      if (initializedUrlRef.current === url) return;
      initializedUrlRef.current = url;

      const size = { width: natW, height: natH };
      naturalSizeRef.current = size;
      setNaturalSize(size);

      const computedFit = computeFitScale(natW, natH);
      setFitScale(computedFit);
      zoomRef.current = computedFit;
      setZoom(computedFit);

      if (viewportRef.current) {
        viewportRef.current.scrollLeft = 0;
        viewportRef.current.scrollTop = 0;
        setViewportSize({
          width: viewportRef.current.clientWidth,
          height: viewportRef.current.clientHeight
        });
      }
    },
    [computeFitScale]
  );

  // Handle cached images or pre-loaded videos
  useEffect(() => {
    if (!image) return;
    const url = image.url;
    const raf = requestAnimationFrame(() => {
      if (image.mediaType === 'video') {
        const vid = videoRef.current;
        if (vid && vid.readyState >= 1 && vid.videoWidth > 0) {
          syncNaturalSize(vid.videoWidth, vid.videoHeight, url);
        }
      } else {
        const el = imgRef.current;
        if (el && el.complete && el.naturalWidth > 0) {
          syncNaturalSize(el.naturalWidth, el.naturalHeight, url);
        }
      }
    });
    return () => cancelAnimationFrame(raf);
  }, [image?.url, image?.mediaType, syncNaturalSize]);

  const handleImageLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
    if (!image) return;
    syncNaturalSize(e.currentTarget.naturalWidth, e.currentTarget.naturalHeight, image.url);
  };

  const handleVideoLoadedMetadata = (e: React.SyntheticEvent<HTMLVideoElement>) => {
    if (!image) return;
    syncNaturalSize(e.currentTarget.videoWidth, e.currentTarget.videoHeight, image.url);
  };

  // Non-passive wheel listener for smooth, controlled trackpad pinch / Ctrl+wheel zooming
  useEffect(() => {
    const vp = viewportRef.current;
    if (!image || !vp) return;

    const handleNativeWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      if (!naturalSizeRef.current) return;

      let dy = e.deltaY;
      if (e.deltaMode === 1) dy *= 16;
      else if (e.deltaMode === 2) dy *= window.innerHeight;

      // Clamp per-event delta so fast wheel ticks or pinch bursts never jump straight to >100%
      const clampedDy = Math.max(-36, Math.min(36, dy));
      const factor = Math.exp(-clampedDy * 0.0025);
      const nextZoom = zoomRef.current * factor;

      applyZoom(nextZoom, {
        clientX: e.clientX,
        clientY: e.clientY
      });
    };

    vp.addEventListener('wheel', handleNativeWheel, { passive: false });
    return () => {
      vp.removeEventListener('wheel', handleNativeWheel);
    };
  }, [image, applyZoom]);

  const renderedWidth = naturalSize ? Math.round(naturalSize.width * zoom) : undefined;
  const renderedHeight = naturalSize ? Math.round(naturalSize.height * zoom) : undefined;
  const canPan =
    Boolean(renderedWidth && renderedHeight) &&
    ((renderedWidth ?? 0) > viewportSize.width - 16 ||
      (renderedHeight ?? 0) > viewportSize.height - 16);

  // Drag-to-pan handlers for smooth 4-direction panning
  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!canPan || e.button !== 0 || !viewportRef.current) return;
    // Allow interacting with native video control bar at the bottom of video previews
    if (image?.mediaType === 'video' && e.target instanceof HTMLVideoElement) {
      const rect = e.target.getBoundingClientRect();
      if (rect.bottom - e.clientY <= 52) {
        return;
      }
    }
    e.preventDefault();
    dragStateRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      scrollLeft: viewportRef.current.scrollLeft,
      scrollTop: viewportRef.current.scrollTop
    };
    setIsDragging(true);
  };

  useEffect(() => {
    if (!isDragging) return;

    const handleMouseMove = (e: MouseEvent) => {
      if (!dragStateRef.current.active || !viewportRef.current) return;
      const dx = e.clientX - dragStateRef.current.startX;
      const dy = e.clientY - dragStateRef.current.startY;
      viewportRef.current.scrollLeft = dragStateRef.current.scrollLeft - dx;
      viewportRef.current.scrollTop = dragStateRef.current.scrollTop - dy;
    };

    const handleMouseUp = () => {
      dragStateRef.current.active = false;
      setIsDragging(false);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging]);

  const zoomPercent = Math.round(zoom * 100);
  const isReady = Boolean(naturalSize);
  const is50Active = isReady && zoomPercent === 50;
  const is100Active = isReady && zoomPercent === 100;

  return (
    <AnimatePresence>
      {image && (
        <motion.div
          className="preview-lightbox"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-label={image.title || image.alt || 'Image preview'}
        >
          {/* Top Controls Toolbar */}
          <div
            className="preview-lightbox__toolbar"
            onClick={(e) => e.stopPropagation()}
          >
            {image.subtitle && (
              <div className="preview-lightbox__meta">
                <span className="preview-lightbox__subtitle">{image.subtitle}</span>
              </div>
            )}

            <div className="preview-lightbox__controls">
              {/* Two Zoom-In Preset Options: 50% and 100% only */}
              <div className="preview-lightbox__presets" role="group" aria-label="Zoom presets">
                <button
                  type="button"
                  disabled={!isReady}
                  onClick={() => applyZoom(0.5, { resetScrollTopOnExpand: true })}
                  className={`preview-lightbox__preset-btn ${is50Active ? 'is-active' : ''}`}
                  aria-pressed={is50Active}
                  title="Zoom to 50%"
                >
                  50%
                </button>
                <button
                  type="button"
                  disabled={!isReady}
                  onClick={() => applyZoom(1, { resetScrollTopOnExpand: true })}
                  className={`preview-lightbox__preset-btn ${is100Active ? 'is-active' : ''}`}
                  aria-pressed={is100Active}
                  title="Zoom to 100%"
                >
                  100%
                </button>
              </div>

              <span className="preview-lightbox__divider" aria-hidden="true" />

              {/* Manual Zoom Out / Current % / Zoom In */}
              <div className="preview-lightbox__manual" role="group" aria-label="Manual zoom controls">
                <button
                  type="button"
                  onClick={handleManualZoomOut}
                  disabled={!isReady || zoom <= MIN_ZOOM + 0.005}
                  className="preview-lightbox__icon-btn"
                  aria-label="Zoom out"
                  title="Zoom out (-)"
                >
                  <ZoomOut size={15} />
                </button>

                <button
                  type="button"
                  disabled={!isReady}
                  onClick={handleResetFit}
                  className="preview-lightbox__zoom-readout"
                  aria-label={isReady ? `Current zoom ${zoomPercent}%. Click to fit screen` : 'Loading image'}
                  title="Click to reset fit to screen (0)"
                >
                  <span>{isReady ? `${zoomPercent}%` : '—'}</span>
                  {isReady && Math.abs(zoom - fitScale) > 0.02 && (
                    <RotateCcw size={11} className="preview-lightbox__reset-icon" aria-hidden="true" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleManualZoomIn}
                  disabled={!isReady || zoom >= MAX_ZOOM - 0.005}
                  className="preview-lightbox__icon-btn"
                  aria-label="Zoom in"
                  title="Zoom in (+)"
                >
                  <ZoomIn size={15} />
                </button>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="preview-lightbox__icon-btn preview-lightbox__icon-btn--close"
                aria-label="Close image preview"
                title="Close (Esc)"
              >
                <X size={18} strokeWidth={2.2} />
              </button>
            </div>
          </div>

          {/* 4-Way Scrollable & Draggable Viewport */}
          <div
            ref={viewportRef}
            className="preview-lightbox__viewport"
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                onClose();
              }
            }}
          >
            <div
              className="preview-lightbox__stage"
              onClick={(e) => e.stopPropagation()}
              onMouseDown={handleMouseDown}
              style={{
                backgroundColor: image.bgTone || 'transparent',
                cursor: canPan ? (isDragging ? 'grabbing' : 'grab') : 'default'
              }}
            >
              {image.mediaType === 'video' ? (
                <video
                  ref={videoRef}
                  src={image.url}
                  controls
                  autoPlay
                  loop
                  muted
                  playsInline
                  onLoadedMetadata={handleVideoLoadedMetadata}
                  className={`preview-lightbox__img ${!naturalSize ? 'preview-lightbox__img--loading' : ''}`}
                  style={
                    naturalSize
                      ? {
                          width: `${renderedWidth}px`,
                          height: `${renderedHeight}px`
                        }
                      : undefined
                  }
                />
              ) : (
                <img
                  ref={imgRef}
                  src={image.url}
                  alt={image.alt || image.title || 'Preview image'}
                  referrerPolicy="no-referrer"
                  draggable={false}
                  onLoad={handleImageLoad}
                  className={`preview-lightbox__img ${!naturalSize ? 'preview-lightbox__img--loading' : ''}`}
                  style={
                    naturalSize
                      ? {
                          width: `${renderedWidth}px`,
                          height: `${renderedHeight}px`
                        }
                      : undefined
                  }
                />
              )}
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default ImagePreviewLightbox;
