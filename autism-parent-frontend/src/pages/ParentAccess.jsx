import { ArrowLeft, ArrowRight, LogIn, UserPlus } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'

export default function ParentAccess() {
  const navigate = useNavigate()

  return (
    <div className="auth-page landing-page">
      <div className="landing-shell parent-access-shell">
        <Link to="/" className="back-link dark"><ArrowLeft size={17} /> Back to role selection</Link>

        <section className="landing-hero parent-access-hero">
          <div className="hero-kicker">PARENT PORTAL</div>
          <h1>How would you like to continue?</h1>
          <p>If you already have a parent account, sign in. If this is your first time, create an account and then register your child.</p>
        </section>

        <div className="role-grid parent-choice-grid">
          <button className="role-card primary" onClick={() => navigate('/login')}>
            <div className="role-icon"><LogIn /></div>
            <div>
              <h2>Already have an account</h2>
              <p>Sign in with your name and password to open your parent home page.</p>
            </div>
            <ArrowRight />
          </button>

          <button className="role-card" onClick={() => navigate('/register')}>
            <div className="role-icon"><UserPlus /></div>
            <div>
              <h2>Create a new account</h2>
              <p>Create your parent profile first, then continue to child registration.</p>
            </div>
            <ArrowRight />
          </button>
        </div>
      </div>
    </div>
  )
}
