'use client'

import { useCallback, useEffect } from 'react'
import { useTideCloak } from '@tidecloak/nextjs'
import { useRouter } from 'next/navigation'

export default function LoginPage() {
  const { login, authenticated, isInitializing } = useTideCloak()
  const router = useRouter()

  const onLogin = useCallback(() => {
    login()
  }, [login])

  useEffect(() => {
    if (authenticated) router.push('/home')
  }, [authenticated, router])

  return (
    <main className="page">
      <div className="shell hero" style={{ alignItems: 'center', minHeight: 'calc(100vh - 80px)' }}>
        <section className="hero-card">
          <div className="brand-lockup" style={{ marginBottom: 24 }}>
            <span className="logo">Pƒ</span>
            <span>
              <span className="brand-title">PrefixProof</span>
              <span className="brand-tag">Public route authority, privately controlled</span>
            </span>
          </div>
          <span className="eyebrow">BGP authority without the master switch</span>
          <h1>Stop forged route announcements before the internet believes them.</h1>
          <p>
            Claim an IP prefix, delegate one ASN for one time window, and let anyone verify the route from a Tide-backed proof — not a stale registry row.
          </p>
          <button className="btn" onClick={onLogin} style={{ marginTop: 24 }} disabled={isInitializing}>
            {isInitializing ? 'Preparing Tide session…' : 'Continue with Tide'}
          </button>
          <p className="small" style={{ marginTop: 12 }}>
            DPoP-bound login keeps a copied token from becoming copied route authority.
          </p>
        </section>

        <aside className="route-graphic" aria-label="Route proof preview">
          <div className="node">
            <span className="chip" style={{ color: 'white', borderColor: 'rgba(255,255,255,.38)', background: 'rgba(255,255,255,.13)' }}>Prefix owner</span>
            <strong>203.0.113.0/24</strong>
            <small>Encrypted Tide authority manifest</small>
          </div>
          <div className="node" style={{ marginLeft: 42 }}>
            <span className="chip" style={{ color: 'white', borderColor: 'rgba(255,255,255,.38)', background: 'rgba(255,255,255,.13)' }}>Delegated origin</span>
            <strong>AS64500 · expires 18:00 UTC</strong>
            <small>Scoped capability, not a shared credential</small>
          </div>
          <div className="node" style={{ marginLeft: 84 }}>
            <span className="chip" style={{ color: 'white', borderColor: 'rgba(255,255,255,.38)', background: 'rgba(255,255,255,.13)' }}>Verifier</span>
            <strong>Accept route</strong>
            <small>Ownership + ASN + time + revocation all check out</small>
          </div>
        </aside>
      </div>
    </main>
  )
}
