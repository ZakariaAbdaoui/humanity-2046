import { useEffect, useState } from 'react'

export function AccessibilityPage() {
  const [fontScale, setFontScale] = useState(() => Number(localStorage.getItem('h2046.fontScale') || 1))
  const [reduceMotion, setReduceMotion] = useState(
    () => localStorage.getItem('h2046.reduceMotion') === '1',
  )

  useEffect(() => {
    document.documentElement.style.fontSize = `${fontScale * 100}%`
    localStorage.setItem('h2046.fontScale', String(fontScale))
  }, [fontScale])

  useEffect(() => {
    document.documentElement.dataset.reducedMotion = reduceMotion ? '1' : '0'
    localStorage.setItem('h2046.reduceMotion', reduceMotion ? '1' : '0')
  }, [reduceMotion])

  return (
    <section className="fade-up" style={{ display: 'grid', gap: '1rem', maxWidth: '40rem' }}>
      <h1 className="display" style={{ margin: 0 }}>
        Accessibility settings
      </h1>
      <p style={{ color: 'var(--muted)' }}>
        The museum targets WCAG 2.2 AA principles: keyboard access, semantic structure, contrast,
        reduced motion, and clear labels. Games expose face-down cards without revealing answers.
      </p>
      <label className="panel">
        Text size ({Math.round(fontScale * 100)}%)
        <input
          type="range"
          min={0.9}
          max={1.4}
          step={0.05}
          value={fontScale}
          onChange={(e) => setFontScale(Number(e.target.value))}
          style={{ width: '100%' }}
        />
      </label>
      <label className="panel" style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
        <input
          type="checkbox"
          checked={reduceMotion}
          onChange={(e) => setReduceMotion(e.target.checked)}
        />
        Prefer reduced motion
      </label>
      <ul>
        <li>Skip link on every page</li>
        <li>Keyboard-operable catalogue, timeline, and memory cards</li>
        <li>Live region for session connection status</li>
        <li>Non-color badges for historical vs speculative exhibits</li>
      </ul>
    </section>
  )
}
