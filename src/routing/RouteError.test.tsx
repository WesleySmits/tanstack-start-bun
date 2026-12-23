// @vitest-environment happy-dom
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  notFound,
  Outlet,
} from '@tanstack/react-router';
import { describe, expect, it, vi } from 'vitest';

import { NotFoundPage } from '../components/pages/NotFoundPage';
import { renderRouter } from '../testing/render.test-utils';
import { RouteError } from './RouteError';

function renderRoute({
  loader = () => undefined,
  component = () => <h1>Recovered</h1>,
  path = '/failure',
}: {
  loader?: () => unknown;
  component?: () => React.JSX.Element;
  path?: string;
}) {
  const rootRoute = createRootRoute({ component: Outlet, loader: () => Promise.resolve({}), staleTime: Infinity });
  const route = createRoute({ getParentRoute: () => rootRoute, path: '/failure', loader, component });

  return renderRouter(
    createRouter({
      routeTree: rootRoute.addChildren([route]),
      history: createMemoryHistory({ initialEntries: [path] }),
      defaultErrorComponent: RouteError,
      defaultNotFoundComponent: () => <NotFoundPage />,
    }),
  );
}

function clickRetry(container: HTMLElement) {
  const button = container.querySelector('button');
  expect(button).not.toBeNull();
  button?.click();
}

describe('route fallbacks', () => {
  it('hides thrown data and reruns a failed loader on retry', async () => {
    const loader = vi.fn().mockRejectedValueOnce(new Error('secret-marker')).mockResolvedValue('safe');
    await using view = await renderRoute({ loader });
    expect(view.container.textContent).toContain('Something went wrong');
    expect(view.container.innerHTML).not.toContain('secret-marker');
    expect(view.container.querySelector('code')).toBeNull();
    await view.update(() => {
      clickRetry(view.container);
    });
    expect(loader).toHaveBeenCalledTimes(2);
    expect(view.container.textContent).toContain('Recovered');
  });

  it('resets a render boundary after the cause is resolved', async () => {
    let broken = true;
    await using view = await renderRoute({
      component: () => {
        if (broken) {
          throw new Error('render-secret-marker');
        }

        return <h1>Recovered render</h1>;
      },
    });
    expect(view.container.textContent).toContain('Something went wrong');
    broken = false;
    await view.update(() => {
      clickRetry(view.container);
    });
    expect(view.container.textContent).toContain('Recovered render');
  });

  it('ignores a second retry while one is running', async () => {
    let finish: (() => void) | undefined;
    const loader = vi
      .fn()
      .mockRejectedValueOnce('private-string')
      .mockImplementation(
        () =>
          new Promise<void>((resolve) => {
            finish = resolve;
          }),
      );
    await using view = await renderRoute({ loader });
    await view.update(() => {
      clickRetry(view.container);
      clickRetry(view.container);
    });
    expect(loader).toHaveBeenCalledTimes(2);
    expect(view.container.querySelector('button')?.disabled).toBe(true);
    await view.update(() => {
      finish?.();
    });
    expect(view.container.textContent).toContain('Recovered');
  });
});

describe('persistent errors', () => {
  it('shows a safe fallback again when retry also fails', async () => {
    const loader = vi.fn().mockRejectedValue({ token: 'secret-object-marker' });
    await using view = await renderRoute({ loader });
    await view.update(() => {
      clickRetry(view.container);
    });
    expect(loader).toHaveBeenCalledTimes(2);
    expect(view.container.textContent).toContain('Something went wrong');
    expect(view.container.querySelector('button')?.disabled).toBe(false);
    expect(view.container.querySelector('a')?.getAttribute('href')).toBe('/');
    expect(view.container.innerHTML).not.toContain('secret-object-marker');
  });
});

describe('not-found fallback', () => {
  it.each(['unknown URL', 'explicit notFound'])('handles %s without error actions', async (scenario) => {
    await using view = await renderRoute({
      path: scenario === 'unknown URL' ? '/missing' : '/failure',
      loader: () => notFound({ throw: true }),
    });
    expect(view.container.textContent).toContain('Page not found');
    expect(view.container.querySelector('button')).toBeNull();
    expect(view.container.querySelector('code')).toBeNull();
    expect(view.container.querySelector('[role="alert"]')).toBeNull();
    expect(view.container.querySelector('a')?.getAttribute('href')).toBe('/');
  });
});
