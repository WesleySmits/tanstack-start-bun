import type { Meta, StoryObj } from '@storybook/react-vite';

import { Link } from './Link';

const meta = {
  title: 'Atoms/Link',
  component: Link,
  tags: ['autodocs'],
  args: { href: '#details', children: 'Read the details' },
  parameters: {
    docs: { description: { component: 'Use this native anchor for destinations; use Button for actions.' } },
  },
} satisfies Meta<typeof Link>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const LongText: Story = { args: { children: 'Read the full terms and conditions before continuing' } };
