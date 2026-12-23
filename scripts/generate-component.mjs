import { componentLayers, generateComponent } from '@wesley/quality/components';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const args = process.argv.slice(2);

if (args.length !== 2) {
  console.error(`Usage: bun run component:new <${componentLayers.join('|')}> <PascalCaseName>`);
  process.exit(1);
}

const [layer = '', name = ''] = args;
try {
  const created = await generateComponent({ componentsDir: path.join(root, 'src/components'), layer, name });
  for (const file of created) {
    console.log(`created ${path.relative(root, file)}`);
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}
