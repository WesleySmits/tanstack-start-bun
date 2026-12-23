import type { Meta, StoryObj } from '@storybook/react-vite';

import { Input } from './Input';

const meta = {
  title: 'Atoms/Input',
  component: Input,
  tags: ['autodocs'],
  args: { 'aria-label': 'Project name', placeholder: 'Project name' },
  parameters: {
    docs: {
      description: {
        component: 'Provide an accessible name through a visible label or aria-label. Works inside Base UI Field.Root.',
      },
    },
  },
} satisfies Meta<typeof Input>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Empty: Story = {};
export const Filled: Story = { args: { defaultValue: 'Annual report' } };
export const Invalid: Story = { args: { 'aria-invalid': true, defaultValue: '!' } };
export const Disabled: Story = { args: { disabled: true } };
