## What it is

PrefixProof is a TideCloak-powered MVP for replacing trust-me routing registries with verifiable IP prefix authority. A network operator can claim a prefix, delegate origin rights to an ASN for a time window, revoke that authority, transfer ownership, and verify a proposed BGP announcement from the resulting proof chain.

## How to run

```bash
npm install
npm run dev
```

Open the local Next.js URL, choose **Continue with Tide**, then use the command center links.

## Pages & features

- `/` — branded Tide login cover page with DPoP-aware microcopy.
- `/home` — PrefixProof command center showing decrypted ledger counts and one-click links to every feature.
- `/claim` — seals a prefix ownership manifest with Tide `doEncrypt`, stores only ciphertext, then reopens recent claims with `doDecrypt`.
- `/delegate` — creates a scoped ASN origin delegation tied to a parent claim proof and expiry window.
- `/verify` — public route verifier that checks owner claim, ASN delegation, expiry, revocation, and transfer status.
- `/revoke` — publishes a Tide-sealed withdrawal for a prefix/ASN pair.
- `/transfer` — records successor ownership so future route authority cannot be silently duplicated.

## What's mocked vs real

Real in this MVP: TideCloak login, DPoP support endpoint, user-scoped `doEncrypt` / `doDecrypt`, local ciphertext persistence, decrypted proof-ledger display, and server-side Tide token verification API.

Mocked/simplified: BGP ingestion, RPKI/IRR integrations, multi-operator counter-signing, real Doken issuance, and real Forseti token enforcement. The app models Doken-style scoped delegation and Forseti-style verifier policy in the product flow so the route-security concept is visible end-to-end.