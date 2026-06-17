'use client'

import { FormEvent, useEffect, useState } from 'react'
import { useTideCloak } from '@tidecloak/nextjs'
import { AppShell } from '../components/AppShell'
import { getOperatorId, openEnvelopes, readEnvelopes, sealRecord, type LedgerRecord } from '../lib/prefixproof'

export default function ClaimPage() {
  const { getValueFromIdToken, token, doEncrypt, doDecrypt } = useTideCloak()
  const [operatorId, setOperatorId] = useState('demo-operator')
  const [records, setRecords] = useState<LedgerRecord[]>([])
  const [result, setResult] = useState<LedgerRecord | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!token) return
    const id = getOperatorId(getValueFromIdToken)
    setOperatorId(id)
    openEnvelopes(readEnvelopes('claims', id), doDecrypt as any).then(setRecords).catch(() => {})
  }, [token, getValueFromIdToken, doDecrypt])

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setError('')
    const form = new FormData(event.currentTarget)
    try {
      const { payload } = await sealRecord('claims', operatorId, {
        prefix: String(form.get('claimPrefix') || ''),
        owner: String(form.get('ownerName') || ''),
        contact: String(form.get('abuseContact') || ''),
        evidence: String(form.get('ownershipEvidence') || ''),
        status: 'claimed',
      }, doEncrypt as any)
      setResult(payload)
      setRecords([payload, ...records])
      event.currentTarget.reset()
    } catch (err: any) {
      setError(err?.message || 'Could not seal the prefix claim.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <AppShell current="claim" eyebrow="Step 1 · Ownership" title="Claim the ones and zeros before anyone delegates them." subtitle="PrefixProof stores only a Tide-encrypted authority manifest. The operator can reopen it; the platform cannot mint a second owner behind their back.">
      <div className="two-grid">
        <section className="form-card">
          <h2>Seal prefix ownership</h2>
          <p>Use documentation you would normally send to an RIR or IRR, but bind it to your Tide identity.</p>
          <div className="divider" />
          <form onSubmit={onSubmit}>
            <label>Prefix
              <input name="claimPrefix" placeholder="203.0.113.0/24" required />
            </label>
            <label>Owner organization
              <input name="ownerName" placeholder="Northstar Exchange Network" required />
            </label>
            <label>Abuse / routing contact
              <input name="abuseContact" placeholder="noc@northstar.example" required />
            </label>
            <label>Ownership evidence
              <textarea name="ownershipEvidence" placeholder="RIR allocation, LOA reference, transfer ticket, or signed customer letter" required />
            </label>
            <button className="btn" type="submit" disabled={busy}>{busy ? 'Sealing with Tide…' : 'Create Tide proof'}</button>
          </form>
          {error && <p className="error" style={{ marginTop: 12 }}>{error}</p>}
        </section>

        <section className={result ? 'result-card success' : 'result-card'}>
          <span className="chip">Encrypted manifest</span>
          <h2>{result ? 'Prefix claim accepted' : 'No claim submitted yet'}</h2>
          <p>{result ? `${result.prefix} is now represented by a Tide-sealed ownership fact.` : 'Submit the form and this panel becomes the public proof preview.'}</p>
          {result && <>
            <div className="divider" />
            <p><strong>Owner:</strong> {result.owner}</p>
            <p><strong>Contact:</strong> {result.contact}</p>
            <p className="proof"><strong>Proof ID:</strong> {result.proofId}</p>
          </>}
          <div className="divider" />
          <h3>Recent reopened claims</h3>
          {records.length === 0 ? <p className="small">Fresh ledger. Your first claim will appear here decrypted.</p> : records.slice(0, 3).map((record) => (
            <p className="proof" key={String(record.proofId)}>{record.prefix} · {record.owner} · {record.proofId}</p>
          ))}
        </section>
      </div>
    </AppShell>
  )
}
