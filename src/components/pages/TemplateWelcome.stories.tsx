import type { Meta, StoryObj } from '@storybook/react-vite';

import { TemplateWelcome } from './TemplateWelcome';

const meta = {
  title: 'Pages/TemplateWelcome',
  component: TemplateWelcome,
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof TemplateWelcome>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
