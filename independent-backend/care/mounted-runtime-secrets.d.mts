/** Server-only optional mounted secrets loader. Never mutates the caller's environment. */
export function loadCareMountedSecrets(env?: NodeJS.ProcessEnv, directory?: string): NodeJS.ProcessEnv;
