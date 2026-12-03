import { Children, cloneElement, useId } from 'react'

export function Field({ label, hint, children }) {
  const id = useId()
  const control = Children.only(children)
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {cloneElement(control, { id, 'aria-describedby': hint ? `${id}-hint` : undefined })}
      {hint && <span className="field-hint" id={`${id}-hint`}>{hint}</span>}
    </div>
  )
}
