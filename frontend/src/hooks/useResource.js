import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { api } from '../services/api'

const loading = { data: null, error: null, loading: true }
const idle = { data: null, error: null, loading: false }

export function useResource(path, secured = false) {
  const { request } = useAuth()
  const fetcher = secured ? request : api
  const [result, setResult] = useState({ path: null, ...idle })
  const [revision, setRevision] = useState(0)
  const reload = useCallback(() => setRevision(previous => previous + 1), [])

  useEffect(() => {
    if (!path) return
    const controller = new AbortController()
    setResult(previous => ({
      ...(previous.path === path && previous.data ? previous : loading),
      path,
      error: null,
      loading: true,
    }))
    fetcher(path, { signal: controller.signal })
      .then(data => {
        if (!controller.signal.aborted) setResult({ path, data, loading: false, error: null })
      })
      .catch(error => {
        if (!controller.signal.aborted) setResult({ path, data: null, loading: false, error })
      })
    return () => controller.abort()
  }, [fetcher, path, revision])

  const state = path ? (result.path === path ? result : loading) : idle
  return { ...state, reload }
}
