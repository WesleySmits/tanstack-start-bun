import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';

import { Button } from '../../atoms/Button/Button';
import { Dialog } from '../Dialog/Dialog';
import { Select } from './Select';

const meta = {
  title: 'Molecules/Select',
  component: Select,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'Labeled native select for short, predefined choices. Options need nonempty values. Use value with onValueChange for controlled state; name and required use native form behavior.',
      },
    },
  },
  argTypes: { options: { control: false } },
  args: {
    label: 'Project role',
    name: 'role',
    placeholder: 'Choose a role',
    options: [
      { value: 'viewer', label: 'Viewer' },
      { value: 'editor', label: 'Editor' },
      { value: 'owner', label: 'Owner', disabled: true },
    ],
    onValueChange: fn(),
  },
} satisfies Meta<typeof Select>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Selected: Story = { args: { defaultValue: 'editor' } };

export const InDialog: Story = {
  render: (args) => (
    <Dialog trigger={<Button type="button">Edit access</Button>} title="Edit access" description="Set a project role.">
      <Select {...args} />
      <Button type="button" style={{ marginTop: 'var(--space-4)' }}>
        Continue
      </Button>
    </Dialog>
  ),
};
