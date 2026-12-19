import { useId, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import type { CodeProgram } from '../../lib/cpp';
import type { EventKind } from '../../types/execution';
import { CodePanel } from '../code-panel/CodePanel';
import { Legend } from '../explanation/Legend';
import type { LegendItem } from '../explanation/Legend';
import { Metrics } from '../explanation/Metrics';
import type { MetricItem } from '../explanation/Metrics';
import { StatusLine } from '../explanation/StatusLine';
import { StudyPanel } from '../explanation/StudyPanel';
import type { StudyNotes } from '../explanation/StudyPanel';
import styles from './VisualizerShell.module.css';

interface VisualizerShellProps {
  toolbar?: ReactNode;
  stage: ReactNode;
  extraBelowStage?: ReactNode;
  legend?: ReadonlyArray<LegendItem>;
  status: {
    kind: EventKind;
    description: string;
  };
  metrics?: ReadonlyArray<MetricItem>;
  controls: ReactNode;
  transport?: ReactNode;
  program: CodeProgram;
  activeLine: number | null;
  study: StudyNotes;
}

export function VisualizerShell({
  toolbar,
  stage,
  extraBelowStage,
  legend,
  status,
  metrics,
  controls,
  transport,
  program,
  activeLine,
  study,
}: VisualizerShellProps) {
  const reducedMotion = useReducedMotion();
  const [rightTab, setRightTab] = useState<'code' | 'study'>('code');
  const codeTabId = useId();
  const studyTabId = useId();
  const codePanelId = useId();
  const studyPanelId = useId();
  const stageSectionRef = useRef<HTMLDivElement | null>(null);
  const controlsSectionRef = useRef<HTMLDivElement | null>(null);
  const codeSectionRef = useRef<HTMLElement | null>(null);

  const jumpTo = (el: HTMLElement | null) => {
    el?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
  };

  return (
    <div className={styles.grid}>
      <nav className={styles.mobileJump} aria-label="Jump to section">
        <button
          type="button"
          className={styles.jumpBtn}
          onClick={() => jumpTo(stageSectionRef.current)}
        >
          Visualizer
        </button>
        <button
          type="button"
          className={styles.jumpBtn}
          onClick={() => jumpTo(controlsSectionRef.current)}
        >
          Controls
        </button>
        <button
          type="button"
          className={styles.jumpBtn}
          onClick={() => {
            setRightTab('code');
            jumpTo(codeSectionRef.current);
          }}
        >
          C++17 code
        </button>
      </nav>

      <section className={`glass-panel ${styles.leftPanel}`} aria-label="Interactive visualizer">
        {toolbar ? <div className={styles.toolbar}>{toolbar}</div> : null}

        <div ref={stageSectionRef} className={styles.stage}>
          {stage}
        </div>

        {extraBelowStage}

        <div className={styles.metaBand}>
          {legend && legend.length > 0 ? <Legend items={legend} /> : null}
          <StatusLine kind={status.kind} description={status.description} />
          {metrics && metrics.length > 0 ? <Metrics items={metrics} /> : null}
        </div>

        <div ref={controlsSectionRef} className={styles.controls}>
          {controls}
        </div>

        {transport}
      </section>

      <aside
        ref={codeSectionRef}
        className={`glass-panel ${styles.rightPanel}`}
        aria-label="Source code and study notes"
      >
        <div role="tablist" aria-label="Reference panel" className={styles.tabBar}>
          <button
            id={codeTabId}
            type="button"
            role="tab"
            aria-selected={rightTab === 'code'}
            aria-controls={codePanelId}
            className={rightTab === 'code' ? `${styles.tab} ${styles.tabActive}` : styles.tab}
            onClick={() => setRightTab('code')}
          >
            C++17 source
          </button>
          <button
            id={studyTabId}
            type="button"
            role="tab"
            aria-selected={rightTab === 'study'}
            aria-controls={studyPanelId}
            className={rightTab === 'study' ? `${styles.tab} ${styles.tabActive}` : styles.tab}
            onClick={() => setRightTab('study')}
          >
            Study notes
          </button>
        </div>

        <div
          id={codePanelId}
          role="tabpanel"
          aria-labelledby={codeTabId}
          hidden={rightTab !== 'code'}
          className={styles.tabPanel}
        >
          <CodePanel program={program} activeLine={activeLine} />
        </div>

        <div
          id={studyPanelId}
          role="tabpanel"
          aria-labelledby={studyTabId}
          hidden={rightTab !== 'study'}
          className={styles.tabPanel}
        >
          <StudyPanel notes={study} />
        </div>
      </aside>
    </div>
  );
}
