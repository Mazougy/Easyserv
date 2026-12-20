import { useCallback, useState } from 'react'
import { collectErrors } from '../utils/validation'

/** Validates a form against `rules` ({ fieldName: (value, allValues) => message }). */
export function useFormValidation(rules) {
  const [errors, setErrors] = useState({})

  // Returns the form values when everything is valid, otherwise shows the errors and focuses the first bad field.
  const validate = useCallback(form => {
    const values = Object.fromEntries(new FormData(form))
    const found = collectErrors(values, rules)
    setErrors(found)
    const first = Object.keys(found)[0]
    if (first) {
      form.elements[first]?.focus()
      return null
    }
    return values
  }, [rules])

  // Used as onBlur on the form: checks a single field as soon as the user leaves it.
  const checkField = useCallback(event => {
    const { name } = event.target
    if (!name || !rules[name]) return
    const values = Object.fromEntries(new FormData(event.currentTarget))
    const message = rules[name](values[name], values)
    setErrors(current => ({ ...current, [name]: message || undefined }))
  }, [rules])

  return { errors, validate, checkField }
}
