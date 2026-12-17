import { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react'
import { api } from '../api'
const Workspace = createContext(null)
export function useWorkspace() {
  return useContext(Workspace)
}
export function Provider({ children }) {
  const [user, setUser] = useState(undefined),
    [message, setMessage] = useState(''),
    [error, setError] = useState('')
  const timer = useRef()
  const toast = useCallback((text) => {
    clearTimeout(timer.current)
    setMessage(text)
    timer.current = setTimeout(() => setMessage(''), 3700)
  }, [])
  const init = useCallback(() => {
    setError('')
    api('/auth/me')
      .then(setUser)
      .catch((e) => (e.status === 401 ? setUser(null) : setError(e.message)))
  }, [])
  useEffect(() => {
    init()
    const expired = () => {
      setUser(null)
      toast('Session expired. Please sign in again.')
    }
    window.addEventListener('expired', expired)
    return () => {
      window.removeEventListener('expired', expired)
      clearTimeout(timer.current)
    }
  }, [init, toast])
  return (
    <Workspace.Provider value={{ user, setUser, toast }}>
      {error ? (
        <div className="empty">
          <p role="alert">{error}</p>
          <button onClick={init}>Retry</button>
        </div>
      ) : user === undefined ? (
        <div className="empty">Opening workspace…</div>
      ) : (
        children
      )}
      {message && (
        <div role="status" className="toast">
          {message}
        </div>
      )}
    </Workspace.Provider>
  )
}
export function useData(path) {
  const [state, set] = useState({}),
    [revision, revise] = useState(0)
  const reload = useCallback(() => revise((x) => x + 1), [])
  useEffect(() => {
    let current = true
    api(path)
      .then((data) => {
        if (current) set({ path, data })
      })
      .catch((e) => {
        if (current) set({ path, error: e.message })
      })
    return () => {
      current = false
    }
  }, [path, revision])
  return { ...(state.path === path ? state : {}), reload }
}
