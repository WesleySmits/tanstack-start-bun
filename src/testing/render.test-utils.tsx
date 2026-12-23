import {
  type AnyRouter,
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterContextProvider,
  RouterProvider,
} from '@tanstack/react-router';
import { act, type ReactNode } from 'react';
import { createRoot, hydrateRoot, type Root } from 'react-dom/client';
import { renderToString } from 'react-dom/server';

/**
 * A mounted test tree. Declare it with `await using` so it unmounts, leaves the document and
 * releases the act flag when the scope exits, including through a failed assertion.
 */
export interface Rendered extends AsyncDisposable {
  readonly container: HTMLElement;
  /** Runs `action` inside `act`, flushes one microtask and rejects if React recovered from an error. */
  update(action: () => unknown): Promise<void>;
}

export interface RenderedElement extends Rendered {
  rerender(ui: ReactNode): Promise<void>;
}

export interface HydratedElement extends RenderedElement {
  readonly serverHtml: string;
}

interface RenderOptions {
  /** Initial memory-history entry. Defaults to `/`. */
  path?: string;
}

type CreateRoot = (container: HTMLElement, options: { onRecoverableError: (error: unknown) => void }) => Root;

const actFlag = 'IS_REACT_ACT_ENVIRONMENT';
let actOwners = 0;
let previousActFlag: PropertyDescriptor | undefined;

/**
 * Renders `ui` with a memory router's context, so links and router hooks work. There is no route
 * matching or route error boundary: a render error rejects instead of becoming a fallback page.
 */
export async function render(ui: ReactNode, { path = '/' }: RenderOptions = {}): Promise<RenderedElement> {
  const wrap = await loadMemoryRouter(path);

  return mount((container, options) => {
    const root = createRoot(container, options);
    root.render(wrap(ui));

    return root;
  }, wrap);
}

/** Server-renders `ui` like `render`, then hydrates that markup. A hydration mismatch rejects. */
export async function hydrate(ui: ReactNode, { path = '/' }: RenderOptions = {}): Promise<HydratedElement> {
  const wrap = await loadMemoryRouter(path);
  const serverHtml = renderToString(wrap(ui));
  const view = await mount((container, options) => {
    container.innerHTML = serverHtml;

    return hydrateRoot(container, wrap(ui), options);
  }, wrap);

  return Object.assign(view, { serverHtml });
}

/**
 * Loads and renders a caller-built router, including its route matching, loaders and error and
 * not-found components. Use it to test a real route tree or route error boundary on purpose.
 */
export async function renderRouter(router: AnyRouter): Promise<Rendered> {
  await router.load();

  return mount(
    (container, options) => {
      const root = createRoot(container, options);
      root.render(<RouterProvider router={router} />);

      return root;
    },
    (ui) => ui,
  );
}

/** React reads this global to decide whether to expect `act`. */
function claimActEnvironment() {
  if (actOwners === 0) {
    previousActFlag = Object.getOwnPropertyDescriptor(globalThis, actFlag);
    Object.defineProperty(globalThis, actFlag, { configurable: true, enumerable: true, writable: true, value: true });
  }

  actOwners += 1;
}

function releaseActEnvironment() {
  actOwners -= 1;
  if (actOwners > 0) {
    return;
  }

  if (previousActFlag) {
    Object.defineProperty(globalThis, actFlag, previousActFlag);
  } else {
    Reflect.deleteProperty(globalThis, actFlag);
  }
}

async function mount(create: CreateRoot, wrap: (ui: ReactNode) => ReactNode): Promise<RenderedElement> {
  claimActEnvironment();
  const container = document.body.appendChild(document.createElement('div'));
  const recovered: unknown[] = [];
  let root: Root | undefined;
  let disposed = false;

  /** Flushes the router's and effects' asynchronous work before asserting React's committed UI. */
  const update = async (action: () => unknown) => {
    await act(async () => {
      await action();
      await Promise.resolve();
    });
    if (recovered.length > 0) {
      throw new AggregateError(recovered.splice(0), 'React recovered from an error, such as a hydration mismatch');
    }
  };

  const view: RenderedElement = {
    container,
    update,
    rerender: (ui) => update(() => root?.render(wrap(ui))),
    async [Symbol.asyncDispose]() {
      if (disposed) {
        return;
      }

      disposed = true;
      try {
        await act(async () => {
          root?.unmount();
          await Promise.resolve();
        });
      } finally {
        container.remove();
        releaseActEnvironment();
      }
    },
  };

  try {
    await update(() => {
      root = create(container, { onRecoverableError: (error) => recovered.push(error) });
    });
  } catch (error) {
    await view[Symbol.asyncDispose]();

    throw error;
  }

  return view;
}

async function loadMemoryRouter(path: string) {
  const router = createRouter({
    routeTree: createRootRoute(),
    history: createMemoryHistory({ initialEntries: [path] }),
  });
  await router.load();

  return (ui: ReactNode) => <RouterContextProvider router={router}>{ui}</RouterContextProvider>;
}
