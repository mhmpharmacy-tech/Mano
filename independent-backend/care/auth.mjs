import { randomBytes } from 'node:crypto';
import { generateRegistrationOptions, verifyRegistrationResponse,
  generateAuthenticationOptions, verifyAuthenticationResponse } from '@simplewebauthn/server';
import { digest, tokenPattern } from '../policy.mjs';
import { CareError, requireValue, transaction } from './database.mjs';

const denied = () => new CareError(401, 'AUTH_FAILED');
const token = () => randomBytes(32).toString('base64url');

export async function beginAuthentication(pool, site, purpose, invite, previous, expectedRole) {
  let account;
  let invitation = null;
  if (purpose === 'register') {
    if (typeof invite !== 'string' || !/^[a-f0-9]{32}$/.test(invite)) throw denied();
    invitation = digest(invite);
    const result = await pool.query(`SELECT a.id,a.label,a.role FROM mano_care.eligible_accounts a
      JOIN mano_care.invitations i ON i.account_id=a.id WHERE i.digest=$1 AND i.expires_at>now()
      AND NOT EXISTS(SELECT 1 FROM mano_care.credentials k WHERE k.account_id=a.id)`, [invitation]);
    if (!(account = result.rows[0]) || (expectedRole && account.role !== expectedRole)) throw denied();
  }
  const options = account ? await generateRegistrationOptions({
    rpName: 'MANO Kid', rpID: site.hostname, userID: Buffer.from(account.id), userName: account.label,
    userDisplayName: account.label, attestationType: 'none', timeout: 120000,
    authenticatorSelection: { residentKey: 'required', userVerification: 'required' },
  }) : await generateAuthenticationOptions({ rpID: site.hostname, userVerification: 'required', timeout: 120000 });
  const flow = token();
  await transaction(pool, async client => {
    if (tokenPattern.test(previous)) await client.query('DELETE FROM mano_care.challenges WHERE digest=$1', [digest(previous)]);
    await client.query(`INSERT INTO mano_care.challenges(digest,purpose,challenge,account_id,invitation_digest)
      VALUES ($1,$2,$3,$4,$5)`, [digest(flow), purpose, options.challenge, account?.id ?? null, invitation]);
  });
  return { options, flow };
}

export async function finishAuthentication(pool, site, purpose, flow, response, previousSession, expectedRole) {
  if (!tokenPattern.test(flow) || !response || typeof response.id !== 'string' || response.id.length > 2048) throw denied();
  // Consume in autocommit. A failed verification cannot resurrect the ceremony.
  const { rows: [ceremony] } = await pool.query(`DELETE FROM mano_care.challenges
    WHERE digest=$1 AND expires_at>now() AND purpose=$2 RETURNING *`, [digest(flow), purpose]);
  if (!ceremony) throw denied();
  const checks = { expectedOrigin: site.origin, expectedRPID: site.hostname,
    expectedChallenge: ceremony.challenge, requireUserVerification: true };
  if (purpose === 'register') {
    let registration;
    try { registration = await verifyRegistrationResponse({ ...checks, response, requireUserPresence: true }); }
    catch { throw denied(); }
    requireValue(registration.verified && registration.registrationInfo?.userVerified, 401, 'AUTH_FAILED');
    const key = registration.registrationInfo.credential;
    await transaction(pool, async client => {
      await client.query('SELECT pg_advisory_xact_lock(hashtextextended($1,0))',[ceremony.account_id]);
      const result = await client.query(`DELETE FROM mano_care.invitations i USING mano_care.eligible_accounts a
        WHERE i.digest=$1 AND i.account_id=$2 AND i.account_id=a.id AND i.expires_at>now() AND ($3::text IS NULL OR a.role=$3) RETURNING i.account_id`,
      [ceremony.invitation_digest, ceremony.account_id, expectedRole ?? null]);
      if (!result.rowCount) throw denied();
      await client.query('INSERT INTO mano_care.credentials(id,account_id,public_key,counter) VALUES ($1,$2,$3,$4)',
        [key.id, ceremony.account_id, Buffer.from(key.publicKey), key.counter]);
    });
    return null; // A fresh signed assertion is required before accessing care data.
  }
  return transaction(pool, async client => {
    const { rows: [binding] } = await client.query('SELECT account_id FROM mano_care.credentials WHERE id=$1',[response.id]);
    if (!binding) throw denied();
    await client.query('SELECT pg_advisory_xact_lock(hashtextextended($1,0))',[binding.account_id]);
    const { rows: [key] } = await client.query(`SELECT k.*,a.role AS account_role FROM mano_care.credentials k
      JOIN mano_care.eligible_accounts a ON a.id=k.account_id WHERE k.id=$1 FOR UPDATE OF k`, [response.id]);
    if (!key || (expectedRole && key.account_role !== expectedRole) || response.response?.userHandle !== Buffer.from(key.account_id).toString('base64url')) throw denied();
    let auth;
    try {
      auth = await verifyAuthenticationResponse({ ...checks, response, credential: {
        id: key.id, publicKey: new Uint8Array(key.public_key), counter: Number(key.counter) } });
    } catch { throw denied(); }
    if (!auth.verified || !auth.authenticationInfo.userVerified) throw denied();
    await client.query('UPDATE mano_care.credentials SET counter=$1 WHERE id=$2', [auth.authenticationInfo.newCounter, key.id]);
    if (tokenPattern.test(previousSession)) {
      await client.query("SELECT set_config('mano_care.session_digest',$1,true)", [digest(previousSession)]);
      await client.query('SELECT mano_care.logout()');
    }
    const session = token();
    await client.query('INSERT INTO mano_care.sessions(digest,account_id) VALUES ($1,$2)', [digest(session), key.account_id]);
    return session;
  });
}
