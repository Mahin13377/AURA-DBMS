import { ArrowLeft, LockKeyhole, UserRound } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { loginParentAccount } from '../utils/parentApi'
import { loginParent } from '../utils/storage'

export default function Login() {
  const navigate = useNavigate()
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    try {
      setLoading(true)
      const data = await loginParentAccount(identifier, password)
      loginParent(data.parent)
      navigate(data.hasChild ? '/dashboard' : '/register-child')
    } catch (err) {
      setError(err.message || 'Could not sign in.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-page login-page-fullscreen">
      <div className="auth-card split-card login-fullscreen-card">
        <section className="auth-side-panel">
          <Link to="/parent" className="back-link"><ArrowLeft size={17} /> Back</Link>
          <div className="auth-side-content">
            <div className="brand-mark large light">A</div>
            <h2>Parent Login</h2>
            <p>Sign in with the parent account stored in the AURA database.</p>
          </div>
        </section>

        <section className="auth-form-panel">
          <div className="eyebrow">WELCOME BACK</div>
          <h1>Sign in to your account</h1>
          <p className="muted">Use your parent name or email and password.</p>

          {error && <div className="form-message error">{error}</div>}

          <form onSubmit={submit} className="form-stack">
            <label>Parent Name or Email
              <div className="input-with-icon">
                <UserRound size={17} />
                <input value={identifier} onChange={(e) => setIdentifier(e.target.value)} placeholder="Enter your name or email" required />
              </div>
            </label>
            <label>Password
              <div className="input-with-icon">
                <LockKeyhole size={17} />
                <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Enter your password" required />
              </div>
            </label>
            <button className="btn btn-primary btn-full" type="submit" disabled={loading}>{loading ? 'Signing in...' : 'Login'}</button>
          </form>

          <p className="auth-switch">Don't have an account? <Link to="/register">Create account</Link></p>
        </section>
      </div>
    </div>
  )
}
