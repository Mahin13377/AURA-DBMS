import { useState } from 'react'
import { ArrowRight, BriefcaseBusiness, HeartHandshake, ShieldCheck } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import EmployeeLoginModal from '../components/EmployeeLoginModal'

export default function Landing() {
  const navigate = useNavigate()
  const [employeeLoginOpen, setEmployeeLoginOpen] = useState(false)

  return (
    <div className={`auth-page landing-page ${employeeLoginOpen ? 'employee-modal-open' : ''}`}>
      <div className="landing-shell">
        <div className="landing-brand">
          <div className="brand-mark large">A</div>
          <div>
            <strong>Autism Unified Resource Access</strong>
            <span>Connecting families with the right support</span>
          </div>
        </div>

        <section className="landing-hero">
          <div className="hero-kicker">WELCOME</div>
          <h1>Every Step Matters.</h1>
          <p>One place to manage your child’s care, services, and progress.</p>
          <span className="landing-prompt">How would you like to continue?</span>
        </section>

        <div className="role-grid">
          <button className="role-card" onClick={() => navigate('/parent')}>
            <div className="role-icon"><HeartHandshake /></div>
            <div>
              <h2>Parent Portal</h2>
              <p>Create an account, register your child, discover services, and follow their support journey.</p>
            </div>
            <ArrowRight />
          </button>

          <button className="role-card" onClick={() => setEmployeeLoginOpen(true)}>
            <div className="role-icon"><BriefcaseBusiness /></div>
            <div>
              <h2>Employee Portal</h2>
              <p>Secure staff access for organizational tools, services, schedules, and care records.</p>
            </div>
            <ArrowRight />
          </button>
        </div>

        <div className="landing-note"><ShieldCheck size={17} /> Simple. Supportive. Connected.</div>
      </div>

      <EmployeeLoginModal open={employeeLoginOpen} onClose={() => setEmployeeLoginOpen(false)} />
    </div>
  )
}
