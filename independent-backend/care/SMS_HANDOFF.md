# Pharmacy SMS handoff — staged rollout

This change adds **copy-only** SMS drafts, not provider sending or production account activation. Families who have not yet enrolled receive the generic family-entry invitation; it does not claim that a private card was already created or grant access to any pre-existing card. When an issued card exists for an authorized family, the pharmacist may copy a fixed direct link after existing recorded handover consent and separately confirming the family's SMS consent and matching the destination number. The direct link is only an opaque case locator, requiring the authorized family session, and must continue to reflect withdrawal/recall. No clinical details, names, doses, phone numbers, access tokens or user-supplied URLs enter the message. The application stores no phone number in this phase. A copy is not a send or delivery receipt. Existing printed directions and urgent safety guidance remain unchanged.

## HostIran provider
Official documentation: https://hashe.me/docs/sms . It lists HTTPS base `https://rest.payamak-panel.com/api/SendSMS`, POST, JSON, `token` header and panel username/password in the JSON body.
Activation requires approved account documents, an authorized sender number, sufficient existing credit, confirmation of URL/link support and exact endpoint/request/response contract, and secrets provisioned privately on the server. No purchase, new service, changing account settings, sending to a real number or exposing credentials is part of this PR.

## Activation acceptance
1. Keep automatic delivery disabled until the secure Care runtime, family sign-up, staff access, patient identity and case authorization are verified.
2. Collect family phone only with independent specific informed consent, verify ownership, encrypt it at rest, and enforce scoped server-side permissions. For pre-enrollment case delivery, use expiring single-use invitation binding and separately verified account ownership; never associate a fresh account with an existing card merely from a link.
3. Add a dedicated consented SMS outbox, unique idempotency key and retry/uncertain-delivery policy; verify current consent and active card again at claim/send. Provider secrets never enter browser or git. Do not retry an uncertain accepted send automatically.
4. Use only a fixed approved template and the canonical HTTPS origin; prevent marketing without separate opt-in. Never include treatment detail in SMS, query parameters, provider logs or analytics. Track aggregate counts only, not medical identity.
5. Test synthetic account invitation, signup, wrong account denial, exact card, revoked consent, recall, failed delivery, duplicate suppression, and current delivery status. Only a separate owner-authorized single recipient pilot may test actual delivery and cost.
6. Confirm registration and card workflow end-to-end before advertising real private record availability.
