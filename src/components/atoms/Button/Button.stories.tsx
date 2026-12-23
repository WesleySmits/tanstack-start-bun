import type { Meta, StoryObj } from '@storybook/react-vite';

import { Button } from './Button';

const meta = {
  title: 'Atoms/Button',
  component: Button,
  tags: ['autodocs'],
  args: { children: 'Save changes', variant: 'primary', size: 'md', loading: false, disabled: false },
  argTypes: {
    onClick: { action: 'clicked', control: false, description: 'Native click handler; disabled while loading.' },
    variant: {
      control: 'select',
      options: ['primary', 'secondary', 'ghost', 'danger'],
      description: 'Visual emphasis; all variants remain action buttons.',
    },
    size: { control: 'select', options: ['sm', 'md', 'lg'] },
    loading: {
      control: 'boolean',
      description: 'Disables activation and exposes aria-busy while the caller handles pending work and announcements.',
    },
    disabled: { control: 'boolean' },
    type: {
      control: 'select',
      options: ['button', 'submit', 'reset'],
      description: 'Defaults to button; set submit explicitly inside a form.',
    },
  },
} satisfies Meta<typeof Button>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Primary: Story = {};
export const Secondary: Story = { args: { variant: 'secondary', children: 'Cancel' } };
export const Ghost: Story = { args: { variant: 'ghost', children: 'More options' } };
export const Danger: Story = { args: { variant: 'danger', children: 'Delete item' } };
export const Loading: Story = { args: { loading: true, children: 'Saving…' } };
export const Disabled: Story = { args: { disabled: true } };
