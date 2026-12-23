import { spawn } from 'node:child_process';
import { readdir, rm } from 'node:fs/promises';

const build = spawn(process.execPath, ['run', 'vite', 'build'], { stdio: 'inherit' });
try {
  process.exitCode = await new Promise((resolve, handleError) => {
    const handleExit = (code) => resolve(code ?? 1);
    build.on('error', handleError);
    build.on('exit', handleExit);
  });
} finally {
  const publicDir = '.output/public';
  const files = await readdir(publicDir, { recursive: true }).catch((error) => {
    if (error.code === 'ENOENT') {
      return [];
    }

    throw error;
  });
  await Promise.all(
    files.filter((file) => /\.map(?:\.(?:gz|br))?$/.test(file)).map((file) => rm(`${publicDir}/${file}`)),
  );
}
