import { useEffect, useState } from 'react'
import { ArrowRight, BriefcaseBusiness, LockKeyhole, Mail, ShieldCheck, X } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { loginEmployee } from '../utils/employeeApi'
import { saveEmployeeSession } from '../utils/employeeSession'

export default function EmployeeLoginModal({ open, onClose }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()

  useEffect(() => {
    if (!open) {
      setError('')
      setPassword('')
    }
  }, [open])

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === 'Escape' && open) onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  if (!open) return null

  const submit = async (event) => {
    event.preventDefault()
    setError('')
    setLoading(true)

    try {
      const employee = await loginEmployee(email, password)
      saveEmployeeSession(employee)
      navigate(employee.role === 'HR_ADMIN' ? '/employee/hr' : '/employee/provider')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="employee-modal-layer" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="employee-login-modal" role="dialog" aria-modal="true" aria-labelledby="employee-login-title">
        <button className="employee-modal-close" type="button" onClick={onClose} aria-label="Close employee login">
          <X size={20} />
        </button>

        <div className="employee-login-icon"><BriefcaseBusiness size={28} /></div>
        <div className="employee-modal-eyebrow">SECURE STAFF ACCESS</div>
        <h2 id="employee-login-title">Employee Portal Login</h2>
        <p className="employee-login-subtitle">Authorized personnel access to care and organization tools.</p>

        <form className="employee-login-form" onSubmit={submit}>
          <label>
            <span>Official Email</span>
            <div className="employee-input-wrap">
              <Mail size={19} />
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="employee@example.com"
                autoComplete="username"
                required
              />
            </div>
          </label>

          <label>
            <span>Password</span>
            <div className="employee-input-wrap">
              <LockKeyhole size={19} />
              <input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Enter your password"
                autoComplete="current-password"
                required
              />
            </div>
          </label>

          {error && <div className="employee-login-error">{error}</div>}

          <button className="employee-login-submit" type="submit" disabled={loading}>
            {loading ? 'Signing in…' : 'Enter Employee Portal'}
            {!loading && <ArrowRight size={18} />}
          </button>
        </form>

        <div className="employee-login-trust">
          <ShieldCheck size={17} />
          <span>Role and access are assigned automatically from the AURA database.</span>
        </div>
      </section>
    </div>
  )
}
