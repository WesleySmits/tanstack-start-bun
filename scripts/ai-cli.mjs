import { parseArgs } from 'node:util';

import { capabilities } from './ai-catalog.mjs';

export const usage = `Usage: bun run setup:ai [--none | --text <providers>] [--transcription <providers>] [--dry-run] [--no-install]
  --text           ${Object.keys(capabilities.text.providers).join(', ')} (comma separated)
  --transcription  ${Object.keys(capabilities.transcription.providers).join(', ')}
Without flags, an interactive terminal asks. Nothing is added unless a capability is chosen.`;

export function parseSelection(lists) {
  return Object.fromEntries(
    Object.entries(capabilities).map(([capability, { providers: supported, unsupported: reasons = {} }]) => {
      const names = [
        ...new Set(
          (lists[capability] ?? '')
            .split(',')
            .map((name) => name.trim().toLowerCase())
            .filter(Boolean),
        ),
      ];
      const unsupported = names.find((name) => !Object.hasOwn(supported, name));
      if (unsupported) {
        throw new Error(
          [
            `${unsupported} is not a supported ${capability} provider.`,
            reasons[unsupported],
            `Choose from: ${Object.keys(supported).join(', ')}.`,
          ]
            .filter(Boolean)
            .join(' '),
        );
      }

      return [capability, names.sort()];
    }),
  );
}

const options = {
  none: { type: 'boolean', default: false },
  text: { type: 'string' },
  transcription: { type: 'string' },
  'dry-run': { type: 'boolean', default: false },
  install: { type: 'boolean', default: true },
  help: { type: 'boolean', default: false },
};

export function parseFlags(args, isTerminal) {
  const { values } = parseArgs({ args, options, allowNegative: true });
  assertExclusive(values);
  const selection = flagSelection(values);
  if (!selection && !values.help && !isTerminal) {
    throw new Error(`No terminal to ask. Pass --none, --text or --transcription.\n${usage}`);
  }

  return { help: values.help, dryRun: values['dry-run'], install: values.install, selection };
}

export function describePlan(plan) {
  if (!plan.files.length) {
    return ['No AI capability selected. Nothing changed.'];
  }

  return [
    'AI setup plan:',
    ...plan.files.map(fileLine),
    ...plan.dependencies.map(({ name, version, action }) => `  ${action.padEnd(8)} dependency ${name}@${version}`),
    ...(plan.variables.length ? [`  add      .env.example ${plan.variables.join(', ')}`] : []),
    ...outcome(plan),
  ];
}

const hasProviderFlag = (values) => values.text !== undefined || values.transcription !== undefined;

function assertExclusive(values) {
  if (values.none && hasProviderFlag(values)) {
    throw new Error('--none cannot be combined with --text or --transcription.');
  }
}

const flagSelection = (values) => (values.none || hasProviderFlag(values) ? parseSelection(values) : undefined);

function outcome(plan) {
  if (plan.conflicts.length) {
    return ['Nothing changed: resolve the conflicts above. Setup never overwrites existing files.'];
  }

  return plan.changes.length ? [] : ['Already set up. Nothing changed.'];
}

const fileLine = ({ file, action, conflict }) =>
  conflict ? `  conflict ${conflict}` : `  ${action.padEnd(8)} ${file}`;
