import type { Meta, StoryObj } from '@storybook/react-vite';

import { FeedbackLayout } from './FeedbackLayout';

const meta = {
  title: 'Templates/FeedbackLayout',
  component: FeedbackLayout,
  parameters: { layout: 'fullscreen' },
  argTypes: { children: { control: false } },
  args: {
    title: 'Feedback title',
    message: 'A short explanation of what happened and what to do next.',
    children: <a href="/">Go home</a>,
  },
} satisfies Meta<typeof FeedbackLayout>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
