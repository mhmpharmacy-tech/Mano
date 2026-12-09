import assert from "node:assert/strict";
import test from "node:test";
import { verifyLivePharmacistAccess, verifyPharmacistAccessInTransaction } from "../src/auth";
import { AppError } from "../src/config";
import { InMemoryBackendStore } from "./inMemoryStore";

const pharmacyId = "synthetic_pharmacy";
const uid = "synthetic_staff";
const caller = { uid, token: { manoStaffVerified: true, manoStaffRole: "pharmacist", manoPharmacyId: pharmacyId } };
const denied = (err: unknown) => err instanceof AppError && err.code === "permission-denied";
function fixture() {
  const store = new InMemoryBackendStore();
  store.seedDoc(`pharmacies/${pharmacyId}`, {
    pharmacyId, displayNameFa: "Synthetic pharmacy", active: true, acceptingCases: true,
    createdAt: 1, updatedAt: 1,
  });
  store.seedDoc(`pharmacies/${pharmacyId}/staff/${uid}`, {
    uid, pharmacyId, role: "pharmacist", status: "ACTIVE", credentialVerified: true,
    credentialReference: "Synthetic credential", revokedAt: null, revocationReason: null,
    revokedByUid: null, onboardedByUid: "synthetic_operator", createdAt: 1, updatedAt: 1,
  });
  return store;
}

test("active pharmacist token is denied once deletion lock exists", async () => {
  const store = fixture();
  assert.equal((await verifyLivePharmacistAccess(store, caller, pharmacyId)).staff.uid, uid);
  store.seedDoc(`accountDeletionLocks/${uid}`, { startedAt: 1 });
  await assert.rejects(() => verifyLivePharmacistAccess(store, caller, pharmacyId), denied);
  await assert.rejects(() => store.runTransaction(tx =>
    verifyPharmacistAccessInTransaction(tx, caller, pharmacyId)), denied);
});

test("clinical mutation rechecks deletion lock inside its own transaction", async () => {
  const store = fixture();
  await verifyLivePharmacistAccess(store, caller, pharmacyId);
  store.seedDoc(`accountDeletionLocks/${uid}`, { startedAt: 1 });
  await assert.rejects(() => store.runTransaction(async tx => {
    await verifyPharmacistAccessInTransaction(tx, caller, pharmacyId);
    tx.set("syntheticClinicalCases/attempt", { updated: true });
  }), denied);
  assert.equal(store.peekDoc("syntheticClinicalCases/attempt"), null);
});
