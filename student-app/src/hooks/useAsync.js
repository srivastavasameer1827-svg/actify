import { useEffect, useState } from 'react'

export function useAsync(fn, deps = [], { enabled = true } = {}) {
  const [state, setState] = useState({ data: null, loading: enabled, error: null })

  useEffect(() => {
    let active = true

    if (!enabled) {
      setState({ data: null, loading: false, error: null })
      return () => { active = false }
    }

    setState((previous) => ({ ...previous, loading: true, error: null }))
    Promise.resolve()
      .then(() => fn())
      .then((data) => {
        if (active) setState({ data, loading: false, error: null })
      })
      .catch((error) => {
        if (active) setState({ data: null, loading: false, error })
      })

    return () => { active = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, enabled])

  return state
}
