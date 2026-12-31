import {test} from 'node:test';
import assert from 'node:assert/strict';
import {chmodSync, mkdtempSync, rmSync, writeFileSync, symlinkSync, unlinkSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {loadCareMountedSecrets} from '../independent-backend/care/mounted-runtime-secrets.mjs';
const enabled = {MANO_CARE_MOUNTED_SECRETS_ENABLED:'true'};
test('mounted secrets disabled by default, no file is read', () => {
  const env = {MANO_CARE_DATABASE_URL:'synthetic'};
  assert.equal(loadCareMountedSecrets(env, '/does-not-exist'), env);
});
test('mounted secrets populate only a separate runtime environment and reject unsafe storage', () => {
  const dir = mkdtempSync(join(tmpdir(),'mano-secrets-test-'));
  const path = join(dir,'runtime-secrets.json');
  const data = {MANO_CARE_DATABASE_URL:'postgresql://synthetic',MANO_CARE_FAMILY_AUTH_KEY:'synthetic'};
  const write = (value: object, mode=0o600) => {writeFileSync(path,JSON.stringify(value),{mode:0o600});chmodSync(path,mode);};
  const invalid = () => assert.throws(()=>loadCareMountedSecrets(enabled,dir), /CARE_MOUNTED_SECRETS_INVALID/);
  try {
    write(data);
    assert.deepEqual(loadCareMountedSecrets(enabled,dir),{...enabled,...data});
    assert.deepEqual(enabled,{MANO_CARE_MOUNTED_SECRETS_ENABLED:'true'});
    assert.throws(()=>loadCareMountedSecrets({...enabled,MANO_CARE_DATABASE_URL:'conflict'},dir), /CARE_MOUNTED_SECRETS_INVALID/);
    write({...data,MANO_CARE_OPERATOR_URL:'not-allowed'});invalid();
    write({...data,VITE_MANO_EXAMPLE:'not-allowed'});invalid();
    write(data,0o644);invalid();
    write(data);chmodSync(dir,0o755);invalid();chmodSync(dir,0o700);
    unlinkSync(path);symlinkSync('/dev/null',path);invalid();
    unlinkSync(path);write({});invalid();
    writeFileSync(path,'invalid JSON marker',{mode:0o600});invalid();
  } finally {rmSync(dir,{recursive:true,force:true});}
});
