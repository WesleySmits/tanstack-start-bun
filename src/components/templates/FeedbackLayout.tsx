import type { ReactNode } from 'react';

import styles from './FeedbackLayout.module.css';

export function FeedbackLayout({
  title,
  message,
  children,
}: Readonly<{ title: string; message: string; children: ReactNode }>) {
  return (
    <main className={styles.page}>
      <div className={styles.content}>
        <h1>{title}</h1>
        <p>{message}</p>
        {children}
      </div>
    </main>
  );
}
