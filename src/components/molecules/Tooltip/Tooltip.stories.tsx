import type { Meta, StoryObj } from '@storybook/react-vite';

import { Button } from '../../atoms/Button/Button';
import { Tooltip } from './Tooltip';

const meta = {
  title: 'Molecules/Tooltip',
  component: Tooltip,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'Supplementary text for a focusable trigger. Keep the trigger accessible without the tooltip; Base UI handles hover and keyboard focus.',
      },
    },
  },
  argTypes: { trigger: { control: false } },
  args: {
    trigger: (
      <Button type="button" aria-label="Information about sharing">
        ⓘ
      </Button>
    ),
    content: 'Anyone with this link can view the project.',
  },
} satisfies Meta<typeof Tooltip>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
