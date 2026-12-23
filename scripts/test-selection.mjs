const outsideVitest = [/^docs\//, /\.md$/, /^\.github\//, /^tests\//, /^scripts\//];

export function parseChanges(nameStatus, untracked) {
  return [...parseNameStatus(nameStatus), ...untracked.split('\0').filter(Boolean).map(added)];
}

export function selectVitest(changes) {
  const reason = fullRunReason(changes);
  if (reason) {
    return { mode: 'all', reason };
  }

  const files = changes.map(({ path }) => path).filter((path) => path.startsWith('src/'));

  return files.length ? { mode: 'related', files } : { mode: 'none' };
}

export function selectNodeTests(tests, changes) {
  const reason = changes.map((change) => nodeFullRunReason(change, tests)).find(Boolean);
  if (reason) {
    return { mode: 'all', reason };
  }

  const unmapped = tests.filter((test) => !Object.hasOwn(nodeTestInputs, test));
  const selected = new Set([
    ...unmapped,
    ...changes.flatMap((change) => [...readers(change.path, tests), ...auditsFor(change)]),
  ]);

  return { mode: 'selected', files: tests.filter((test) => selected.has(test)), unmapped };
}

export function declaresGlobalTypes(path, content) {
  if (!typeScript.test(path)) {
    return false;
  }

  return (
    path.endsWith('.d.ts') ||
    /\bdeclare\s+(?:global|module)\b/.test(content) ||
    !/^\s*(?:import|export)\b/m.test(content)
  );
}

export function nodeTestSteps(script, glob) {
  return script.split('&&').map((part) => {
    const match = nodeTestStep.exec(part.trim());
    if (!match || /['"]/.test(part)) {
      throw new Error(`test:node step "${part.trim()}" is not "bun test [--flag=value...] patterns"`);
    }

    const [, flags = '', patterns = ''] = match;
    const files = patterns
      .trim()
      .split(' ')
      .flatMap((pattern) => glob(pattern));

    return { flags: flags.trim().split(' ').filter(Boolean), files: [...new Set(files)].sort() };
  });
}

const added = (path) => ({ status: 'A', path });

function parseNameStatus(output) {
  const fields = output.split('\0');

  return fields.flatMap((status, index) => (index % 2 === 0 && status ? [{ status, path: fields[index + 1] }] : []));
}

function fullRunReason(changes) {
  const deleted = changes.find(({ status }) => status === 'D');
  if (deleted) {
    return `${deleted.path} was deleted`;
  }

  const unknown = changes.find(
    ({ path }) => !path.startsWith('src/') && !outsideVitest.some((pattern) => pattern.test(path)),
  );

  return unknown && `${unknown.path} is outside the related-test scope`;
}

const lintConfig = ['oxlint.config.ts'];
const stylelintConfig = ['stylelint.config.js', 'src/styles/layers.css'];
const generator = ['scripts/generate-component.mjs', 'prettier.config.js'];

const aiTemplates = [
  'AiError.ts',
  'config.test.ts',
  'config.ts',
  'deadline.test.ts',
  'deadline.ts',
  'text.server.ts',
  'text.test.ts',
  'transcription.server.ts',
].map((name) => `scripts/ai-templates/${name}.template`);

export const nodeTestInputs = {
  'scripts/ai-setup.test.mjs': [
    'scripts/ai-catalog.mjs',
    'scripts/ai-cli.mjs',
    'scripts/ai-setup.mjs',
    'prettier.config.js',
    ...aiTemplates,
  ],
  'scripts/build.test.mjs': ['scripts/build.mjs'],
  'scripts/test-selection.test.mjs': ['scripts/test-selection.mjs', 'scripts/test-local.mjs'],
  'tests/quality/check-scripts.test.ts': [],
  'tests/quality/config.test.ts': [...lintConfig, 'stylelint.config.js'],
  'tests/quality/css-contract.test.ts': stylelintConfig,
  'tests/quality/css-layers.test.ts': stylelintConfig,
  'tests/quality/defensive-css.test.ts': stylelintConfig,
  'tests/quality/fallow.test.ts': ['.fallowrc.json'],
  'tests/quality/hooks.test.ts': [...lintConfig, 'lefthook.yml', 'commitlint.config.js'],
  'tests/quality/semantics.test.ts': lintConfig,
  'tests/quality/suppression.test.ts': lintConfig,
  'tests/quality/tsconfig-coverage.test.ts': lintConfig,
  'tests/quality/ui-boundaries.test.ts': lintConfig,
  'tests/quality/integration/component-generation.test.ts': [
    ...generator,
    ...lintConfig,
    ...stylelintConfig,
    'scripts/check-component-stories.mjs',
  ],
};

const everyNodeTest = [
  /^package\.json$/,
  /^bun\.lock$/,
  /^bunfig\.toml$/,
  /^patches\//,
  /^\.npmrc$/,
  /^\.bun-version$/,
  /^\.gitignore$/,
  /^tsconfig\.json$/,
  /^tests\/quality\/tsconfig\.json$/,
];
const outsideNodeTests = [
  /^src\//,
  /^tests\//,
  /^\.storybook\//,
  /^docs\//,
  /\.md$/,
  /^\.github\//,
  /^packages\/compiler-experiment\//,
  /^(?:Dockerfile|\.dockerignore|\.env\.example|\.prettierignore|vite\.config\.ts)$/,
  /^scripts\/(?:smoke|smoke-http|auth-smoke)\.mjs$/,
  /^scripts\/smoke\.test\.mjs$/,
];
const lintable = /\.[cm]?[jt]sx?$/;
const tsconfig = /(?:^|\/)tsconfig[^/]*\.json$/;
const typedFixtureTests = [
  'tests/quality/config.test.ts',
  'tests/quality/semantics.test.ts',
  'tests/quality/ui-boundaries.test.ts',
  'tests/quality/integration/component-generation.test.ts',
];
const audits = [
  { tests: ['tests/quality/suppression.test.ts'], reaches: ({ path }) => lintable.test(path) },
  {
    tests: ['tests/quality/tsconfig-coverage.test.ts'],
    reaches: ({ status, path }) => (status === 'A' && lintable.test(path)) || tsconfig.test(path),
  },
  { tests: typedFixtureTests, reaches: ({ globalTypes }) => globalTypes },
];
const auditsFor = (change) => audits.flatMap(({ tests, reaches }) => (reaches(change) ? tests : []));
const readers = (path, tests) => tests.filter((test) => test === path || nodeTestInputs[test]?.includes(path));
const matches = (patterns, path) => patterns.some((pattern) => pattern.test(path));
const fullRunRules = [
  ['was deleted', ({ status }) => status === 'D'],
  ['is shared by every Node test', ({ path }) => matches(everyNodeTest, path)],
  [
    'is outside the Node test map',
    ({ path }, tests) => readers(path, tests).length === 0 && !matches(outsideNodeTests, path),
  ],
];

function nodeFullRunReason(change, tests) {
  const [reason] = fullRunRules.find(([, applies]) => applies(change, tests)) ?? [];

  return reason && `${change.path} ${reason}`;
}

const typeScript = /\.[cm]?tsx?$/;

const nodeTestStep = /^bun test((?: --[\w-]+=\S+)*)((?: [^\s-]\S*)+)$/;
