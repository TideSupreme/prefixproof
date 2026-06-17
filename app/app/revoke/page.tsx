'use client'

import { FormEvent, useEffect, useState } from 'react'
import { useTideCloak } from '@tidecloak/nextjs'
import { AppShell } from '../components/AppShell'
import { getOperatorId, openEnvelopes, readEnvelopes, sealRecord, type LedgerRecord } from '../lib/prefixproof'

export default function RevokePage() {
  const { getValueFromIdToken, token, doEncrypt, doDecrypt } = useTideCloak()
  const [operatorId, setOperatorId] = useState('demo-operator')
  const [revocations, setRevocations] = useState<LedgerRecord[]>([])
  const [result, setResult] = useState<LedgerRecord | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!token) return
    const id = getOperatorId(getValueFromIdToken)
    setOperatorId(id)
    openEnvelopes(readEnvelopes('revocations', id), doDecrypt as any).then(setRevocations).catch(() => {})
  }, [token, getValueFromIdToken, doDecrypt])

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setError('')
    const form = new FormData(event.currentTarget)
    try {
      const { payload } = await sealRecord('revocations', operatorId, {
        prefix: String(form.get('revokePrefix') || ''),
        asn: String(form.get('revokeASN') || '').toUpperCase(),
        reason: String(form.get('revocationReason') || ''),
        status: 'revoked',
      }, doEncrypt as any)
      setResult(payload)
      setRevocations([payload, ...revocations])
      event.currentTarget.reset()
    } catch (err: any) {
      setError(err?.message || 'Could not publish the revocation.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <AppShell current="revoke" eyebrow="Step 4 · Revocation" title="Withdraw a route right loudly enough that verifiers can see it." subtitle="Revocation is not a support ticket. It is a Tide-sealed fact that invalidates matching route authority during verification.">
      <div className="two-grid">
        <section className="form-card">
          <h2>Publish revocation</h2>
          <p>Use this when an ASN relationship ends, a cloud account is compromised, or a delegated route should stop before expiry.</p>
          <div className="divider" />
          <form onSubmit={onSubmit}>
            <label>Revoked prefix
              <input name="revokePrefix" placeholder="198.51.100.0/24" required />
            </label>
            <label>Revoked ASN
              <input name="revokeASN" placeholder="AS64599" required />
            </label>
            <label>Reason
              <textarea name="revocationReason" placeholder="Incident closed; temporary mitigation route must no longer be accepted" required />
            </label>
            <button className="btn" type="submit" disabled={busy}>{busy ? 'Publishing revocation…' : 'Revoke authority'}</button>
          </form>
          {error && <p className="error" style={{ marginTop: 12 }}>{error}</p>}
        </section>

        <section className={result ? 'result-card danger' : 'result-card'}>
          <span className="chip">Withdrawal</span>
          <h2>{result ? 'Route right revoked' : 'No withdrawal published'}</h2>
          <p>{result ? `${result.asn} should no longer originate ${result.prefix}.` : 'Publish a revocation and PrefixProof will show the verifier-facing fact.'}</p>
          {result && <>
            <div className="divider" />
            <p><strong>Reason:</strong> {result.reason}</p>
            <p className="proof"><strong>Revocation proof:</strong> {result.proofId}</p>
          </>}
          <div className="divider" />
          <h3>Revocation ledger</h3>
          {revocations.length === 0 ? <p className="small">No emergency withdrawals yet.</p> : revocations.slice(0, 4).map((record) => (
            <p className="proof" key={String(record.proofId)}>{record.prefix} × {record.asn} · {record.proofId}</p>
          ))}
        </section>
      </div>
    </AppShell>
  )
}
