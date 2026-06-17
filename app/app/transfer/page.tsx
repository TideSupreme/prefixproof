'use client'

import { FormEvent, useEffect, useState } from 'react'
import { useTideCloak } from '@tidecloak/nextjs'
import { AppShell } from '../components/AppShell'
import { getOperatorId, openEnvelopes, readEnvelopes, sealRecord, type LedgerRecord } from '../lib/prefixproof'

export default function TransferPage() {
  const { getValueFromIdToken, token, doEncrypt, doDecrypt } = useTideCloak()
  const [operatorId, setOperatorId] = useState('demo-operator')
  const [transfers, setTransfers] = useState<LedgerRecord[]>([])
  const [result, setResult] = useState<LedgerRecord | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!token) return
    const id = getOperatorId(getValueFromIdToken)
    setOperatorId(id)
    openEnvelopes(readEnvelopes('transfers', id), doDecrypt as any).then(setTransfers).catch(() => {})
  }, [token, getValueFromIdToken, doDecrypt])

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setError('')
    const form = new FormData(event.currentTarget)
    try {
      const { payload } = await sealRecord('transfers', operatorId, {
        prefix: String(form.get('transferPrefix') || ''),
        newOwner: String(form.get('newOwner') || ''),
        successorASN: String(form.get('successorASN') || '').toUpperCase(),
        transferMemo: String(form.get('transferMemo') || ''),
        status: 'transferred',
      }, doEncrypt as any)
      setResult(payload)
      setTransfers([payload, ...transfers])
      event.currentTarget.reset()
    } catch (err: any) {
      setError(err?.message || 'Could not seal the transfer.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <AppShell current="transfer" eyebrow="Step 5 · Transfer" title="Move ownership without a registry override nobody can audit." subtitle="Transfers become explicit proofs linked to the previous operator session, not silent edits in an authority database.">
      <div className="two-grid">
        <section className="form-card">
          <h2>Transfer prefix control</h2>
          <p>The new holder gets a visible successor fact. The old holder cannot secretly keep issuing valid delegations for the same prefix.</p>
          <div className="divider" />
          <form onSubmit={onSubmit}>
            <label>Transferred prefix
              <input name="transferPrefix" placeholder="192.0.2.0/24" required />
            </label>
            <label>New owner
              <input name="newOwner" placeholder="HarborNet Research Transit" required />
            </label>
            <label>Successor ASN
              <input name="successorASN" placeholder="AS64555" required />
            </label>
            <label>Transfer memo
              <textarea name="transferMemo" placeholder="Asset sale completed; route authority moves at 00:00 UTC" required />
            </label>
            <button className="btn" type="submit" disabled={busy}>{busy ? 'Sealing transfer…' : 'Transfer ownership'}</button>
          </form>
          {error && <p className="error" style={{ marginTop: 12 }}>{error}</p>}
        </section>

        <section className={result ? 'result-card success' : 'result-card'}>
          <span className="chip">Successor proof</span>
          <h2>{result ? 'Ownership moved' : 'No transfer sealed yet'}</h2>
          <p>{result ? `${result.newOwner} is the visible successor for ${result.prefix}.` : 'Submit a transfer and the route ledger shows the new authority holder.'}</p>
          {result && <>
            <div className="divider" />
            <p><strong>Successor ASN:</strong> {result.successorASN}</p>
            <p className="proof"><strong>Transfer proof:</strong> {result.proofId}</p>
          </>}
          <div className="divider" />
          <h3>Transfer ledger</h3>
          {transfers.length === 0 ? <p className="small">No moved prefixes yet.</p> : transfers.slice(0, 4).map((record) => (
            <p className="proof" key={String(record.proofId)}>{record.prefix} → {record.newOwner} · {record.proofId}</p>
          ))}
        </section>
      </div>
    </AppShell>
  )
}
