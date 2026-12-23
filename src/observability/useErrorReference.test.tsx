// @vitest-environment happy-dom
import { StrictMode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ServerFailure } from '../routing/ServerFailure';
import { hydrate, render } from '../testing/render.test-utils';
import { useErrorReference } from './useErrorReference';

const sdk = vi.hoisted(() => ({ captureException: vi.fn(), isEnabled: vi.fn(() => true) }));
const client = vi.hoisted(() => ({ getBrowserSentry: vi.fn() }));
vi.mock('@sentry/tanstackstart-react', () => sdk);
vi.mock('./client', () => client);

function Reference({ error }: { error: unknown }) {
  const reference = useErrorReference(error);

  return <div>{reference ? <code>{reference}</code> : null}</div>;
}

beforeEach(async () => {
  vi.resetModules();
  sdk.captureException.mockReset().mockReturnValue('event-id');
  sdk.isEnabled.mockReset().mockReturnValue(true);
  const browser = await import('./browser');
  client.getBrowserSentry.mockReset().mockResolvedValue(browser);
});
describe('error references', () => {
  it.each([new Error('browser failure'), 'primitive failure'])(
    'reports one occurrence once in StrictMode',
    async (error) => {
      await using view = await render(
        <StrictMode>
          <Reference error={error} />
        </StrictMode>,
      );
      expect(sdk.captureException).toHaveBeenCalledOnce();
      expect(view.container.querySelector('code')?.textContent).toBe('event-id');
    },
  );

  it.each(['absent', 'disabled', 'failed'])('omits references when the SDK is %s', async (scenario) => {
    if (scenario === 'absent') {
      client.getBrowserSentry.mockResolvedValue(undefined);
    }

    if (scenario === 'disabled') {
      sdk.isEnabled.mockReturnValue(false);
    }

    if (scenario === 'failed') {
      client.getBrowserSentry.mockRejectedValue(new Error('SDK failed'));
    }

    await using view = await render(<Reference error={new Error('failure')} />);
    expect(view.container.querySelector('code')).toBeNull();
    expect(sdk.captureException).not.toHaveBeenCalled();
  });

  it('hydrates without a mismatch and reveals a server reference without recapturing', async () => {
    await using view = await hydrate(<Reference error={new ServerFailure('server-event-id')} />);
    expect(view.serverHtml).not.toContain('<code');
    expect(view.container.querySelector('code')?.textContent).toBe('server-event-id');
    expect(sdk.captureException).not.toHaveBeenCalled();
  });
});

describe('reporting lifecycle', () => {
  it('keeps a late SDK result from restoring an old reference', async () => {
    const browser = await import('./browser');
    let finish: ((value: typeof browser) => void) | undefined;
    client.getBrowserSentry.mockReturnValueOnce(
      new Promise<typeof browser>((resolve) => {
        finish = resolve;
      }),
    );
    await using view = await render(<Reference error={new Error('old')} />);
    await view.rerender(<Reference error={new ServerFailure('new-event-id')} />);
    await view.update(() => {
      finish?.(browser);
    });
    expect(view.container.querySelector('code')?.textContent).toBe('new-event-id');
  });

  it('reuses the buffered event but reports a fresh identical failure separately', async () => {
    const browser = await import('./browser');
    const first = new Error('same message');
    browser.reportUnhandled(first);
    expect(browser.report(first)).toBe('event-id');
    sdk.captureException.mockReturnValueOnce('retry-event-id');
    expect(browser.report(new Error('same message'))).toBe('retry-event-id');
    expect(sdk.captureException).toHaveBeenCalledTimes(2);
  });
});
