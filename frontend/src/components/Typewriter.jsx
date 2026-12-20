import { useEffect, useState } from 'react'

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Types two lines one letter at a time. The full text is kept in the layout so nothing jumps. */
export default function Typewriter({ first, second }) {
  const total = first.length + second.length
  const [count, setCount] = useState(() => (prefersReducedMotion() ? total : 0))

  useEffect(() => {
    if (count >= total) return
    const timer = setTimeout(() => setCount(count + 1), count === 0 ? 450 : 70)
    return () => clearTimeout(timer)
  }, [count, total])

  const done = count >= total
  const typedFirst = first.slice(0, count)
  const typedSecond = second.slice(0, Math.max(0, count - first.length))
  const caretOnSecond = count > first.length || done

  return (
    <span className="typewriter">
      <span className="type-ghost" aria-hidden="true">
        <span className="type-line">{first}</span>
        <span className="type-line accent">{second}</span>
      </span>
      <span className="type-live" aria-hidden="true">
        <span className="type-line">{typedFirst}{!caretOnSecond && <i className="type-caret" />}</span>
        <span className="type-line accent">{typedSecond}{caretOnSecond && <i className={`type-caret${done ? ' type-caret--idle' : ''}`} />}</span>
      </span>
    </span>
  )
}
