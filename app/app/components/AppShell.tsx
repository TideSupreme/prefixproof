import Link from 'next/link'
import type { ReactNode } from 'react'

const navItems = [
  ['home', '/home', 'Command'],
  ['claim', '/claim', 'Claim'],
  ['delegate', '/delegate', 'Delegate'],
  ['verify', '/verify', 'Verify'],
  ['revoke', '/revoke', 'Revoke'],
  ['transfer', '/transfer', 'Transfer'],
] as const

export function AppShell({
  current,
  eyebrow,
  title,
  subtitle,
  children,
}: {
  current: string
  eyebrow: string
  title: string
  subtitle: string
  children: ReactNode
}) {
  return (
    <main className="page">
      <div className="shell">
        <header className="topbar">
          <Link href="/home" className="brand-lockup" aria-label="PrefixProof home">
            <span className="logo">Pƒ</span>
            <span>
              <span className="brand-title">PrefixProof</span>
              <span className="brand-tag">Route rights without a registry master switch</span>
            </span>
          </Link>
          <nav className="nav" aria-label="Primary">
            {navItems.map(([key, href, label]) => (
              <Link key={key} href={href} className={current === key ? 'active' : ''}>
                {label}
              </Link>
            ))}
          </nav>
        </header>

        <section className="hero-card" style={{ marginBottom: 24 }}>
          <span className="eyebrow">{eyebrow}</span>
          <h1>{title}</h1>
          <p>{subtitle}</p>
        </section>

        {children}
      </div>
    </main>
  )
}
