// Public browser configuration only. Adding a key requires explicit review.
const publicKeys = new Set([
  'VITE_MANO_PRIVATE_CARE',
  'VITE_MANO_ONLINE_ENABLED',
  'VITE_MANO_CATALOG_REVIEW',
  'VITE_FIREBASE_API_KEY',
  'VITE_FIREBASE_AUTH_DOMAIN',
  'VITE_FIREBASE_PROJECT_ID',
  'VITE_FIREBASE_APP_ID',
  'VITE_FIREBASE_FUNCTIONS_REGION',
  'VITE_FIREBASE_APPCHECK_SITE_KEY',
]);

export function assertPublicBuildEnv(env: Record<string, string | undefined>): void {
  const unknown = Object.keys(env).filter(key => key.startsWith('VITE_') && !publicKeys.has(key));
  // Never echo environment values or arbitrary variable names.
  if (unknown.length) throw new Error('Unreviewed VITE_ environment variables; browser build blocked.');
  // Catch direct accidental reuse of a known server-side secret as a public value.
  const secrets = ['GEMINI_API_KEY','MANO_GATEWAY_ACCESS_TOKEN','MANO_STAGE_ACCESS_TOKEN',
    'MANO_CARE_DATABASE_URL','MANO_CARE_OPERATOR_URL','MANO_CARE_MAIL_API_TOKEN','MANO_CARE_SMTP_PASSWORD','MANO_CARE_NOTICE_SMTP_PASSWORD','MANO_CARE_FAMILY_AUTH_KEY','DATABASE_URL','KAVENEGAR_API_KEY']
    .map(key => env[key]).filter((value): value is string => typeof value === 'string' && value.trim().length > 0);
  if ([...publicKeys].some(key => env[key] && secrets.includes(env[key]!))) {
    throw new Error('Server-side secret reused in browser configuration; build blocked.');
  }
}
