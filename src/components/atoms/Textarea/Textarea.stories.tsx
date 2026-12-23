import { Field } from '@base-ui/react/field';
import type { Meta, StoryObj } from '@storybook/react-vite';

import { Textarea } from './Textarea';

const meta = {
  title: 'Atoms/Textarea',
  component: Textarea,
  tags: ['autodocs'],
  args: { 'aria-label': 'Description', placeholder: 'Describe the project', rows: 4 },
  parameters: {
    docs: {
      description: {
        component:
          'A Base UI Field.Control rendered as a textarea. Use Field.Root and Field.Label for validation and naming.',
      },
    },
  },
} satisfies Meta<typeof Textarea>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Empty: Story = {};
export const Filled: Story = { args: { defaultValue: 'A concise description of the work and expected outcome.' } };
export const Invalid: Story = { args: { 'aria-invalid': true } };

export const FieldContract: Story = {
  render: (args) => (
    <div style={{ display: 'grid', gap: 24, minWidth: 280 }}>
      <Field.Root disabled name="locked-notes">
        <Field.Label>Locked notes</Field.Label>
        <Textarea {...args} aria-label="Locked notes" disabled={false} name="child-name" />
      </Field.Root>
      <Field.Root name="required-notes" validationMode="onBlur">
        <Field.Label>Required notes</Field.Label>
        <Textarea {...args} aria-label="Required notes" name="child-name" required />
        <Field.Error match="valueMissing">Please add notes</Field.Error>
      </Field.Root>
    </div>
  ),
};
