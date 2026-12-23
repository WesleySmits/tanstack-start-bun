import { FeedbackLayout } from '../templates/FeedbackLayout';

export function NotFoundPage({ copy = feedbackCopy.notFound }: { copy?: typeof feedbackCopy.notFound }) {
  return (
    <FeedbackLayout title={copy.title} message={copy.message}>
      <a href="/">{copy.home}</a>
    </FeedbackLayout>
  );
}

import { feedbackCopy } from '../../content/feedback';
