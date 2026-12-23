import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';

import { Button } from '../../atoms/Button/Button';
import { Menu } from './Menu';

const meta = {
  title: 'Molecules/Menu',
  component: Menu,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'Action menu for commands. The trigger must be a button. Supply stable item IDs and handlers; Base UI handles arrow-key navigation and dismissal.',
      },
    },
  },
  argTypes: { trigger: { control: false }, items: { control: false } },
  args: {
    trigger: <Button type="button">Project actions</Button>,
    items: [
      { id: 'duplicate', label: 'Duplicate project', onClick: fn() },
      { id: 'archive', label: 'Archive project', onClick: fn() },
      { id: 'delete', label: 'Delete project', disabled: true, onClick: fn() },
    ],
  },
} satisfies Meta<typeof Menu>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
