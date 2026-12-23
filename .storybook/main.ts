import type { StorybookConfig } from '@storybook/react-vite';
import { readFileSync } from 'node:fs';

const layerOrder = readFileSync(new URL('../src/styles/layers.css', import.meta.url), 'utf8');

const config: StorybookConfig = {
  previewHead: (head) =>
    `<style data-href="css-layer-order" data-precedence="layers">${layerOrder}</style>${head ?? ''}`,
  stories: ['../src/**/*.stories.@(ts|tsx)'],
  addons: ['@storybook/addon-docs', '@storybook/addon-a11y'],
  framework: '@storybook/react-vite',
  core: {
    builder: {
      name: '@storybook/builder-vite',
      options: { viteConfigPath: '.storybook/vite.config.ts' },
    },
  },
};

export default config;
