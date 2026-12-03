import { useEffect, useRef } from 'react'

export default function ConfirmDialog({ title, children, action = 'Confirm', onConfirm, onCancel, danger = true }) {
  const dialog = useRef(null)

  useEffect(() => {
    const element = dialog.current
    element.showModal()
    return () => element.close()
  }, [])

  return (
    <dialog
      ref={dialog}
      className="confirm panel"
      aria-labelledby="confirm-title"
      onCancel={event => { event.preventDefault(); onCancel() }}
    >
      <h2 id="confirm-title">{title}</h2>
      <p className="muted">{children}</p>
      <div className="actions">
        <button type="button" autoFocus className="button button--quiet" onClick={onCancel}>Cancel</button>
        <button type="button" className={`button ${danger ? 'button--danger' : 'button--primary'}`} onClick={onConfirm}>{action}</button>
      </div>
    </dialog>
  )
}
