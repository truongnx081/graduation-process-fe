import { Button } from '@/components/ui'
import type { FC } from 'react'
import { useState } from 'react'
import { GraduationCap, HelpCircle, User } from 'lucide-react'
import clsx from 'clsx'
import styles from './Header.module.scss'

export const Header: FC = () => {
  const [lang, setLang] = useState<'VI' | 'EN'>('VI')

  return (
    <header className={styles.header}>
      <div className={styles.container}>
        {/* Brand Logo */}
        <a href="/" className={styles.brand}>
          <div className={styles['brand-icon']}>
            <GraduationCap size={20} />
          </div>
          <div className={styles['brand-info']}>
            <span className={styles['brand-title']}>EduPortal</span>
            <span className={styles['brand-subtitle']}>Cổng Thông Tin Đào Tạo</span>
          </div>
        </a>

        {/* Navigation */}
        <nav className={styles.nav}>
          <a href="/login" className={clsx(styles['nav-link'], styles['nav-link--active'])}>
            Đăng nhập
          </a>
          <a href="#help" className={styles['nav-link']}>
            Hướng dẫn sử dụng
          </a>
          <a href="#support" className={styles['nav-link']}>
            Hỗ trợ kỹ thuật
          </a>
        </nav>

        {/* Actions */}
        <div className={styles.actions}>
          <div className={styles['lang-toggle']}>
            <Button
              type="text"
              className={clsx(styles['lang-btn'], lang === 'VI' && styles['lang-btn--active'])}
              onClick={() => setLang('VI')}
            >
              VI
            </Button>
            <Button
              type="text"
              className={clsx(styles['lang-btn'], lang === 'EN' && styles['lang-btn--active'])}
              onClick={() => setLang('EN')}
            >
              EN
            </Button>
          </div>

          <a href="#support" className={styles['help-link']}>
            <HelpCircle size={16} />
            <span>Hỗ trợ</span>
          </a>

          <div className={styles['avatar-badge']}>
            <User size={16} />
          </div>
        </div>
      </div>
    </header>
  )
}
