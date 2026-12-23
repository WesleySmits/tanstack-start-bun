import type { Meta, StoryObj } from '@storybook/react-vite';

import { Tokens } from './Tokens';

const meta = {
  title: 'Foundations/Tokens',
  component: Tokens,
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          'The token list reads defaults from src/styles/tokens.css and light overrides from src/styles/theme.css. Use CSS variables instead of copying their resolved values.',
      },
    },
  },
} satisfies Meta<typeof Tokens>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
