import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { ErrorPage } from './ErrorPage';

describe('ErrorPage reference', () => {
  it('omits the reference label and code when no reference exists', () => {
    const html = renderToStaticMarkup(<ErrorPage onRetry={() => undefined} retrying={false} />);
    expect(html).not.toContain('Reference');
    expect(html).not.toContain('<code');
  });

  it('renders a supplied reference as escaped text', () => {
    const html = renderToStaticMarkup(
      <ErrorPage onRetry={() => undefined} retrying={false} reference="<example-event>" />,
    );
    expect(html).toContain('<code>&lt;example-event&gt;</code>');
  });
});
