/**
 * Direct in-process ESM startup entrypoint for cPanel / DirectAdmin Node.js Selector (Phusion Passenger).
 * Runs Node 22+ native TypeScript support directly without spawning child processes.
 */
process.env.NODE_ENV = process.env.NODE_ENV || 'production';

// On cPanel / DirectAdmin, traffic arrives via 1 reverse proxy hop (Apache / Nginx / LiteSpeed).
if (process.env.MANO_TRUST_PROXY === undefined) {
  process.env.MANO_TRUST_PROXY = '1';
}

const { startServer } = await import('../server.ts');
await startServer();
