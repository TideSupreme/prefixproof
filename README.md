# PrefixProof

> a TideCloak-powered route authority layer where ownership and origin permission travel as a public, verifiable proof

## Why use it

In BGP today, the wrong network can stand up and say, “I own YouTube,” “I own your wallet,” or “I own that bank,” and too much of the internet still has to decide whether to believe a registry, a route object, or an operator who might be wrong, compromised, or asleep.

That failure hurts everyone with an IP prefix: cloud providers, exchanges, hospitals, telecoms, governments, and the users whose traffic silently takes the wrong path. RPKI helps, but it still anchors trust in registries and live control planes. If the authority can be stale, coerced, breached, or overridden, forged route authority is still possible.

We built PrefixProof: a TideCloak-powered route authority layer where ownership and origin permission travel as a public, verifiable proof. An operator claims a prefix, delegates a specific ASN for a time window, revokes or transfers that authority, and a verifier answers one question in plain English: should this route announcement be accepted?

The centerpiece is TideCloak. PrefixProof doesn’t ask a registrar, cloud console, or hidden master key to bless the route at verification time. The operator’s authority manifest is encrypted and decrypted through Tide’s user-owned cryptography, so the app can persist the evidence while the platform cannot read or mint it. The session is DPoP-bound, so stealing a bearer token doesn’t become stealing route authority. Server verification uses Tide-issued identity claims, tying actions to a cryptographic user identity instead of a dashboard account. And the delegation model maps cleanly to Tide’s Doken idea: lend scoped power — one ASN, one prefix, one expiry — without handing over the owner’s key. The Forseti-style policy is visible too: a route is only valid if the token itself satisfies prefix, ASN, status, and time rules. Without TideCloak, someone has to hold the master key, run the privileged database, or become the trusted middleman. Here, that middleman simply doesn’t exist.

This is for network operators, exchanges, cloud providers, RIR-adjacent tooling, and routing security teams who need route legitimacy to be checked by anyone, not granted by someone. PrefixProof turns BGP trust from “believe my database” into “verify this fact,” and that’s the internet we should have been routing on all along.

## What it is

A [Next.js](https://nextjs.org) app secured with [TideCloak](https://tidecloak.com) — decentralized identity where keys are split across a network, so **no single server (not even this app) ever holds a usable copy**. Login, sessions, and the app's sensitive data are protected by that model.

## Prerequisites

- **Node.js 20+**
- **Docker** (to run TideCloak locally)
- **`jq`** and **`curl`** (used by the init script)

## Run it locally

**1. Start TideCloak** (the public dev image — has a pre-configured entrypoint, do *not* append `start-dev`):

```bash
docker run -d --name tidecloak -p 8080:8080 \
  -e KC_BOOTSTRAP_ADMIN_USERNAME=admin \
  -e KC_BOOTSTRAP_ADMIN_PASSWORD=password \
  tideorg/tidecloak-dev:latest

# wait until it answers:
until curl -sf http://localhost:8080 >/dev/null; do sleep 3; done
```

**2. Install and initialise** (the init script wires up TideCloak — see below):

```bash
cd app
npm install
npm run init
```

**3. Start the app:**

```bash
npm run dev
```

Open **http://localhost:3000**.

## Initialising TideCloak (what `npm run init` does)

`npm run init` runs [`init/tcinit.sh`](app/init/tcinit.sh) against your local TideCloak and:

- creates the **`nextjs-test`** realm and the **`myclient`** client,
- enables the **Tide IdP** and **IGA** (identity governance),
- creates an **`admin`** user and prints an account-link invite,
- writes the adapter config to **`tidecloak.json`**, which the app reads.

TideCloak admin console: **http://localhost:8080** (`admin` / `password`).

## Using it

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

---

Built on [TideCloak](https://tidecloak.com). The product story is in **[pitch.md](pitch.md)**.
