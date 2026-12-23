import type { Meta, StoryObj } from '@storybook/react-vite';

import { ErrorPage } from './ErrorPage';
import { NotFoundPage } from './NotFoundPage';

const meta = {
  title: 'Pages/Route feedback',
  component: ErrorPage,
  parameters: { layout: 'fullscreen' },
  args: { onRetry: () => undefined, retrying: false },
} satisfies Meta<typeof ErrorPage>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Failure: Story = {};
export const Retrying: Story = { args: { retrying: true } };
export const WithReference: Story = { args: { reference: 'example-event-reference' } };
export const NotFound: Story = { render: () => <NotFoundPage /> };
