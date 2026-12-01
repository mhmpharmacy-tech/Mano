import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);

function resolveServerExecArgs(serverPath) {
  const [majorStr, minorStr] = process.versions.node.split('.');
  const major = Number.parseInt(majorStr || '0', 10);
  const minor = Number.parseInt(minorStr || '0', 10);

  // Node.js 24+ (including Liara's Node 24 runtime) executes erasable TypeScript
  // natively without requiring devDependencies such as tsx in production.
  if (major >= 24 || (major === 22 && minor >= 18)) {
    return [serverPath];
  }

  try {
    require.resolve('tsx');
    return ['--import', 'tsx', serverPath];
  } catch {
    if (major >= 22 && minor >= 6) {
      return ['--experimental-strip-types', serverPath];
    }
    return ['--import', 'tsx', serverPath];
  }
}

// Existing website remains the default. No automatic fallback from a failed care launch.
if (process.env.MANO_CARE_LIARA_REVIEW === 'true') {
  try {
    const { startLiaraReview } = await import('../independent-backend/care/liara-host.mjs');
    await startLiaraReview();
  } catch {
    console.error('MANO care review startup refused; verify build, private database and trusted ingress configuration.');
    process.exitCode = 1;
  }
} else {
  const serverPath = fileURLToPath(new URL('../server.ts', import.meta.url));
  const execArgs = resolveServerExecArgs(serverPath);
  const childEnv = {
    ...process.env,
    NODE_ENV: process.env.NODE_ENV || 'production',
  };
  const child = spawn(process.execPath, execArgs, { stdio: 'inherit', env: childEnv });
  for (const signal of ['SIGINT', 'SIGTERM']) {
    process.on(signal, () => child.kill(signal));
  }
  child.once('error', () => {
    console.error('MANO website startup failed');
    process.exitCode = 1;
  });
  child.once('exit', (code, signal) => {
    process.exitCode = code ?? (signal === 'SIGINT' ? 130 : 143);
  });
}
