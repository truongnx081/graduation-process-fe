import { AuthImagePanel } from '../../components/auth/AuthImagePanel'
import { LoginForm } from '../../components/auth/LoginForm'
import './login.css'

export function LoginPage() {
  return (
    <main className="login-page">
      <div className="login-layout">
        <AuthImagePanel />
        <LoginForm />
      </div>
    </main>
  )
}
