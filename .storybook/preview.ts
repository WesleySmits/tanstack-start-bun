import type { Preview } from '@storybook/react-vite';
import { themes } from 'storybook/theming';

import '../src/styles/global.css';

import { DocsPage } from './DocsPage';

import './docs.css';

const preview: Preview = {
  tags: ['autodocs'],
  globalTypes: {
    theme: {
      description: 'Theme applied to the Storybook document',
      toolbar: {
        dynamicTitle: true,
        icon: 'paintbrush',
        items: [
          { title: 'Dark cobalt', value: 'dark' },
          { title: 'Light teal', value: 'light' },
        ],
      },
    },
  },
  initialGlobals: {
    theme: 'dark',
    a11y: { manual: new URLSearchParams(window.location.search).get('a11yScan') === 'playwright' },
  },
  beforeEach: ({ globals }) => {
    const theme = globals.theme === 'light' ? 'light' : 'dark';
    document.documentElement.dataset.theme = theme;
    document.body.dataset.theme = theme;
  },
  parameters: {
    a11y: { options: { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] } } },
    docs: { page: DocsPage, theme: { ...themes.dark, appBg: '#000', appContentBg: '#000' } },
    layout: 'centered',
    options: {
      storySort: { order: ['Foundations', 'Atoms', 'Molecules', 'Organisms', 'Templates', 'Pages'] },
    },
  },
};

export default preview;
