import { Link } from 'react-router-dom'

export function EntrancePage() {
  return (
    <section className="fade-up" style={{ display: 'grid', gap: '1.25rem', maxWidth: '42rem' }}>
      <h1 className="display" style={{ fontSize: 'clamp(2rem, 5vw, 3rem)', margin: 0 }}>
        Time-travel introduction
      </h1>
      <p style={{ color: 'var(--muted)' }}>
        In this fiction, visitors briefly glimpsed 2046 after an AI-related mishap in 2026. They
        returned with memories of innovations that helped humanity navigate hard years — and built
        this museum so those memories could be shared, questioned, and collaboratively expanded.
      </p>
      <p>
        Historical exhibits cite real milestones. Speculative exhibits are labeled as imagined
        futures and are never presented as established facts.
      </p>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
        <Link className="btn btn-primary" to="/museum">
          Browse the catalogue
        </Link>
        <Link className="btn btn-secondary" to="/timeline">
          Walk the timeline
        </Link>
      </div>
    </section>
  )
}
