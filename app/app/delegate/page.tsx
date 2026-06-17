'use client'

import { FormEvent, useEffect, useState } from 'react'
import { useTideCloak } from '@tidecloak/nextjs'
import { AppShell } from '../components/AppShell'
import { getOperatorId, openEnvelopes, readEnvelopes, sealRecord, type LedgerRecord } from '../lib/prefixproof'

export default function DelegatePage() {
  const { getValueFromIdToken, token, doEncrypt, doDecrypt } = useTideCloak()
  const [operatorId, setOperatorId] = useState('demo-operator')
  const [claims, setClaims] = useState<LedgerRecord[]>([])
  const [delegations, setDelegations] = useState<LedgerRecord[]>([])
  const [result, setResult] = useState<LedgerRecord | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!token) return
    const id = getOperatorId(getValueFromIdToken)
    setOperatorId(id)
    Promise.all([
      openEnvelopes(readEnvelopes('claims', id), doDecrypt as any),
      openEnvelopes(readEnvelopes('delegations', id), doDecrypt as any),
    ]).then(([openedClaims, openedDelegations]) => {
      setClaims(openedClaims)
      setDelegations(openedDelegations)
    }).catch(() => {})
  }, [token, getValueFromIdToken, doDecrypt])

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setError('')
    const form = new FormData(event.currentTarget)
    const prefix = String(form.get('delegatePrefix') || '')
    const claim = claims.find((item) => item.prefix === prefix)
    try {
      const { payload } = await sealRecord('delegations', operatorId, {
        prefix,
        asn: String(form.get('originASN') || '').toUpperCase(),
        expiresAt: String(form.get('expiresAt') || ''),
        policy: String(form.get('routePolicy') || ''),
        status: 'delegated',
        parentProof: String(claim?.proofId || 'claim-pending'),
      }, doEncrypt as any)
      setResult(payload)
      setDelegations([payload, ...delegations])
      event.currentTarget.reset()
    } catch (err: any) {
      setError(err?.message || 'Could not create the delegation proof.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <AppShell current="delegate" eyebrow="Step 2 · Delegation" title="Lend origin authority without lending the owner key." subtitle="A Tide-sealed delegation behaves like a scoped capability: one ASN, one prefix, one policy, one expiry.">
      <div className="two-grid">
        <section className="form-card">
          <h2>Delegate origin rights</h2>
          <p>Delegation is explicit and time-bounded. If no claim exists yet, PrefixProof records the parent as pending instead of inventing authority.</p>
          <div className="divider" />
          <form onSubmit={onSubmit}>
            <label>Delegated prefix
              <input name="delegatePrefix" placeholder="203.0.113.0/24" required />
            </label>
            <label>Origin ASN
              <input name="originASN" placeholder="AS64500" required />
            </label>
            <label>Expiry window
              <input name="expiresAt" placeholder="2026-06-18T18:00:00Z" required />
            </label>
            <label>Route policy
              <textarea name="routePolicy" placeholder="Only advertise exact /24 from Northstar edge POPs during incident response" required />
            </label>
            <button className="btn" type="submit" disabled={busy}>{busy ? 'Minting scoped proof…' : 'Create delegation'}</button>
          </form>
          {error && <p className="error" style={{ marginTop: 12 }}>{error}</p>}
        </section>

        <section className={result ? 'result-card success' : 'result-card'}>
          <span className="chip">Doken-style scope</span>
          <h2>{result ? 'ASN authority delegated' : 'Waiting for delegation'}</h2>
          <p>{result ? `${result.asn} may originate ${result.prefix} until ${result.expiresAt}.` : 'Submit once and the verifier can use this scoped proof.'}</p>
          {result && <>
            <div className="divider" />
            <p><strong>Parent proof:</strong> {result.parentProof}</p>
            <p className="proof"><strong>Delegation proof:</strong> {result.proofId}</p>
          </>}
          <div className="divider" />
          <h3>Recent delegations</h3>
          {delegations.length === 0 ? <p className="small">No scoped origin rights yet.</p> : delegations.slice(0, 4).map((record) => (
            <p className="proof" key={String(record.proofId)}>{record.prefix} → {record.asn} · expires {record.expiresAt}</p>
          ))}
        </section>
      </div>
    </AppShell>
  )
}
