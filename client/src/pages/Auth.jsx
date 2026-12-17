import { useState } from 'react'
import { Navigate, Link } from 'react-router-dom'
import { ArrowRight, GitFork } from 'lucide-react'
import { api } from '../api'
import { useWorkspace } from '../context/Workspace'
import { Brand } from '../components/UI'
export function Auth({ register = false }) {
  const { user, setUser } = useWorkspace()
  const [error, setError] = useState(''),
    [busy, setBusy] = useState(false)
  if (user) return <Navigate to="/" replace />
  async function submit(e) {
    e.preventDefault()
    const data = Object.fromEntries(new FormData(e.currentTarget))
    if (register && !data.name.trim()) return setError('Enter your name.')
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email.trim()))
      return setError('Enter a valid email address.')
    if (data.password.length < 8 || new TextEncoder().encode(data.password).length > 72)
      return setError('Use at least 8 characters and at most 72 bytes.')
    setBusy(true)
    setError('')
    try {
      setUser(await api(register ? '/auth/register' : '/auth/login', 'post', data))
    } catch (e) {
      setError(e.message)
      setBusy(false)
    }
  }
  return (
    <div className="auth">
      <section className="panel">
        <Brand />
        <h1>{register ? 'Create your account' : 'Welcome back'}</h1>
        <p>
          {register ? 'Start mapping your software dependencies.' : 'Sign in to your workspace.'}
        </p>
        <form className="stack" onSubmit={submit} noValidate>
          {register && (
            <label>
              Full name
              <input autoComplete="name" name="name" required maxLength="80" />
            </label>
          )}
          <label>
            Email address
            <input name="email" type="email" autoComplete="email" required />
          </label>
          <label>
            Password
            <input
              name="password"
              type="password"
              autoComplete={register ? 'new-password' : 'current-password'}
              placeholder={register ? 'At least 8 characters' : ''}
              required
            />
          </label>
          {error && <p role="alert">{error}</p>}
          <button className="primary" disabled={busy}>
            {busy ? 'Please wait…' : register ? 'Create account' : 'Sign in'}
            <ArrowRight />
          </button>
          <p>
            {register ? 'Already have an account?' : 'New to CodeImpact?'}{' '}
            <Link
              className="accent"
              to={register ? '/login' : '/register'}
              onClick={() => setError('')}
            >
              {register ? 'Sign in' : 'Create account'}
            </Link>
          </p>
        </form>
      </section>
      <span className="flex items-center gap-2">
        <GitFork size={16} />
        Understand dependencies. Predict change impacts.
      </span>
    </div>
  )
}
