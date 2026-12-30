import { closeSync, constants, fstatSync, lstatSync, openSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = '/run/mano-client-secrets/app';
const allowed = new Set([
  'MANO_CARE_DATABASE_URL',
  'MANO_CARE_FAMILY_AUTH_KEY',
  'MANO_CARE_SMTP_USER',
  'MANO_CARE_SMTP_PASSWORD',
]);

// Optional file-backed secrets. Only the guarded Care runtime receives these.
// No operator credential, arbitrary env name, browser variable, or path from the panel.
export function loadCareMountedSecrets(env = process.env, directory = root) {
  if (env.MANO_CARE_MOUNTED_SECRETS_ENABLED !== 'true') return env;
  let fd;
  try {
    const dir = lstatSync(directory);
    const uid = process.getuid();
    if (!dir.isDirectory() || dir.uid !== uid || (dir.mode & 0o777) !== 0o700) throw Error();
    fd = openSync(join(directory, 'runtime-secrets.json'), constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
    const stat = fstatSync(fd);
    if (!stat.isFile() || stat.uid !== uid || stat.nlink !== 1 || (stat.mode & 0o777) !== 0o600 ||
        stat.size < 2 || stat.size > 8192) throw Error();
    const data = JSON.parse(readFileSync(fd, 'utf8'));
    if (!data || typeof data !== 'object' || Array.isArray(data)) throw Error();
    const result = {...env};
    for (const [name, value] of Object.entries(data)) {
      if (!allowed.has(name) || typeof value !== 'string' || !value.trim() ||
          value.length > 2048 || /[\u0000\r\n]/.test(value) || (env[name] !== undefined && env[name] !== '')) throw Error();
      result[name] = value;
    }
    if (!result.MANO_CARE_DATABASE_URL) throw Error();
    return result;
  } catch {
    // Never include the JSON, parser error, path details, URL or credential in logs.
    throw Error('CARE_MOUNTED_SECRETS_INVALID');
  } finally {
    if (fd !== undefined) closeSync(fd);
  }
}
