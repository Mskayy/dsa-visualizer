import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { Check, Copy } from 'lucide-react';
import type { CodeProgram } from '../../lib/cpp';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { Button } from '../controls/Button';
import { CodeLines } from './CodeLines';
import styles from './CodePanel.module.css';

const LINE_HEIGHT_PX = 22;

interface CodePanelProps {
  program: CodeProgram;
  activeLine: number | null;
}

export function CodePanel({ program, activeLine }: CodePanelProps) {
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const reducedMotion = useReducedMotion();
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  useLayoutEffect(() => {
    const el = scrollerRef.current;
    if (!el || activeLine === null || activeLine < 1) return;

    const padTop = 12;
    const lineTop = padTop + (activeLine - 1) * LINE_HEIGHT_PX;
    const lineBottom = lineTop + LINE_HEIGHT_PX;
    const viewTop = el.scrollTop;
    const viewHeight = el.clientHeight;
    const viewBottom = viewTop + viewHeight;

    if (lineTop < viewTop + 16 || lineBottom > viewBottom - 16) {
      const targetTop = Math.max(0, lineTop - viewHeight * 0.35);
      el.scrollTo({
        top: targetTop,
        behavior: reducedMotion ? 'auto' : 'smooth',
      });
    }
  }, [activeLine, program.id, reducedMotion]);

  const handleCopy = async () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    try {
      await navigator.clipboard.writeText(program.source);
      setCopyError(null);
      setCopied(true);
      timerRef.current = window.setTimeout(() => {
        setCopied(false);
        timerRef.current = null;
      }, 1600);
    } catch {
      setCopied(false);
      setCopyError('Copy failed. Select the code manually.');
    }
  };

  const indicatorStyle = {
    '--active-line': activeLine ?? 1,
  } as CSSProperties;

  return (
    <div className={styles.wrapper}>
      <div className={styles.header}>
        <div className={styles.meta}>
          <span className={styles.fileName}>{program.fileName}</span>
          <span className={styles.lang}>C++17</span>
        </div>
        <Button compact variant="ghost" onClick={handleCopy} aria-label="Copy C++ source code">
          {copied ? (
            <Check size={14} aria-hidden="true" />
          ) : (
            <Copy size={14} aria-hidden="true" />
          )}
          <span>{copied ? 'Copied' : 'Copy'}</span>
        </Button>
      </div>

      {copyError ? (
        <p className={styles.copyError} role="alert">
          {copyError}
        </p>
      ) : null}

      <div ref={scrollerRef} className={styles.scroller}>
        <pre
          className={styles.pre}
          translate="no"
          aria-label={`${program.fileName} C++17 source code`}
        >
          <div
            className={
              activeLine !== null && activeLine >= 1
                ? styles.indicator
                : `${styles.indicator} ${styles.indicatorHidden}`
            }
            style={indicatorStyle}
            aria-hidden="true"
          />
          <div className={styles.gutter} aria-hidden="true">
            {program.lines.map((_, idx) => {
              const num = idx + 1;
              const isActive = num === activeLine;
              return (
                <span
                  key={num}
                  className={isActive ? `${styles.lineNum} ${styles.lineNumActive}` : styles.lineNum}
                >
                  {num}
                </span>
              );
            })}
          </div>
          <CodeLines programId={program.id} lines={program.lines} />
        </pre>
      </div>
    </div>
  );
}
