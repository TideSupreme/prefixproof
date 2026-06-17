'use client'

import { FormEvent, useEffect, useState } from 'react'
import { useTideCloak } from '@tidecloak/nextjs'
import { AppShell } from '../components/AppShell'
import { getOperatorId, isExpired, openEnvelopes, readEnvelopes, type LedgerRecord } from '../lib/prefixproof'

type Verdict = {
  accept: boolean
  headline: string
  detail: string
  checks: { label: string; ok: boolean; value: string }[]
}

export default function VerifyPage() {
  const { getValueFromIdToken, token, doDecrypt } = useTideCloak()
  const [operatorId, setOperatorId] = useState('demo-operator')
  const [claims, setClaims] = useState<LedgerRecord[]>([])
  const [delegations, setDelegations] = useState<LedgerRecord[]>([])
  const [revocations, setRevocations] = useState<LedgerRecord[]>([])
  const [transfers, setTransfers] = useState<LedgerRecord[]>([])
  const [verdict, setVerdict] = useState<Verdict | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!token) return
    const id = getOperatorId(getValueFromIdToken)
    setOperatorId(id)
    Promise.all([
      openEnvelopes(readEnvelopes('claims', id), doDecrypt as any),
      openEnvelopes(readEnvelopes('delegations', id), doDecrypt as any),
      openEnvelopes(readEnvelopes('revocations', id), doDecrypt as any),
      openEnvelopes(readEnvelopes('transfers', id), doDecrypt as any),
    ]).then(([openedClaims, openedDelegations, openedRevocations, openedTransfers]) => {
      setClaims(openedClaims)
      setDelegations(openedDelegations)
      setRevocations(openedRevocations)
      setTransfers(openedTransfers)
    }).catch(() => {})
  }, [token, getValueFromIdToken, doDecrypt])

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    const form = new FormData(event.currentTarget)
    const prefix = String(form.get('verifyPrefix') || '').trim()
    const asn = String(form.get('verifyASN') || '').trim().toUpperCase()
    const claim = claims.find((item) => String(item.prefix) === prefix)
    const delegation = delegations.find((item) => String(item.prefix) === prefix && String(item.asn).toUpperCase() === asn)
    const revoked = revocations.find((item) => String(item.prefix) === prefix && String(item.asn).toUpperCase() === asn)
    const transferred = transfers.find((item) => String(item.prefix) === prefix)
    const expired = isExpired(delegation?.expiresAt)
    const accept = Boolean(claim && delegation && !revoked && !transferred && !expired)

    setVerdict({
      accept,
      headline: accept ? 'Accept this BGP origin' : 'Reject this route announcement',
      detail: accept
        ? `${asn} has a live Tide-sealed delegation for ${prefix}.`
        : `${asn} does not currently satisfy every PrefixProof policy check for ${prefix}.`,
      checks: [
        { label: 'Owner claim exists', ok: Boolean(claim), value: String(claim?.proofId || 'missing') },
        { label: 'ASN delegation exists', ok: Boolean(delegation), value: String(delegation?.proofId || 'missing') },
        { label: 'Delegation not expired', ok: Boolean(delegation && !expired), value: String(delegation?.expiresAt || 'no expiry proof') },
        { label: 'No matching revocation', ok: !revoked, value: String(revoked?.proofId || 'clear') },
        { label: 'No successor transfer', ok: !transferred, value: String(transferred?.proofId || 'clear') },
      ],
    })
    setBusy(false)
  }

  return (
    <AppShell current="verify" eyebrow="Step 3 · Public verifier" title="Turn a proposed BGP announcement into a yes-or-no proof check." subtitle="The verifier decrypts the operator's Tide-sealed facts locally and applies Forseti-style policy: prefix, ASN, expiry, revocation, and transfer must all agree.">
      <div className="two-grid">
        <section className="form-card">
          <h2>Check a route announcement</h2>
          <p>Paste the prefix and origin ASN you are about to accept from BGP. PrefixProof explains every policy decision.</p>
          <div className="divider" />
          <form onSubmit={onSubmit}>
            <label>Announced prefix
              <input name="verifyPrefix" placeholder="203.0.113.0/24" required />
            </label>
            <label>Origin ASN
              <input name="verifyASN" placeholder="AS64500" required />
            </label>
            <label>Observed route path
              <textarea name="observedPath" placeholder="AS64496 AS64500 from edge-rtr-7" required />
            </label>
            <button className="btn" type="submit" disabled={busy}>{busy ? 'Checking route…' : 'Verify announcement'}</button>
          </form>
        </section>

        <section className={verdict ? `result-card ${verdict.accept ? 'success' : 'danger'}` : 'result-card'}>
          <span className="chip">Verdict</span>
          <h2>{verdict ? verdict.headline : 'Awaiting route evidence'}</h2>
          <p>{verdict ? verdict.detail : 'Submit a prefix and ASN to see the exact proof chain a router or route-server would evaluate.'}</p>
          {verdict && <>
            <div className="divider" />
            <div className="stack">
              {verdict.checks.map((check) => (
                <div key={check.label}>
                  <p><strong>{check.ok ? '✓' : '×'} {check.label}</strong></p>
                  <p className="proof">{check.value}</p>
                </div>
              ))}
            </div>
          </>}
          <div className="divider" />
          <p className="small">Loaded ledger: {claims.length} claims, {delegations.length} delegations, {revocations.length} revocations, {transfers.length} transfers for {operatorId}.</p>
        </section>
      </div>
    </AppShell>
  )
}
