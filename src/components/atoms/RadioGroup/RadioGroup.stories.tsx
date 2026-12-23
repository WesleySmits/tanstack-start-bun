import type { Meta, StoryObj } from '@storybook/react-vite';

import { Radio } from '../Radio/Radio';
import { RadioGroup } from './RadioGroup';

const meta = {
  title: 'Atoms/RadioGroup',
  component: RadioGroup,
  tags: ['autodocs'],
  args: { 'aria-label': 'Billing period', name: 'billing', defaultValue: 'monthly', children: null },
  render: (args) => (
    <RadioGroup {...args}>
      <Radio value="monthly">Monthly</Radio>
      <Radio value="yearly">Yearly</Radio>
    </RadioGroup>
  ),
  parameters: {
    docs: {
      description: {
        component:
          'Use a group name and accessible label or Field.Label. Radio values are strings. Set value with onValueChange for controlled state.',
      },
    },
  },
} satisfies Meta<typeof RadioGroup>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Disabled: Story = { args: { disabled: true } };
