import { FeedbackLayout } from '../templates/FeedbackLayout';

import styles from '../templates/FeedbackLayout.module.css';

export function ErrorPage({
  onRetry,
  retrying,
  reference,
  copy = feedbackCopy.error,
}: Readonly<{ onRetry: () => void; retrying: boolean; reference?: string; copy?: typeof feedbackCopy.error }>) {
  return (
    <FeedbackLayout title={copy.title} message={copy.message}>
      <div className={styles.actions}>
        <button type="button" disabled={retrying} onClick={onRetry}>
          {retrying ? copy.retrying : copy.retry}
        </button>
        <a href="/">{copy.home}</a>
      </div>
      {reference ? (
        <p className={styles.reference}>
          {copy.reference} <code>{reference}</code>
        </p>
      ) : null}
    </FeedbackLayout>
  );
}

import { feedbackCopy } from '../../content/feedback';
