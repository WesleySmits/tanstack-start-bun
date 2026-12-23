import { execFileSync } from 'node:child_process';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';

import { baseFiles, capabilities, envBlocks, packagesFor, renderProviders, versions } from './ai-catalog.mjs';

const templates = new URL('./ai-templates/', import.meta.url);

export async function planSetup(root, selection) {
  const requested = Object.entries(selection).filter(([, names]) => names.length);
  if (!requested.length) {
    return { files: [], conflicts: [], dependencies: [], variables: [], changes: [] };
  }

  const files = await Promise.all([
    ...baseFiles.map((name) => planTemplate(root, name)),
    ...requested.flatMap(([capability, names]) => [
      planProviders(root, capability, names),
      ...capabilities[capability].files.map((name) => planTemplate(root, name)),
    ]),
  ]);
  const { dependencies, change: packageChange } = await planPackageJson(root, selection);
  const { variables, change: envChange } = await planEnv(root, selection);
  const changes = [...files.filter(({ content }) => content !== undefined), packageChange, envChange].filter(Boolean);

  return { files, conflicts: files.flatMap(({ conflict }) => conflict ?? []), dependencies, variables, changes };
}

export async function applySetup(root, plan) {
  if (plan.conflicts.length) {
    throw new Error(`AI setup has conflicts: ${plan.conflicts.join(' ')}`);
  }

  const createdDir = await mkdir(path.join(root, 'src/ai'), { recursive: true });
  const originals = [];
  try {
    for (const { file, content } of plan.changes) {
      const target = path.join(root, file);
      originals.push({ target, content: await readText(target) });
      await writeFile(target, content);
    }
  } catch (error) {
    await restore(originals, createdDir);

    throw error;
  }
}

async function readText(file) {
  try {
    return await readFile(file, 'utf8');
  } catch (error) {
    if (error.code === 'ENOENT') {
      return undefined;
    }

    throw error;
  }
}

function format(root, file, content) {
  const args = ['fmt', '--no-script', `--stdin-filepath=${path.join(root, file)}`];

  return execFileSync(process.execPath, args, { cwd: root, encoding: 'utf8', input: content });
}

function fileChange(file, current, content) {
  if (current === content) {
    return { file, action: 'keep' };
  }

  return current === undefined
    ? { file, action: 'create', content }
    : { file, conflict: `${file} already exists and differs from the generated file.` };
}

async function planTemplate(root, name) {
  const file = `src/ai/${name}`;
  const content = format(root, file, await readFile(new URL(`${name}.template`, templates), 'utf8'));

  return fileChange(file, await readText(path.join(root, file)), content);
}

function subsets(names) {
  return names.reduce((sets, name) => [...sets, ...sets.map((set) => [...set, name])], [[]]).slice(1);
}

function generatedProviders(render, capability, current) {
  if (current === undefined) {
    return [];
  }

  const candidates = subsets(Object.keys(capabilities[capability].providers));

  return candidates.find((names) => render(names) === current);
}

async function planProviders(root, capability, requested) {
  const file = `src/ai/${capability}-providers.ts`;
  const render = (names) => format(root, file, renderProviders(capability, names));
  const current = await readText(path.join(root, file));
  const existing = generatedProviders(render, capability, current);
  if (!existing) {
    return {
      file,
      conflict: `${file} was edited. Add ${requested.join(', ')} by hand as docs/recipes/ai.md describes.`,
    };
  }

  const content = render([...new Set([...existing, ...requested])]);

  return current === undefined || current === content
    ? fileChange(file, current, content)
    : { file, action: 'update', content };
}

async function planPackageJson(root, selection) {
  const pkg = JSON.parse(await readFile(path.join(root, 'package.json'), 'utf8'));
  const installed = { ...pkg.devDependencies, ...pkg.dependencies };
  const dependencies = packagesFor(selection).map((name) =>
    installed[name] === undefined
      ? { name, version: versions[name], action: 'add' }
      : { name, version: installed[name], action: 'keep' },
  );
  const added = dependencies.filter(({ action }) => action === 'add');
  if (!added.length) {
    return { dependencies };
  }

  const merged = { ...pkg.dependencies, ...Object.fromEntries(added.map(({ name, version }) => [name, version])) };
  pkg.dependencies = Object.fromEntries(Object.entries(merged).sort(([a], [b]) => a.localeCompare(b)));

  return {
    dependencies,
    change: {
      file: 'package.json',
      action: 'update',
      content: format(root, 'package.json', JSON.stringify(pkg)),
    },
  };
}

function appendEnv(current, blocks) {
  const text = blocks
    .map(({ comment, names }) => [comment, ...names.map((name) => `${name}=`)].join('\n'))
    .join('\n\n');

  return current.trim() ? `${current.trimEnd()}\n\n${text}\n` : `${text}\n`;
}

async function planEnv(root, selection) {
  const current = (await readText(path.join(root, '.env.example'))) ?? '';
  const present = new Set(current.split('\n').map((line) => line.split('=')[0]));
  const blocks = envBlocks(selection)
    .map(({ comment, names }) => ({ comment, names: names.filter((name) => !present.has(name)) }))
    .filter(({ names }) => names.length);
  const variables = blocks.flatMap(({ names }) => names);

  return variables.length
    ? { variables, change: { file: '.env.example', action: 'update', content: appendEnv(current, blocks) } }
    : { variables };
}

async function restore(originals, createdDir) {
  for (const { target, content } of originals.reverse()) {
    await (content === undefined ? rm(target, { force: true }) : writeFile(target, content));
  }

  if (createdDir) {
    await rm(createdDir, { recursive: true, force: true });
  }
}
