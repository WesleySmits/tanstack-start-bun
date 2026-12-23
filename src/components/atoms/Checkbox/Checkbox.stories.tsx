import type { Meta, StoryObj } from '@storybook/react-vite';

import { Checkbox } from './Checkbox';

const meta = {
  title: 'Atoms/Checkbox',
  component: Checkbox,
  tags: ['autodocs'],
  args: { children: 'Send me product updates', name: 'updates' },
  parameters: {
    docs: {
      description: {
        component:
          'The label wraps the Base UI checkbox and hidden input. Use checked with onCheckedChange for controlled state, or defaultChecked for local state.',
      },
    },
  },
} satisfies Meta<typeof Checkbox>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Unchecked: Story = {};
export const Checked: Story = { args: { defaultChecked: true } };
export const Disabled: Story = { args: { disabled: true } };
