import { useEffect, useState } from 'react'

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Fades through several sentences. All of them share one grid cell, so the height never changes. */
export default function RotatingText({ items, interval = 4500, className = '' }) {
  const [index, setIndex] = useState(0)

  useEffect(() => {
    if (prefersReducedMotion()) return
    const timer = setInterval(() => setIndex(current => (current + 1) % items.length), interval)
    return () => clearInterval(timer)
  }, [items.length, interval])

  return (
    <p className={`rotating-text ${className}`}>
      {items.map((text, position) => (
        <span key={text} className={position === index ? 'is-active' : ''} aria-hidden={position !== index}>{text}</span>
      ))}
    </p>
  )
}
