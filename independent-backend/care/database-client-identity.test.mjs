import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { readDatabaseClientIdentity } from './database-client-identity.mjs';

test('role-specific database identity configuration fails closed (synthetic files only)', () => {
  const dir=mkdtempSync(join(tmpdir(),'mano-client-identity-'));
  try {
    const file=(name)=>{const path=join(dir,name);writeFileSync(path,name,{mode:0o600});return path};
    const env={
      MANO_CARE_DB_CLIENT_CERT_FILE:file('app-cert'),
      MANO_CARE_DB_CLIENT_KEY_FILE:file('app-key'),
      MANO_CARE_OPERATOR_DB_CLIENT_CERT_FILE:file('operator-cert'),
      MANO_CARE_OPERATOR_DB_CLIENT_KEY_FILE:file('operator-key'),
    };
    const caFile=file('server-ca');
    assert.deepEqual(readDatabaseClientIdentity({operator:false,env,caFile}),{cert:'app-cert',key:'app-key'});
    assert.deepEqual(readDatabaseClientIdentity({operator:true,env,caFile}),{cert:'operator-cert',key:'operator-key'});
    assert.deepEqual(readDatabaseClientIdentity({operator:false,env:{},caFile}),{});
    assert.throws(()=>readDatabaseClientIdentity({operator:false,env:{...env,MANO_CARE_DB_CLIENT_KEY_FILE:''},caFile}));
    assert.throws(()=>readDatabaseClientIdentity({operator:true,env:{...env,MANO_CARE_OPERATOR_DB_CLIENT_CERT_FILE:''},caFile}));
    assert.throws(()=>readDatabaseClientIdentity({operator:false,env,caFile,plaintext:true}));
    assert.throws(()=>readDatabaseClientIdentity({operator:false,env}));
    assert.throws(()=>readDatabaseClientIdentity({operator:false,env:{...env,MANO_CARE_DB_CLIENT_KEY_FILE:join(dir,'missing')},caFile}));
  } finally { rmSync(dir,{recursive:true,force:true}); }
});
