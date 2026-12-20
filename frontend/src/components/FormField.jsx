import { Children, cloneElement, useId } from 'react'

export function Field({ label, hint, error, children }) {
  const id = useId()
  const control = Children.only(children)
  const described = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ') || undefined
  return (
    <div className={`field${error ? ' field--invalid' : ''}`}>
      <label htmlFor={id}>{label}</label>
      {cloneElement(control, { id, 'aria-describedby': described, 'aria-invalid': error ? 'true' : undefined })}
      {hint && <span className="field-hint" id={`${id}-hint`}>{hint}</span>}
      {error && <span className="field-error" id={`${id}-error`} role="alert">{error}</span>}
    </div>
  )
}
