import type { Meta, StoryObj } from '@storybook/react-vite';

import { ContactPreferences } from './ContactPreferences';
import { contactPreferencesCopy } from './ContactPreferences.fixtures';
import source from './ContactPreferences.tsx?raw';

const meta = {
  title: 'Organisms/ContactPreferences',
  component: ContactPreferences,
  args: { copy: contactPreferencesCopy },
  parameters: {
    docs: {
      description: {
        component:
          'An accessible, local-only form example. Base UI owns field labels and validation; the caller owns the success announcement.',
      },
      source: { code: source, language: 'tsx' },
    },
  },
} satisfies Meta<typeof ContactPreferences>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
