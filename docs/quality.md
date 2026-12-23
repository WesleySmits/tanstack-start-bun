# Quality contract

The reusable configuration is consumed as a versioned dependency `@wesley/quality`
from `github:WesleySmits/quality` (pinned to a commit in `package.json`).
Root configs select it; `.fallowrc.json` extends its Fallow presets and adds this
app's entry points and duplication budget. Keep project-specific overrides and
consumer verification tests (`tests/quality/`) in this repository.

## Tooling

See [checks](../README.md#checks) for the compiler and lint commands. TypeScript 6
supports the ESLint fixture tests. Keep the experimental Rust compiler optional
until its stability and diagnostics have been reviewed.

Bun lint uses default compiler options for files outside their nearest tsconfig.
Check [config coverage](quality-verification.md) before trusting a clean lint run.
Keep the component generator integration test separate from concurrent audits.
Its temporary source files affect repository-wide checks.

## Components and content

Classify components by responsibility. Atoms provide a primitive control;
Molecules combine controls for one task; Organisms compose a substantial
section; Templates own layout; Pages bind content and state to those pieces.
Routes remain in `src/routes`. Foundations document tokens and are not a
product component layer. Each component gets one source file and adjacent
stories covering its consequential states.

Give new product areas their own Fallow zones. Review computed imports by hand.
Static boundaries cannot resolve them. Keep database and server access out of UI
components, and pass typed content to reusable components through props.

Keep text in content modules or translation messages. The JSX literal rule
rejects text children in components, including string expressions. It does
not infer whether every attribute or default parameter contains product copy;
review visible labels, placeholders and accessible names separately. Stories
and foundation demonstrations can contain their own text. `.fixtures.ts`
holds example data and is importable only by tests and stories.
The checkmark, close and required-field glyphs are allowed as control decoration.

### Scaffold and story coverage

`bun run component:new <layer> <Name>` creates
`src/components/<layer>/<Name>/` with `<Name>.tsx`, `<Name>.module.css` and a
typed `<Name>.stories.tsx`. The layer is one of `atoms`, `molecules`,
`organisms`, `templates` or `pages`; the name is PascalCase letters and digits.
Replace the placeholder markup and styles. Review consequential states, including
the parts of a component covered by its parent's story. Story coverage only proves
that the story imports the component.

Derive values during render, handle user actions in event handlers, load data in
route loaders and read external stores with `useSyncExternalStore`. Use callback
refs for element setup and `@wesley/quality/react` for timers, listeners and
object URLs.

## Domain code

Keep related business operations in a named domain class;
inject shared dependencies and pass the authenticated actor per operation.
Shared serializable contracts belong in `.types.ts` files, checked to contain
only types and type imports/exports. Small independent pure operations can
remain functions. Reusable utilities have a shared owner; module-specific
helpers stay with their owner. Comments explain contracts and decisions.

## Semantic controls

Review the rendered markup of wrappers, accessible names supplied by children,
keyboard behavior and focus. JSX lint checks static element names and values.
Use router links for in-app navigation. The feedback pages deliberately use a
document-level link home so recovery can work without a functioning router.

## CSS

Choose semantic tokens for colors, spacing and motion. Check ARIA and data
attributes against the actual control state. The route failure pages intentionally
retain a fixed palette in every theme.

[Layer order](../src/styles/layers.css) is shared by the app and Storybook.
See the [design rationale](css-layers-research.md) for alternatives and tradeoffs.
The app uses React's `style` resource with `href` and `precedence` to place the
prelude before hoisted stylesheet links. A plain `style` before `HeadContent`
in JSX does not guarantee that SSR order. The browser suite checks emitted HTML
and rendering with JavaScript disabled.

`reset` normalizes elements; `tokens` defines semantic defaults; `theme` supplies
theme or brand values; `base` styles the document; `components` owns reusable UI,
states and animations; `app` handles page compositions; `utilities` supplies
single-purpose classes that win over normal declarations in earlier layers.
Inline styles and important declarations have separate cascade precedence.

Keep states and animations with their component. Assign new global or third-party
styles an explicit owner in the root Stylelint config. Check injected CSS and
inline positioning separately.

Use layer precedence rather than `!important`. The sole existing exception is
`.sbdocs-wrapper` padding in `.storybook/docs.css`, which adapts Storybook-owned
unlayered Docs styles at narrow widths. The linter restricts that exception to
this file, selector and property. Third-party injected CSS and dynamic inline
positioning are outside this authored-stylesheet contract.

Choose behavior per component: single-row controls and tab strips use `nowrap`;
the dialog contains vertical scroll chaining and reserves a stable gutter.
Horizontal Docs/token tables and tabs contain horizontal chaining, retain page
scrolling vertically and use `scrollbar-gutter: auto` because reserving vertical
scrollbar space does not solve horizontal overflow. Enable animation and spatial
transitions only when motion preference is `no-preference`; color transitions
can retain the existing duration tokens.

Pure-selector checks apply to reusable components. The global entry allowlists
its intentional document/element defaults, and `theme.css` permits global theme
attributes that cross component boundaries. The cascade-layer ownership
checks remain enforced in both files. These are explicit consumer policies, not
inline lint suppressions. Plugin checks do not resolve every token or prove
runtime accessibility; browser checks still verify motion, hover and scrolling.

Property reordering must preserve cascade and shorthand/longhand behavior.
Run the browser suite after CSS changes; do not weaken assertions to accept
an unintended visual change.

## Gates and exceptions

Keep related behavior together when addressing duplication. Similar-looking code
with different responsibilities can evolve independently. Exercise rule changes
with both accepted and rejected examples.

See [test reliability](test-policy.md), [suppressions](suppressions.md) and
[verification](verification.md) for checks that require human judgment.
