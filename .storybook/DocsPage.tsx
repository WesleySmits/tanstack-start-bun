import { Controls, Description, Primary, Stories, Title } from '@storybook/addon-docs/blocks';

export function DocsPage() {
  return (
    <>
      <Title />
      <Description />
      <Primary />
      <div aria-label="Component props" className="docs-props" role="region">
        <Controls />
      </div>
      <Stories />
    </>
  );
}
