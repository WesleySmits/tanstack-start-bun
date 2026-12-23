import type { Meta, StoryObj } from '@storybook/react-vite';

import { Button } from '../../atoms/Button/Button';
import { Dialog } from './Dialog';

const meta = {
  title: 'Molecules/Dialog',
  component: Dialog,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'Modal dialog. The trigger must be a button; Base UI owns focus trapping, Escape, and focus restoration. Pass open and onOpenChange together to control it.',
      },
    },
  },
  argTypes: { trigger: { control: false }, children: { control: false } },
  args: {
    trigger: <Button type="button">Open dialog</Button>,
    title: 'Project settings',
    description: 'Changes here affect everyone on this project.',
    children: <p>Choose the settings you want to share with your team.</p>,
  },
} satisfies Meta<typeof Dialog>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const LongContent: Story = {
  args: {
    title: 'Review project settings',
    children: (
      <div>
        {Array.from({ length: 16 }, (_, index) => (
          <p key={index}>Section {index + 1}: Review access, notifications, and project details before saving.</p>
        ))}
        <Button type="button">Save settings</Button>
      </div>
    ),
  },
};
