import { findStoryCoverageProblems } from '@wesley/quality/story-coverage';
import { fileURLToPath } from 'node:url';

const problems = await findStoryCoverageProblems(fileURLToPath(new URL('../src/components', import.meta.url)));

if (problems.length > 0) {
  console.error('Story coverage problems in src/components:');
  for (const problem of problems) {
    console.error(`  ${problem}`);
  }

  process.exit(1);
}
