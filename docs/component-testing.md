# Component testing

Interactive React tests mount into happy-dom through
`src/testing/render.test-utils.tsx`. Start the test file with
`// @vitest-environment happy-dom`. Static markup checks can keep using
`renderToStaticMarkup` without the helper.

## Mount and dispose

Each function resolves to a mounted tree. Declare it with `await using`:

```tsx
await using view = await render(<Reference error={error} />);
await view.update(() => {
  view.container.querySelector('button')?.click();
});
expect(view.container.textContent).toContain('Recovered');
```

When the scope exits, including through a failed assertion, the tree unmounts
inside `act`, its container leaves the document and the helper releases its
`IS_REACT_ACT_ENVIRONMENT` claim. Mounted trees share that claim; the last
disposal restores the previous value, or its absence. If the initial render or
hydration fails, the function disposes the tree and rejects with that error.

Disposal is tied to `await using`. A tree assigned with `const` stays mounted
after the test, and nothing in the helper or Vitest config detects that. Never
store a tree beyond its scope. The helper removes only its own containers; it
does not clear `document.body` or reset mocks and stubbed globals.

`update(action)` runs the action inside `act` and flushes one microtask, enough
for a resolved promise or router transition to commit. It rejects when React
reports a recoverable error during the update.

## Choose the render

- `render(ui, { path })` provides a TanStack memory router's context at `path`
  (default `/`), so `Link` and router hooks work. It has no route matching and
  no route error boundary, so a render error rejects instead of becoming a
  fallback page. `rerender(ui)` keeps the same router.
- `hydrate(ui, { path })` server-renders `ui` in that router context, hydrates
  the markup and exposes it as `serverHtml`. A hydration mismatch rejects.
- `renderRouter(router)` loads and renders a router built by the test. Use it to
  test a real route tree, loader, error component or not-found component on
  purpose, as `src/routing/RouteError.test.tsx` does.

## Boundaries

Keep shared test helpers under `src/testing` with the `.test-utils` suffix.
The local Fallow allowlist replaces the shared list. Check both when changing
which files can be used across layers.
