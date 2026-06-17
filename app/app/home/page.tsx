'use client'

import Link from 'next/link'
import { useCallback, useEffect, useState } from 'react'
import { useTideCloak } from '@tidecloak/nextjs'
import { AppShell } from '../components/AppShell'
import { getOperatorId, openEnvelopes, readEnvelopes, type LedgerRecord } from '../lib/prefixproof'

const featureCards = [
  { href: '/claim', title: 'Claim a prefix', copy: 'Seal an ownership manifest only the operator can reopen.' },
  { href: '/delegate', title: 'Delegate origin rights', copy: 'Issue scoped ASN authority for a specific time window.' },
  { href: '/verify', title: 'Verify a route', copy: 'Check prefix, ASN, expiry, transfer, and revocation together.' },
  { href: '/revoke', title: 'Revoke authority', copy: 'Publish a signed withdrawal that verifiers can honor immediately.' },
  { href: '/transfer', title: 'Transfer ownership', copy: 'Move a prefix to a successor without a silent registry override.' },
]

export default function HomePage() {
  const { logout, getValueFromIdToken, token, doDecrypt } = useTideCloak()
  const [operator, setOperator] = useState('operator')
  const [claims, setClaims] = useState<LedgerRecord[]>([])
  const [delegations, setDelegations] = useState<LedgerRecord[]>([])

  useEffect(() => {
    if (!token) return
    const id = getOperatorId(getValueFromIdToken)
    setOperator(String(getValueFromIdToken('preferred_username') || id))
    Promise.all([
      openEnvelopes(readEnvelopes('claims', id), doDecrypt),
      openEnvelopes(readEnvelopes('delegations', id), doDecrypt),
    ]).then(([openedClaims, openedDelegations]) => {
      setClaims(openedClaims)
      setDelegations(openedDelegations)
    }).catch(() => {})
  }, [token, getValueFromIdToken, doDecrypt])

  const onLogout = useCallback(() => logout(), [logout])

  return (
    <AppShell
      current="home"
      eyebrow="Command center"
      title={`Good routing, ${operator}. Bad announcements need proof now.`}
      subtitle="Build a public chain of prefix claims, delegated origin rights, transfers, and revocations. TideCloak keeps the route authority cryptographic instead of custodial."
    >
      <section className="grid" style={{ marginBottom: 24 }}>
        <div className="stat-card">
          <span className="eyebrow">Owned prefixes</span>
          <h2>{claims.length}</h2>
          <p>Encrypted ownership manifests restored with your Tide identity.</p>
        </div>
        <div className="stat-card">
          <span className="eyebrow">Active delegations</span>
          <h2>{delegations.length}</h2>
          <p>ASN rights are scoped by prefix, policy, and expiry.</p>
        </div>
        <div className="stat-card">
          <span className="eyebrow">Trust anchor</span>
          <h2>None</h2>
          <p>No live registrar database gets a hidden duplicate-route switch.</p>
        </div>
      </section>

      <section className="grid">
        {featureCards.map((card) => (
          <Link className="card feature-card" href={card.href} key={card.href}>
            <span className="chip">Open</span>
            <h3 style={{ marginTop: 16 }}>{card.title}</h3>
            <p>{card.copy}</p>
          </Link>
        ))}
        <button className="card feature-card" onClick={onLogout} style={{ textAlign: 'left', cursor: 'pointer' }}>
          <span className="chip">Session</span>
          <h3 style={{ marginTop: 16 }}>Log out</h3>
          <p>End this DPoP-bound operator session.</p>
        </button>
      </section>
    </AppShell>
  )
}

