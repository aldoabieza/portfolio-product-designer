import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { CaseStudyImage } from '../types';
import { SmartImage } from './SmartImage';
import { CaseVideoPlayer } from './CaseVideoPlayer';

interface StandardizationResultsTabsProps {
  onExpand?: (image: CaseStudyImage) => void;
}

type StandardizationTabId = 'audit' | 'results' | 'published';

const TABS: { id: StandardizationTabId; label: string }[] = [
  { id: 'audit', label: '01 Audit Findings' },
  { id: 'results', label: '02 Standarization Results' },
  { id: 'published', label: '03 Published Components' }
];

const AUDIT_IMAGE_URL = '/assets/aistudio/Screenshot_2026-11-12_at_15.57.54_980b766b.png';
const RESULTS_VIDEO_URL = '/assets/aistudio/Screen_Recording_2026-11-12_at_17.24.43_1a7d30ac.mov';
const PUBLISHED_IMAGE_URL = '/assets/aistudio/Screenshot_2026-12-17_at_14.35.47_e8494a58.png';

const AUDIT_BREAKDOWN = [
  { label: 'Component Structure', value: '173' },
  { label: 'Behaviour', value: '33' },
  { label: 'Copy', value: '42' },
  { label: 'Foundations', value: '88' }
];

const PUBLISHED_BREAKDOWN = [
  { label: 'Component Sets', value: '49' },
  { label: 'Variants', value: '585' },
  { label: 'Standalone Components', value: '44' }
];

export const StandardizationResultsTabs: React.FC<StandardizationResultsTabsProps> = ({
  onExpand
}) => {
  const [activeTab, setActiveTab] = useState<StandardizationTabId>('audit');

  return (
    <div className="std-tabs-card">
      {/* Segmented Tab Bar (consistent with Experiment tabs) */}
      <div className="std-tabs__bar-wrap">
        <div
          className="inconsistency-card__tabs std-tabs__bar"
          role="tablist"
          aria-label="Audit and Standardization Stages"
        >
          {TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <motion.button
                key={tab.id}
                type="button"
                role="tab"
                id={`std-tab-${tab.id}`}
                aria-selected={isActive}
                aria-controls={`std-tabpanel-${tab.id}`}
                onClick={() => setActiveTab(tab.id)}
                className={`inconsistency-card__tab ${
                  isActive ? 'inconsistency-card__tab--active' : ''
                }`}
                whileTap={!isActive ? { scale: 0.96 } : undefined}
                transition={{ duration: 0.15 }}
              >
                <span className="inconsistency-card__tab-label">{tab.label}</span>
                {isActive && (
                  <motion.div
                    layoutId="stdTabsUnderline"
                    className="inconsistency-card__tab-indicator"
                    transition={{
                      type: 'spring',
                      stiffness: 450,
                      damping: 32,
                      mass: 0.75
                    }}
                    aria-hidden="true"
                  />
                )}
              </motion.button>
            );
          })}
        </div>
      </div>

      {/* Tab Content Panel */}
      <div className="std-tabs__body">
        <AnimatePresence mode="wait">
          {activeTab === 'audit' && (
            <motion.div
              key="audit"
              role="tabpanel"
              id="std-tabpanel-audit"
              aria-labelledby="std-tab-audit"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
              className="std-tabs__panel"
            >
              <div className="std-tabs__split">
                <div className="std-tabs__media-col">
                  <figure
                    className="case__image-figure std-tabs__figure"
                    role="button"
                    tabIndex={0}
                    aria-label="Expand visual: Components Audit - DOKU"
                    onClick={() =>
                      onExpand?.({
                        url: AUDIT_IMAGE_URL,
                        caption: 'Components Audit — DOKU (List Audit)'
                      })
                    }
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onExpand?.({
                          url: AUDIT_IMAGE_URL,
                          caption: 'Components Audit — DOKU (List Audit)'
                        });
                      }
                    }}
                  >
                    <div className="case__image-container std-tabs__media-box">
                      <SmartImage
                        src={AUDIT_IMAGE_URL}
                        alt="Components Audit — DOKU Figma workspace"
                        loading="lazy"
                        reloadDescription="Reload image"
                      />
                    </div>
                  </figure>
                </div>

                <div className="std-tabs__stats-col">
                  <div className="std-tabs__stats-group">
                    <h6 className="std-tabs__heading">The Summary</h6>
                    <div className="std-tabs__metrics-grid std-tabs__metrics-grid--two">
                      <div className="std-tabs__metric-card">
                        <span className="std-tabs__metric-label">List of Audit Items</span>
                        <span className="std-tabs__metric-value">512</span>
                      </div>
                      <div className="std-tabs__metric-card">
                        <span className="std-tabs__metric-label">Inconsistent Items</span>
                        <span className="std-tabs__metric-value">336</span>
                      </div>
                    </div>
                  </div>

                  <div className="std-tabs__stats-group">
                    <h6 className="std-tabs__heading">The Details of Inconsistency</h6>
                    <div className="std-tabs__breakdown-list">
                      {AUDIT_BREAKDOWN.map((item) => (
                        <div key={item.label} className="std-tabs__breakdown-row">
                          <span className="std-tabs__breakdown-label">{item.label}</span>
                          <span className="std-tabs__breakdown-value">{item.value}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'results' && (
            <motion.div
              key="results"
              role="tabpanel"
              id="std-tabpanel-results"
              aria-labelledby="std-tab-results"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
              className="std-tabs__panel"
            >
              <p className="std-tabs__description">
                Each component was documented with guidelines tailored to its specific needs,
                covering relevant specifications such as anatomy, variants, behavior, and usage
                considerations.
              </p>

              <figure
                className="case__image-figure std-tabs__figure std-tabs__video-figure"
                data-preview-label="preview video"
                role="button"
                tabIndex={0}
                aria-label="Preview video: Card Component Standardization Guidelines"
                onClick={() =>
                  onExpand?.({
                    url: RESULTS_VIDEO_URL,
                    caption: 'Component Guidelines — Card Anatomy, Variant, Layout & Pattern',
                    mediaType: 'video'
                  })
                }
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onExpand?.({
                      url: RESULTS_VIDEO_URL,
                      caption: 'Component Guidelines — Card Anatomy, Variant, Layout & Pattern',
                      mediaType: 'video'
                    });
                  }
                }}
              >
                <div className="std-tabs__video-wrap">
                  <CaseVideoPlayer
                    video={{
                      url: RESULTS_VIDEO_URL,
                      title: 'Component Guidelines — Card Anatomy, Variant, Layout & Pattern'
                    }}
                    hideHeader
                    hideControls
                  />
                </div>
              </figure>
            </motion.div>
          )}

          {activeTab === 'published' && (
            <motion.div
              key="published"
              role="tabpanel"
              id="std-tabpanel-published"
              aria-labelledby="std-tab-published"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
              className="std-tabs__panel"
            >
              <p className="std-tabs__description">
                The updated Design System Library offers a more structured and reusable component
                system. Selected components such as Cards use the Atomic Design approach,
                providing customizable templates that help designers maintain consistency and
                reduce repetitive work.
              </p>

              <div className="std-tabs__split">
                <div className="std-tabs__media-col">
                  <figure
                    className="case__image-figure std-tabs__figure"
                    role="button"
                    tabIndex={0}
                    aria-label="Expand visual: UI Components v 1.0.0"
                    onClick={() =>
                      onExpand?.({
                        url: PUBLISHED_IMAGE_URL,
                        caption: 'UI Components v 1.0.0 — Design System Library'
                      })
                    }
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onExpand?.({
                          url: PUBLISHED_IMAGE_URL,
                          caption: 'UI Components v 1.0.0 — Design System Library'
                        });
                      }
                    }}
                  >
                    <div className="case__image-container std-tabs__media-box">
                      <SmartImage
                        src={PUBLISHED_IMAGE_URL}
                        alt="UI Components v 1.0.0 — Design System Library in Figma"
                        loading="lazy"
                        reloadDescription="Reload image"
                      />
                    </div>
                  </figure>
                </div>

                <div className="std-tabs__stats-col">
                  <div className="std-tabs__stats-group">
                    <h6 className="std-tabs__heading">The Design System Library</h6>
                    <div className="std-tabs__metrics-grid std-tabs__metrics-grid--one">
                      <div className="std-tabs__metric-card">
                        <span className="std-tabs__metric-label">Total Components</span>
                        <span className="std-tabs__metric-value">629</span>
                      </div>
                    </div>
                  </div>

                  <div className="std-tabs__stats-group">
                    <h6 className="std-tabs__heading">Component Breakdown</h6>
                    <div className="std-tabs__breakdown-list">
                      {PUBLISHED_BREAKDOWN.map((item) => (
                        <div key={item.label} className="std-tabs__breakdown-row">
                          <span className="std-tabs__breakdown-label">{item.label}</span>
                          <span className="std-tabs__breakdown-value">{item.value}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default StandardizationResultsTabs;
