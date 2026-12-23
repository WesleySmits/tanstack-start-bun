import type { Meta, StoryObj } from '@storybook/react-vite';

import { Input } from '../../atoms/Input/Input';
import { FormField } from './FormField';
import { FormFieldUsage } from './FormFieldUsage';
import source from './FormFieldUsage.tsx?raw';

const meta = {
  title: 'Molecules/FormField',
  component: FormField,
  argTypes: { children: { control: false } },
  args: {
    label: 'Email address',
    name: 'email',
    description: 'We will send a reply here.',
    required: true,
    children: <Input autoComplete="email" required type="email" />,
  },
  render: (args) => <FormFieldUsage {...args} />,
  parameters: {
    docs: {
      description: {
        component:
          'Wrap a Base UI Field.Control, Input, or other supported Base UI control. FormField supplies the label, description, and validation message.',
      },
      source: { code: source, language: 'tsx' },
    },
  },
} satisfies Meta<typeof FormField>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const ExternalError: Story = { args: { error: 'This address is already in use.' } };
