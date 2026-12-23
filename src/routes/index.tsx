import { createFileRoute } from '@tanstack/react-router';

import { TemplateWelcome } from '../components/pages/TemplateWelcome';

export const Route = createFileRoute('/')({ component: TemplateWelcome });
