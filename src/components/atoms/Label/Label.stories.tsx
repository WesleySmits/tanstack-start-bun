import type { Meta, StoryObj } from '@storybook/react-vite';

import { Input } from '../Input/Input';
import { Label } from './Label';

const meta = {
  title: 'Atoms/Label',
  component: Label,
  tags: ['autodocs'],
  args: { children: 'Project name', htmlFor: 'project-name' },
  render: (args) => (
    <div style={{ display: 'grid', gap: 8, minWidth: 240 }}>
      <Label {...args} />
      <Input id="project-name" />
    </div>
  ),
  parameters: {
    docs: {
      description: {
        component: 'Use htmlFor with a matching native control id. Base UI Field.Label owns naming inside Field.Root.',
      },
    },
  },
} satisfies Meta<typeof Label>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
