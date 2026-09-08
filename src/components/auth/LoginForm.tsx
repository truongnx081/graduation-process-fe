import { ArrowRight, Eye, LockKeyhole, Mail } from 'lucide-react'

export function LoginForm() {
  return (
    <section className="login-card" aria-labelledby="login-title">
      <div className="login-heading">
        <h1 id="login-title">Dang nhap</h1>
        <p>Nhap thong tin tai khoan de tiep tuc.</p>
      </div>

      <form className="login-form">
        <label className="field-group">
          <span>Email hoac ma so</span>
          <div className="input-shell">
            <Mail size={18} aria-hidden="true" />
            <input
              type="text"
              name="identifier"
              placeholder="vd: sinhvien@university.edu.vn"
              autoComplete="username"
            />
          </div>
        </label>

        <label className="field-group">
          <span>Mat khau</span>
          <div className="input-shell">
            <LockKeyhole size={18} aria-hidden="true" />
            <input
              type="password"
              name="password"
              placeholder="Nhap mat khau"
              autoComplete="current-password"
            />
            <button className="icon-button" type="button" aria-label="Hien mat khau">
              <Eye size={18} aria-hidden="true" />
            </button>
          </div>
        </label>

        <div className="form-options">
          <label className="remember-choice">
            <input type="checkbox" name="remember" />
            <span>Ghi nho dang nhap</span>
          </label>
          <a href="/forgot-password">Quen mat khau?</a>
        </div>

        <button className="primary-button" type="submit">
          <span>Dang nhap</span>
          <ArrowRight size={18} aria-hidden="true" />
        </button>
      </form>
    </section>
  )
}
