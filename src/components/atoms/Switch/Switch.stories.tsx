import type { Meta, StoryObj } from '@storybook/react-vite';

import { Switch } from './Switch';

const meta = {
  title: 'Atoms/Switch',
  component: Switch,
  tags: ['autodocs'],
  args: { children: 'Email notifications', name: 'notifications' },
  parameters: {
    docs: {
      description: {
        component:
          'The label wraps the Base UI switch and hidden input. Use checked with onCheckedChange for controlled state, or defaultChecked for local state.',
      },
    },
  },
} satisfies Meta<typeof Switch>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Off: Story = {};
export const On: Story = { args: { defaultChecked: true } };
export const Disabled: Story = { args: { disabled: true } };
