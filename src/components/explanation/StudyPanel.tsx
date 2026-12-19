import styles from './StudyPanel.module.css';

export interface StudyNotes {
  title: string;
  whatItIs: string;
  howItWorks: ReadonlyArray<string>;
  whyUsed: string;
  example: string;
  complexity: ReadonlyArray<{ label: string; value: string }>;
  space: string;
  keyOperations: ReadonlyArray<string>;
}

export function StudyPanel({ notes }: { notes: StudyNotes }) {
  return (
    <article className={styles.panel}>
      <section className={styles.section}>
        <h3 className={styles.heading}>What it is</h3>
        <p className={styles.body}>{notes.whatItIs}</p>
      </section>

      <section className={styles.section}>
        <h3 className={styles.heading}>How it works</h3>
        <ol className={styles.steps}>
          {notes.howItWorks.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      </section>

      <section className={styles.section}>
        <h3 className={styles.heading}>Why it’s used</h3>
        <p className={styles.body}>{notes.whyUsed}</p>
        <p className={styles.example}>{notes.example}</p>
      </section>

      <section className={styles.section}>
        <h3 className={styles.heading}>Complexity</h3>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Operation or case</th>
              <th>Cost</th>
            </tr>
          </thead>
          <tbody>
            {notes.complexity.map((row) => (
              <tr key={row.label}>
                <td>{row.label}</td>
                <td>{row.value}</td>
              </tr>
            ))}
            <tr>
              <td>Space</td>
              <td>{notes.space}</td>
            </tr>
          </tbody>
        </table>
      </section>

      <section className={styles.section}>
        <h3 className={styles.heading}>Key operations</h3>
        <ul className={styles.ops}>
          {notes.keyOperations.map((op) => (
            <li key={op} className={styles.opTag}>
              {op}
            </li>
          ))}
        </ul>
      </section>
    </article>
  );
}
