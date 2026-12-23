import type { Meta, StoryObj } from '@storybook/react-vite';

import { Tabs } from './Tabs';

const meta = {
  title: 'Molecules/Tabs',
  component: Tabs,
  tags: ['autodocs'],
  args: {
    items: [
      { value: 'overview', label: 'Overview', content: <p>Project activity and key details.</p> },
      { value: 'members', label: 'Members', content: <p>People with access to this project.</p> },
      { value: 'billing', label: 'Billing', content: <p>Billing access is not available yet.</p>, disabled: true },
    ],
  },
} satisfies Meta<typeof Tabs>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
