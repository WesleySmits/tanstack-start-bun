// @vitest-environment happy-dom
import { Link, useRouterState } from '@tanstack/react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { hydrate, render } from './render.test-utils';

const actFlag = 'IS_REACT_ACT_ENVIRONMENT';
const mismatchText = vi.fn<() => string>();

function Location() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });

  return <Link to="/">{pathname}</Link>;
}

function Broken(): never {
  throw new Error('render failure');
}

function Mismatch() {
  return <p>{mismatchText()}</p>;
}

function expectNoTrees() {
  expect(document.body.childElementCount).toBe(0);
  expect(Reflect.has(globalThis, actFlag)).toBe(false);
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('render', () => {
  it('provides a memory router at the requested path', async () => {
    await using view = await render(<Location />, { path: '/settings' });
    expect(view.container.querySelector('a')?.getAttribute('href')).toBe('/');
    expect(view.container.textContent).toBe('/settings');
    await view.rerender(<p>Next</p>);
    expect(view.container.textContent).toBe('Next');
  });

  it('owns the act flag only while a tree is mounted and restores the previous value', async () => {
    vi.stubGlobal(actFlag, false);
    {
      await using first = await render(<p>First</p>);
      await using second = await render(<p>Second</p>);
      expect(first.container.isConnected && second.container.isConnected).toBe(true);
      expect(Reflect.get(globalThis, actFlag)).toBe(true);
    }

    expect(Reflect.get(globalThis, actFlag)).toBe(false);
    expect(document.body.childElementCount).toBe(0);
  });
});

describe('cleanup after failure', () => {
  it('disposes the tree when an assertion throws inside its scope', async () => {
    const mounted: HTMLElement[] = [];
    const failingScope = async () => {
      await using view = await render(<p>Rendered</p>);
      mounted.push(view.container);
      expect(view.container.textContent).toBe('Not rendered');
    };

    await expect(failingScope()).rejects.toThrow("expected 'Rendered' to be 'Not rendered'");
    const [container] = mounted;
    expect(container?.isConnected).toBe(false);
    expect(container?.childElementCount).toBe(0);
    expectNoTrees();
  });

  it('rejects an initial render failure after removing its tree', async () => {
    await expect(render(<Broken />)).rejects.toThrow('render failure');
    expectNoTrees();
  });

  it('rejects a hydration mismatch after removing its tree', async () => {
    mismatchText.mockReset().mockReturnValueOnce('server').mockReturnValue('client');
    await expect(hydrate(<Mismatch />)).rejects.toThrow('hydration mismatch');
    expectNoTrees();
  });

  it('starts each test with a clean document and no act flag', async () => {
    expectNoTrees();
    await using view = await render(<p>Isolated</p>);
    expect(document.body.childElementCount).toBe(1);
    expect(view.container.textContent).toBe('Isolated');
  });
});
