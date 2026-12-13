import test from 'node:test';
import assert from 'node:assert/strict';
import { assertPublicBuildEnv } from '../../scripts/public-build-env.ts';

test('only explicitly reviewed public Vite keys are accepted', () => {
  assert.doesNotThrow(() => assertPublicBuildEnv({
    VITE_MANO_PRIVATE_CARE:'true', VITE_MANO_ONLINE_ENABLED:'false',
    VITE_MANO_CATALOG_REVIEW:'true', VITE_FIREBASE_API_KEY:'public-firebase-fixture',
    VITE_FIREBASE_AUTH_DOMAIN:'example.invalid',VITE_FIREBASE_PROJECT_ID:'synthetic-fixture',
    VITE_FIREBASE_APP_ID:'fixture',VITE_FIREBASE_FUNCTIONS_REGION:'us-central1',
    VITE_FIREBASE_APPCHECK_SITE_KEY:'public-fixture',GEMINI_API_KEY:'synthetic-server-secret'
  }));
  for (const name of ['VITE_GEMINI_API_KEY','VITE_DATABASE_URL','VITE_KAVENEGAR_API_KEY','VITE_MANO_GATEWAY_ACCESS_TOKEN','VITE_UNKNOWN']) {
    assert.throws(() => assertPublicBuildEnv({[name]:'never-print-this-fixture'}), (error: unknown) =>
      error instanceof Error && error.message.includes('build blocked') &&
      !error.message.includes(name) && !error.message.includes('never-print-this-fixture'));
  }
});

test('server-only values cannot be copied verbatim into a permitted public variable', () => {
  assert.throws(() => assertPublicBuildEnv({
    GEMINI_API_KEY:'synthetic-server-secret',VITE_FIREBASE_API_KEY:'synthetic-server-secret'
  }), /build blocked/);
  assert.doesNotThrow(() => assertPublicBuildEnv({GEMINI_API_KEY:'',VITE_FIREBASE_API_KEY:''}));
  for (const key of ['MANO_CARE_MAIL_API_TOKEN', 'MANO_CARE_SMTP_PASSWORD','MANO_CARE_NOTICE_SMTP_PASSWORD', 'MANO_CARE_FAMILY_AUTH_KEY']) {
    assert.throws(() => assertPublicBuildEnv({ [key]: 'synthetic-private-value', VITE_FIREBASE_API_KEY: 'synthetic-private-value' }), /build blocked/);
  }
});
