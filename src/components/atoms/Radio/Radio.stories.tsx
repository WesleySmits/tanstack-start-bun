import type { Meta, StoryObj } from '@storybook/react-vite';

import { RadioGroup } from '../RadioGroup/RadioGroup';
import { Radio } from './Radio';

const meta = {
  title: 'Atoms/Radio',
  component: Radio,
  tags: ['autodocs'],
  args: { children: 'Monthly', value: 'monthly' },
  render: (args) => (
    <RadioGroup aria-label="Billing period" defaultValue="monthly" name="billing">
      <Radio {...args} />
      <Radio value="yearly">Yearly</Radio>
    </RadioGroup>
  ),
  parameters: {
    docs: {
      description: {
        component: 'Radio belongs inside RadioGroup. Children provide the visible label; value is required.',
      },
    },
  },
} satisfies Meta<typeof Radio>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Selected: Story = {};
export const Disabled: Story = { args: { disabled: true } };
