import { Link } from 'react-router-dom'

export function LandingPage() {
  return (
    <section className="fade-up" style={{ minHeight: '70vh', display: 'grid', alignContent: 'center', gap: '1.5rem' }}>
      <p style={{ color: 'var(--accent)', letterSpacing: '0.08em', textTransform: 'uppercase', fontSize: '0.8rem', margin: 0 }}>
        Nuit de l&apos;Info 2026 · AXOPEN P2P challenge
      </p>
      <h1 className="display" style={{ fontSize: 'clamp(2.8rem, 8vw, 5.5rem)', margin: 0, maxWidth: '12ch' }}>
        HUMANITY 2046
      </h1>
      <p style={{ maxWidth: '38rem', fontSize: '1.15rem', color: 'var(--muted)', margin: 0 }}>
        Step into a time-machine museum of achievements from 2006 to 2046 — explore together through
        peer-to-peer sessions, without a collaboration server in the middle.
      </p>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
        <Link className="btn btn-primary" to="/entrance">
          Enter the museum
        </Link>
        <Link className="btn btn-secondary" to="/session">
          Create a collaborative visit
        </Link>
      </div>
      <div
        aria-hidden="true"
        style={{
          marginTop: '2rem',
          height: 'min(42vh, 360px)',
          borderRadius: '0.4rem',
          background:
            'linear-gradient(120deg, rgba(42,157,143,0.35), transparent 40%), linear-gradient(210deg, rgba(196,165,116,0.3), transparent 45%), url(/catalogue/earth.svg) center/cover',
          border: '1px solid color-mix(in oklab, var(--ink) 12%, transparent)',
        }}
      />
    </section>
  )
}
