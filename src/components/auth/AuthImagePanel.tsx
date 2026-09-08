import heroImage from '../../assets/hero.png'

export function AuthImagePanel() {
  return (
    <aside className="auth-image-panel" aria-label="Anh minh hoa dang nhap">
      <img src={heroImage} alt="Graduation process" />
    </aside>
  )
}
