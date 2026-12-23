# CSS cascade layers research

Date: 2026-10-15.
For the current implementation see [the quality contract](quality.md#css).
This note records the design tradeoffs from October 2026.

## Why layers complement Modules

Modules isolate class names; layers establish stylesheet precedence. Neither
replaces the other. With the current default Vite transformer, a local experiment
confirmed that classes and keyframes are renamed while `@layer components`
remains unchanged. [Vite CSS Modules](https://vite.dev/guide/features.html#css-modules)

Layer order precedes specificity for competing declarations of equal origin,
importance and encapsulation context. Inside a layer, ordinary specificity and
source order still apply. Normal unlayered styles beat normal layered styles.
With `!important`, earlier layers win and layered declarations beat unlayered
declarations. Inline styles have their own higher precedence at equal importance.
Layers are not z-index or DOM/component boundaries. [CSS Cascade 5, sorting](https://www.w3.org/TR/css-cascade-5/#cascade-sort)

The first occurrence establishes a layer's position. A later statement cannot
repair an order already established incorrectly. Media-dependent discovery must
not determine the application's ordering. [CSS Cascade 5, layer ordering](https://www.w3.org/TR/css-cascade-5/#layer-order)

Custom properties still inherit through the DOM. A value specified on a child
does not compete with the parent's inherited value, even when the parent's rule
is in a later layer. Place app-wide themes on the document root so body-mounted
portals receive them. Local subtree themes need explicit treatment for portals.
[MDN custom properties](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Cascading_variables/Using_custom_properties)

Animations and transitions retain their cascade precedence. Keep component
keyframes in the owning layer, and preserve reduced-motion handling. Layering
does not turn a normal declaration into an override for an active animation.
[MDN cascade](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Cascade/Introduction)

## Options considered

1. **Selected: responsibility layers with one component layer.** Small policy,
   preserves existing shared-style and component-state relationships, and gives
   consumers an explicit customization layer. The template includes `utilities`
   and reserves an optional `theme` layer.
2. **Atomic Design sublayers.** Predictable hierarchy, but makes Molecules always
   outrank Atoms, even for disabled/error/focus styles on the same element. File
   organization alone is insufficient justification for that precedence.
3. **Only base and components.** Less policy, but consumer classes remain in the
   component layer and still depend on specificity and source order.
4. **A full reset/vendor/tokens/base/atomic/utilities/overrides stack.** Useful for
   some mature products, but adds unused categories and an escape layer here.

Do not separate every hover, disabled or error rule into a global `states` layer.
Keep a component's state contract together. An `app` override must be reviewed
for its effect on states; later layers can override more specific state selectors.

## Loading contract

Store the canonical order in one small `src/styles/layers.css` file. Establish
it in the document head before any stylesheet can create a layer, both in the
application and Storybook preview iframe. Do not rely on JavaScript import order
or assume the current global stylesheet link always precedes generated CSS.

The implementation reads that same order-only CSS as raw text and renders a
React `style` resource with `href` and `precedence` before `HeadContent`. The SSR
regression test caught that a plain style element is emitted after React's
hoisted stylesheet links, despite its earlier JSX position. Storybook injects
the same file through `previewHead`. Keep any existing CSP requirements intact.
Do not copy the order into every component or import all component CSS globally.
[React stylesheet resources](https://react.dev/reference/react-dom/components/style)

Vite splits async CSS by default. Predeclaring layers removes cross-layer
dependence on chunk order, but does not remove ordering conflicts inside a
layer. Validate emitted SSR HTML, production CSS, direct loads and navigation;
development HMR is insufficient evidence. [Vite CSS splitting](https://vite.dev/guide/features.html#css-code-splitting)

## Browser support

MDN marks `@layer` Widely Available, supported across browsers since March 2022.
Native layers are appropriate for a modern-browser template. Unsupported
browsers discard unknown layer blocks and their contents; they do not apply the
inner CSS as a fallback. Supporting older browsers requires a separate explicit
support/transformation decision. Do not add a polyfill by default.
[MDN @layer](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@layer)

## Evidence collected and integration acceptance

Passed during research:

- Source inspection of app/Storybook entries, styles, shared control modules,
  Stylelint configuration, package scripts and CI at the baseline above.
- Installed Vite preprocessing experiment: layer preserved, module class and
  animation names localized. No app build was used for this experiment.
- Installed Stylelint experiment: valid named layer accepted; unlayered rules,
  unlayered media rules, unknown names and unlayered keyframes rejected under
  proposed rules; anonymous/nested layers and bare imports demonstrated gaps.
- Seven isolated Chromium 154 computed-style probes: later layer beats higher
  specificity; unlayered wins; important order reverses; inline normal wins;
  prelude survives reversed source order; specificity remains within one layer;
  child-local tokens beat inherited parent values. These were temporary iframe
  tests in a blank collaborative-browser tab, not application-flow proof.

Integration requires focused positive/negative lint regression
tests, `bun run check`, the existing Storybook browser suite, and actual app/Storybook
browser checks for both themes, keyboard focus, invalid/disabled states, overlays,
feedback pages and reduced motion. Add a targeted precedence regression that
loads conflicting styles in reverse order, and inspect production SSR output
for the canonical prelude before layer-creating stylesheets. The current template
has one route. Tests cover direct SSR loads, Storybook's split component CSS,
reloads and lower-layer styles injected after utilities. Multi-route client
navigation remains a check for projects that add such routes.

Implementation validation on 2026-10-15 passed `pnpm check` (TS7, lint, formatting,
Fallow, 115 Vitest tests, 35 Node tests and both builds), all 37 Chromium browser
tests, `pnpm smoke` and `git diff --check`. The browser tests include SSR order
and rendering without JavaScript, late lower-layer injection, utility precedence
at mobile/desktop widths, token documentation, both themes, keyboard interaction,
overlays, feedback pages, reduced motion and automated accessibility checks.
The canonical prelude, light/dark backgrounds and focus styling were also
inspected in the collaborative browser.

The targeted independent review found an unassigned-global-file escape; the
consumer config now denies unassigned layers and a regression case covers it.
The supplied `require-layer-wrap.js` was evaluated but not copied: it maps Atomic
Design tiers to layers and checks only the first content block. Our structural
check covers the whole stylesheet and the agreed responsibility-based layers.

Firefox/Safari runtime and container checks were skipped for this CSS migration.
CodeRabbit was blocked because its CLI is absent. Existing build diagnostics
include router circular-dependency and third-party module-directive/chunk-size
warnings; required checks still pass. Git delivery is tracked separately in the PR.
