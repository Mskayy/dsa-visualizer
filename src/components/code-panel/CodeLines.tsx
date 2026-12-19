import { memo, useMemo } from 'react';
import { tokenizeProgram } from './highlightCpp';
import type { TokenKind } from './highlightCpp';
import styles from './CodePanel.module.css';

const TOKEN_CLASS: Record<TokenKind, string> = {
  comment: styles.tokComment,
  preproc: styles.tokPreproc,
  string: styles.tokString,
  number: styles.tokNumber,
  keyword: styles.tokKeyword,
  type: styles.tokType,
  fn: styles.tokFn,
  plain: styles.tokPlain,
};

interface CodeLinesProps {
  programId: string;
  lines: readonly string[];
}

export const CodeLines = memo(function CodeLines({ programId, lines }: CodeLinesProps) {
  const tokenized = useMemo(() => tokenizeProgram(programId, lines), [programId, lines]);

  return (
    <div className={styles.codeBody}>
      {tokenized.map((tokens, i) => (
        <span key={i} className={styles.line}>
          {tokens.map((tok, j) => (
            <span key={j} className={TOKEN_CLASS[tok.kind]}>
              {tok.text}
            </span>
          ))}
          {tokens.length === 1 && tokens[0].text === '' ? '\u00A0' : null}
        </span>
      ))}
    </div>
  );
});
