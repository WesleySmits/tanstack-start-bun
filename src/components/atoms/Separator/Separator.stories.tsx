import type { Meta, StoryObj } from '@storybook/react-vite';

import { Separator } from './Separator';

const meta = {
  title: 'Atoms/Separator',
  component: Separator,
  tags: ['autodocs'],
  args: { orientation: 'horizontal' },
  decorators: [
    (Story) => (
      <div style={{ width: 240, minHeight: 60 }}>
        <Story />
      </div>
    ),
  ],
  argTypes: { orientation: { control: 'select', options: ['horizontal', 'vertical'] } },
  parameters: {
    docs: {
      description: { component: 'Use a semantic separator between related groups; orientation controls its axis.' },
    },
  },
} satisfies Meta<typeof Separator>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Horizontal: Story = {};
export const Vertical: Story = { args: { orientation: 'vertical' } };
