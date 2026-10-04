import type { FC, FormEvent } from 'react'
import { useState, type ReactNode } from 'react'
import { Input, Button, Toast } from '@/components/ui'
import { FormModal } from '@/components/ui'
import { Form, Input as AntInput } from 'antd'
import { authService } from '../../api/authService'
import type { User } from '../../types'

export interface LoginPageProps {
  onLoginSuccess?: (user: User) => void
}

/* --- Icons --- */
function GraduationCapIcon({ className = 'h-6 w-6' }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m2.5 9.2 9.5-5 9.5 5-9.5 5-9.5-5Z" />
      <path d="M6 11.2v4.4c2.8 2.4 9.2 2.4 12 0v-4.4" />
      <path d="M21.5 9.3v5.2" />
    </svg>
  )
}

function FilePenIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true" className="w-5 h-5">
      <path d="M13.5 3.5H6.8A2.3 2.3 0 0 0 4.5 5.8v12.4a2.3 2.3 0 0 0 2.3 2.3h10.4a2.3 2.3 0 0 0 2.3-2.3v-6.7" />
      <path d="m13 15 1.1-3.8 5.7-5.7a1.7 1.7 0 0 0-2.4-2.4l-5.7 5.7L10.6 13 13 15Z" />
      <path d="M8 17h5" />
    </svg>
  )
}

function UploadFileIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true" className="w-5 h-5">
      <path d="M14 3.5H6.8A2.3 2.3 0 0 0 4.5 5.8v12.4a2.3 2.3 0 0 0 2.3 2.3h10.4a2.3 2.3 0 0 0 2.3-2.3V9Z" />
      <path d="M14 3.5V9h5.5M12 17v-6m-2.5 2.5L12 11l2.5 2.5" />
    </svg>
  )
}

function ShieldCheckIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true" className="w-5 h-5">
      <path d="M12 21s7-3.5 7-9.6V5.8L12 3 5 5.8v5.6C5 17.5 12 21 12 21Z" />
      <path d="m8.5 11.8 2.2 2.2 4.8-5" />
    </svg>
  )
}

function RocketIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="w-5 h-5">
      <path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z" />
      <path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z" />
      <path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0" />
      <path d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5" />
    </svg>
  )
}

function UserIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true" className="w-4 h-4">
      <circle cx="12" cy="8" r="3.5" />
      <path d="M5 20c.7-4 3-6 7-6s6.3 2 7 6" />
    </svg>
  )
}

function LockIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true" className="w-4 h-4">
      <rect x="4.5" y="10" width="15" height="10.5" rx="2.2" />
      <path d="M8 10V7.5a4 4 0 0 1 8 0V10" />
    </svg>
  )
}

function EyeIcon({ hidden }: { hidden: boolean }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true" className="w-4 h-4">
      <path d="M2.5 12s3.4-5.5 9.5-5.5 9.5 5.5-3.4 5.5-9.5 5.5S2.5 12 2.5 12Z" />
      <circle cx="12" cy="12" r="2.5" />
      {hidden && <path d="m4 4 16 16" />}
    </svg>
  )
}

function ArrowRightIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4" aria-hidden="true">
      <path d="M5 12h14m-5-5 5 5-5 5" />
    </svg>
  )
}

const steps: Array<{ label: string; icon: ReactNode }> = [
  { label: 'Đăng ký đề tài', icon: <FilePenIcon /> },
  { label: 'Nộp đề cương', icon: <UploadFileIcon /> },
  { label: 'Khoa xét duyệt', icon: <ShieldCheckIcon /> },
  { label: 'Triển khai đề tài', icon: <RocketIcon /> },
  { label: 'Bảo vệ tốt nghiệp', icon: <GraduationCapIcon className="h-5 w-5" /> },
]

/* --- Left Side: Journey Panel --- */
function JourneyPanel() {
  return (
    <section
      className="relative min-h-[600px] lg:min-h-[700px] overflow-hidden text-white select-none bg-[radial-gradient(circle_at_76%_20%,rgba(255,255,255,0.1),transparent_25%),linear-gradient(155deg,#1e3a8a_0%,#214ba8_43%,#3b82f6_100%)]"
      aria-label="Hành trình đồ án tốt nghiệp"
    >
      {/* Background Dot Grid */}
      <div
        className="absolute inset-0 opacity-30 pointer-events-none"
        style={{
          backgroundImage: 'radial-gradient(rgba(255, 255, 255, 0.5) 0.8px, transparent 0.8px)',
          backgroundSize: '22px 22px',
          maskImage: 'linear-gradient(to bottom, black, transparent 94%)',
          WebkitMaskImage: 'linear-gradient(to bottom, black, transparent 94%)',
        }}
      />

      {/* Decorative Glow Orbs */}
      <div className="absolute -top-[210px] -left-[110px] w-[360px] h-[360px] rounded-full border border-white/[0.07] shadow-[0_0_0_65px_rgba(255,255,255,0.025),0_0_0_130px_rgba(255,255,255,0.02)] pointer-events-none" />
      <div className="absolute -right-[260px] -bottom-[110px] w-[480px] h-[480px] rounded-full border border-white/[0.07] pointer-events-none" />

      {/* Journey Heading */}
      <div className="absolute z-10 top-[clamp(34px,5vh,64px)] left-[clamp(32px,4vw,70px)] max-w-[360px]">
        <span className="block mb-3 text-[10px] font-extrabold tracking-[0.18em] opacity-75 uppercase text-white">
          HỆ THỐNG TRỰC TUYẾN
        </span>
        <h2 className="m-0 text-[clamp(32px,3vw,46px)] font-bold leading-[1.08] tracking-[-0.04em] text-white">
          Quản lý
          <br />
          Đồ án tốt nghiệp.
        </h2>
        <p className="max-w-[320px] mt-3.5 mb-0 text-white/75 text-xs sm:text-sm leading-relaxed font-normal">
          Quy trình đăng ký, theo dõi tiến độ và xét duyệt đồ án trực tuyến.
        </p>
      </div>

      {/* Progress Card */}
      <div className="absolute z-10 top-[clamp(38px,5.5vh,70px)] right-[clamp(28px,3.5vw,58px)] w-[clamp(215px,17vw,255px)] p-4 rounded-[14px] border border-white/25 bg-white/15 shadow-[0_18px_40px_rgba(16,42,111,0.2)] backdrop-blur-md">
        <div className="flex items-start justify-between">
          <div>
            <span className="block mb-1 text-[8px] font-bold tracking-[0.14em] text-white/65 uppercase">
              TIẾN ĐỘ HỌC KỲ
            </span>
            <strong className="text-xs font-semibold text-white">
              Đúng kế hoạch
            </strong>
          </div>
          <div className="text-[23px] font-bold leading-none text-white">
            72<small className="text-[10px] opacity-70">%</small>
          </div>
        </div>

        {/* Mini Bar Chart */}
        <div className="flex h-[45px] items-end gap-2 mt-3.5 border-b border-white/15 pb-0">
          <span className="flex-1 min-h-[8px] h-[35%] rounded-t-[3px] bg-white/40" />
          <span className="flex-1 min-h-[8px] h-[50%] rounded-t-[3px] bg-white/40" />
          <span className="flex-1 min-h-[8px] h-[45%] rounded-t-[3px] bg-white/40" />
          <span className="flex-1 min-h-[8px] h-[85%] rounded-t-[3px] bg-white/90" />
          <span className="flex-1 min-h-[8px] h-[70%] rounded-t-[3px] bg-white/90" />
        </div>
        <div className="flex justify-between pt-1.5 text-[7px] text-white/50 font-medium">
          <span>T1</span>
          <span>T2</span>
          <span>T3</span>
          <span>T4</span>
          <span>T5</span>
        </div>
      </div>

      {/* Journey Map: Ascending 5 Steps */}
      <div className="absolute z-10 inset-[31%_5%_12%_4%]">
        {/* SVG Connecting Curved Dashed Line */}
        <svg className="absolute inset-0 w-full h-full overflow-visible pointer-events-none hidden sm:block" viewBox="0 0 760 390" preserveAspectRatio="none">
          <path
            d="M 8 368 C 90 365, 140 295, 200 285 C 275 275, 305 220, 360 210 C 435 200, 475 145, 530 135 C 605 125, 665 48, 752 38"
            fill="none"
            stroke="rgba(255,255,255,0.35)"
            strokeWidth="1.5"
            strokeDasharray="5 6"
          />
        </svg>

        {/* Nodes along the curve (Desktop) */}
        <div className="hidden sm:block absolute z-20 w-3 h-3 rounded-full bg-white border-[3px] border-white/65 shadow-[0_0_0_6px_rgba(255,255,255,0.1),0_0_16px_rgba(255,255,255,0.6)] left-[5%] bottom-[6%]" />
        <div className="hidden sm:block absolute z-20 w-3 h-3 rounded-full bg-white border-[3px] border-white/65 shadow-[0_0_0_6px_rgba(255,255,255,0.1),0_0_16px_rgba(255,255,255,0.6)] left-[26%] bottom-[25%]" />
        <div className="hidden sm:block absolute z-20 w-3 h-3 rounded-full bg-white border-[3px] border-white/65 shadow-[0_0_0_6px_rgba(255,255,255,0.1),0_0_16px_rgba(255,255,255,0.6)] left-[47%] bottom-[45%]" />
        <div className="hidden sm:block absolute z-20 w-3 h-3 rounded-full bg-white border-[3px] border-white/65 shadow-[0_0_0_6px_rgba(255,255,255,0.1),0_0_16px_rgba(255,255,255,0.6)] left-[68%] bottom-[65%]" />
        <div className="hidden sm:block absolute z-20 w-3 h-3 rounded-full bg-white border-[3px] border-white/65 shadow-[0_0_0_6px_rgba(255,255,255,0.1),0_0_16px_rgba(255,255,255,0.6)] right-[2%] top-[8%]" />

        {/* 5 Step Cards (Desktop ascending) */}
        <div className="hidden sm:block">
          {/* Step 01 */}
          <div className="absolute left-[0%] bottom-[10%] grid w-[clamp(130px,12vw,160px)] min-h-[72px] grid-cols-[36px_1fr] items-center gap-2.5 p-3 rounded-xl border border-white/[0.28] bg-white/[0.16] shadow-[0_15px_35px_rgba(20,48,120,0.17)] backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 hover:bg-white/20">
            <span className="absolute top-1.5 right-2 text-white/35 text-[8px] font-bold font-mono">01</span>
            <span className="relative z-10 grid w-9 h-9 place-items-center rounded-[9px] border border-white/[0.22] bg-white/10 text-white">
              {steps[0].icon}
            </span>
            <strong className="relative z-10 text-[9.5px] font-bold leading-snug tracking-wider uppercase text-white">
              {steps[0].label}
            </strong>
          </div>

          {/* Step 02 */}
          <div className="absolute left-[19%] bottom-[29%] grid w-[clamp(130px,12vw,160px)] min-h-[72px] grid-cols-[36px_1fr] items-center gap-2.5 p-3 rounded-xl border border-white/[0.28] bg-white/[0.16] shadow-[0_15px_35px_rgba(20,48,120,0.17)] backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 hover:bg-white/20">
            <span className="absolute top-1.5 right-2 text-white/35 text-[8px] font-bold font-mono">02</span>
            <span className="relative z-10 grid w-9 h-9 place-items-center rounded-[9px] border border-white/[0.22] bg-white/10 text-white">
              {steps[1].icon}
            </span>
            <strong className="relative z-10 text-[9.5px] font-bold leading-snug tracking-wider uppercase text-white">
              {steps[1].label}
            </strong>
          </div>

          {/* Step 03 */}
          <div className="absolute left-[39%] bottom-[48%] grid w-[clamp(130px,12vw,160px)] min-h-[72px] grid-cols-[36px_1fr] items-center gap-2.5 p-3 rounded-xl border border-white/[0.28] bg-white/[0.16] shadow-[0_15px_35px_rgba(20,48,120,0.17)] backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 hover:bg-white/20">
            <span className="absolute top-1.5 right-2 text-white/35 text-[8px] font-bold font-mono">03</span>
            <span className="relative z-10 grid w-9 h-9 place-items-center rounded-[9px] border border-white/[0.22] bg-white/10 text-white">
              {steps[2].icon}
            </span>
            <strong className="relative z-10 text-[9.5px] font-bold leading-snug tracking-wider uppercase text-white">
              {steps[2].label}
            </strong>
          </div>

          {/* Step 04 */}
          <div className="absolute left-[59%] bottom-[67%] grid w-[clamp(130px,12vw,160px)] min-h-[72px] grid-cols-[36px_1fr] items-center gap-2.5 p-3 rounded-xl border border-white/[0.28] bg-white/[0.16] shadow-[0_15px_35px_rgba(20,48,120,0.17)] backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 hover:bg-white/20">
            <span className="absolute top-1.5 right-2 text-white/35 text-[8px] font-bold font-mono">04</span>
            <span className="relative z-10 grid w-9 h-9 place-items-center rounded-[9px] border border-white/[0.22] bg-white/10 text-white">
              {steps[3].icon}
            </span>
            <strong className="relative z-10 text-[9.5px] font-bold leading-snug tracking-wider uppercase text-white">
              {steps[3].label}
            </strong>
          </div>

          {/* Step 05 */}
          <div className="absolute right-0 top-0 grid w-[clamp(130px,12vw,160px)] min-h-[72px] grid-cols-[36px_1fr] items-center gap-2.5 p-3 rounded-xl border border-white/[0.28] bg-white/[0.16] shadow-[0_15px_35px_rgba(20,48,120,0.17)] backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 hover:bg-white/20">
            <span className="absolute top-1.5 right-2 text-white/35 text-[8px] font-bold font-mono">05</span>
            <span className="relative z-10 grid w-9 h-9 place-items-center rounded-[9px] border border-white/[0.22] bg-white/10 text-white">
              {steps[4].icon}
            </span>
            <strong className="relative z-10 text-[9.5px] font-bold leading-snug tracking-wider uppercase text-white">
              {steps[4].label}
            </strong>
          </div>
        </div>

        {/* Mobile Stacked Step Cards */}
        <div className="sm:hidden flex flex-col gap-2">
          {steps.map((step, index) => (
            <div
              key={index}
              className="flex items-center gap-3 p-2.5 rounded-xl border border-white/[0.2] bg-white/[0.12] backdrop-blur-md"
            >
              <span className="text-[10px] font-mono font-bold text-white/50">
                0{index + 1}
              </span>
              <span className="grid w-8 h-8 place-items-center rounded-lg bg-white/10 border border-white/20 text-white shrink-0">
                {step.icon}
              </span>
              <strong className="text-xs font-bold text-white uppercase tracking-wider">
                {step.label}
              </strong>
            </div>
          ))}
        </div>
      </div>

      {/* Skyline Architectural Buildings at Bottom */}
      <div className="absolute z-0 inset-x-0 bottom-0 flex h-[58px] items-end gap-1 opacity-45 pointer-events-none">
        <span className="relative flex flex-1 flex-wrap content-start justify-center gap-x-4 gap-y-2 pt-2.5 bg-[#17367e] h-[27px]">
          <i className="w-1.5 h-1.5 rounded-[1px] bg-white/50 not-italic" />
          <i className="w-1.5 h-1.5 rounded-[1px] bg-white/50 not-italic" />
        </span>
        <span className="relative flex flex-1 flex-wrap content-start justify-center gap-x-4 gap-y-2 pt-2.5 bg-[#17367e] h-[45px]">
          <i className="w-1.5 h-1.5 rounded-[1px] bg-white/50 not-italic" />
          <i className="w-1.5 h-1.5 rounded-[1px] bg-white/50 not-italic" />
          <i className="w-1.5 h-1.5 rounded-[1px] bg-white/50 not-italic" />
        </span>
        <span className="relative flex flex-1 flex-wrap content-start justify-center gap-x-4 gap-y-2 pt-2.5 bg-[#17367e] h-[58px]">
          <i className="w-1.5 h-1.5 rounded-[1px] bg-white/50 not-italic" />
          <i className="w-1.5 h-1.5 rounded-[1px] bg-white/50 not-italic" />
          <i className="w-1.5 h-1.5 rounded-[1px] bg-white/50 not-italic" />
          <i className="w-1.5 h-1.5 rounded-[1px] bg-white/50 not-italic" />
        </span>
        <span className="relative flex flex-1 flex-wrap content-start justify-center gap-x-4 gap-y-2 pt-2.5 bg-[#17367e] h-[36px]">
          <i className="w-1.5 h-1.5 rounded-[1px] bg-white/50 not-italic" />
          <i className="w-1.5 h-1.5 rounded-[1px] bg-white/50 not-italic" />
        </span>
        <span className="relative flex flex-1 flex-wrap content-start justify-center gap-x-4 gap-y-2 pt-2.5 bg-[#17367e] h-[52px]">
          <i className="w-1.5 h-1.5 rounded-[1px] bg-white/50 not-italic" />
          <i className="w-1.5 h-1.5 rounded-[1px] bg-white/50 not-italic" />
          <i className="w-1.5 h-1.5 rounded-[1px] bg-white/50 not-italic" />
        </span>
        <span className="relative flex flex-1 flex-wrap content-start justify-center gap-x-4 gap-y-2 pt-2.5 bg-[#17367e] h-[31px]">
          <i className="w-1.5 h-1.5 rounded-[1px] bg-white/50 not-italic" />
          <i className="w-1.5 h-1.5 rounded-[1px] bg-white/50 not-italic" />
        </span>
      </div>
    </section>
  )
}

/* --- Main LoginPage Component --- */
export const LoginPage: FC<LoginPageProps> = ({ onLoginSuccess }) => {
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [remember, setRemember] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  const [toastMessage, setToastMessage] = useState<string | null>(null)
  const [toastType, setToastType] = useState<'success' | 'error' | 'info'>('info')
  const [isToastVisible, setIsToastVisible] = useState(false)
  const [registerOpen, setRegisterOpen] = useState(false)
  const [registering, setRegistering] = useState(false)
  const [registerForm] = Form.useForm<{ username: string; fullName: string; email: string; password: string; confirmPassword: string }>()

  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'info') => {
    setToastMessage(message)
    setToastType(type)
    setIsToastVisible(true)

    setTimeout(() => {
      setIsToastVisible(false)
    }, 3500)
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setErrorMessage(null)
    setSuccessMessage(null)

    if (!identifier.trim()) {
      setErrorMessage('Vui lòng nhập tên đăng nhập.')
      return
    }

    if (!password) {
      setErrorMessage('Vui lòng nhập mật khẩu.')
      return
    }

    try {
      setIsLoading(true)
      showToast('Đang kết nối hệ thống xác thực...', 'info')

      const res = await authService.login({
        username: identifier.trim(),
        identifier: identifier.trim(),
        password,
        remember,
      })

      const user = res.data?.user
      const successText = `Đăng nhập thành công! Xin chào ${user?.fullName || identifier}`
      setSuccessMessage(successText)
      showToast(successText, 'success')

      setTimeout(() => {
        if (user && onLoginSuccess) {
          onLoginSuccess(user)
        } else {
          window.location.reload()
        }
      }, 700)
    } catch (err: unknown) {
      const error = err as { message?: string }
      const errText =
        error.message ||
        'Đăng nhập không thành công. Vui lòng kiểm tra lại mã đăng nhập và mật khẩu!'
      setErrorMessage(errText)
      showToast(errText, 'error')
    } finally {
      setIsLoading(false)
    }
  }

  const registerStudent = async (values: { username: string; fullName: string; email: string; password: string }) => {
    setRegistering(true)
    try {
      await authService.registerStudent(values)
      setIdentifier(values.username)
      setRegisterOpen(false)
      registerForm.resetFields()
      showToast('Đã tạo tài khoản sinh viên. Hãy đăng nhập để tiếp tục.', 'success')
    } catch (error) { showToast((error as { message?: string }).message || 'Không đăng ký được tài khoản.', 'error') }
    finally { setRegistering(false) }
  }

  return (
    <div className="grid min-h-screen grid-cols-1 lg:grid-cols-[minmax(0,1.34fr)_minmax(460px,1fr)] overflow-hidden bg-slate-50 text-slate-800 antialiased selection:bg-blue-600 selection:text-white">
      {/* Left Column: Visual Journey Panel */}
      <JourneyPanel />

      {/* Right Column: Login Form Content */}
      <main className="relative flex min-h-[600px] lg:min-h-[700px] flex-col items-center justify-center p-8 sm:px-[clamp(32px,4vw,68px)] sm:py-8 bg-slate-50 overflow-y-auto">
        <div className="w-full max-w-[420px] flex flex-col justify-between h-full">
          <div>
            {/* Brand Logo Header */}
            <a
              className="inline-flex items-center gap-3 text-[#1e3a8a] text-[15px] font-bold leading-tight no-underline"
              href="#"
              aria-label="Cổng Đồ Án Tốt Nghiệp"
            >
              <span className="grid w-11 h-11 place-items-center rounded-full bg-blue-50 text-[#1e3a8a] shadow-[inset_0_0_0_1px_#dbeafe]">
                <GraduationCapIcon className="h-7 w-7" />
              </span>
              <span>
                Cổng Đồ Án
                <br />
                Tốt Nghiệp
              </span>
            </a>

            {/* Page Heading */}
            <div className="mt-[clamp(28px,4.5vh,48px)]">
              <span className="block mb-2 text-[10px] font-bold tracking-[0.18em] text-blue-500 uppercase">
                CHÀO MỪNG TRỞ LẠI
              </span>
              <h1 className="m-0 text-[#1e3a8a] text-[clamp(28px,2.4vw,36px)] font-bold leading-tight tracking-tight">
                Đăng nhập hệ thống
              </h1>
              <p className="mt-2 text-slate-500 text-[13.5px] leading-relaxed">
                Quản lý quy trình đăng ký &amp; xét duyệt đồ án
              </p>
            </div>

            {/* In-form Status Alerts */}
            {errorMessage && (
              <div className="p-3 mt-4 rounded-lg bg-red-50 text-red-700 border border-red-200 text-xs font-medium">
                {errorMessage}
              </div>
            )}

            {successMessage && (
              <div className="p-3 mt-4 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-medium">
                {successMessage}
              </div>
            )}

            {/* Login Form using Common Components */}
            <form className="mt-6 flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
              {/* Common Input: Username / Identifier */}
              <Input
                label="Tên đăng nhập"
                id="username"
                name="username"
                type="text"
                placeholder="Nhập tên đăng nhập"
                startIcon={<UserIcon />}
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                disabled={isLoading}
                autoComplete="username"
                required
              />

              {/* Common Input: Password */}
              <Input
                label="Mật khẩu"
                id="password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                placeholder="Nhập mật khẩu"
                startIcon={<LockIcon />}
                endIcon={<EyeIcon hidden={!showPassword} />}
                onEndIconClick={() => setShowPassword((prev) => !prev)}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={isLoading}
                autoComplete="current-password"
                required
              />

              {/* Remember checkbox & Forgot password */}
              <div className="flex items-center justify-between mt-1">
                <label className="inline-flex items-center gap-2 text-slate-500 text-[11.5px] cursor-pointer select-none">
                  <input
                    type="checkbox"
                    className="w-4 h-4 rounded border-slate-300 accent-[#1e3a8a] cursor-pointer"
                    checked={remember}
                    onChange={(e) => setRemember(e.target.checked)}
                    disabled={isLoading}
                  />
                  <span>Ghi nhớ đăng nhập</span>
                </label>

                <a
                  className="text-blue-600 hover:text-blue-800 hover:underline text-[11.5px] font-semibold transition-colors"
                  href="#forgot-password"
                >
                  Quên mật khẩu?
                </a>
              </div>

              {/* Common Button: Submit */}
              <Button
                type="submit"
                variant="primary"
                size="lg"
                isFullWidth
                isLoading={isLoading}
                rightIcon={<ArrowRightIcon />}
                className="mt-2"
              >
                Đăng nhập
              </Button>
            </form>
            <button type="button" className="mt-4 w-full text-center text-sm font-semibold text-blue-700 hover:underline" onClick={() => setRegisterOpen(true)}>Đăng ký tài khoản sinh viên</button>
          </div>

          {/* Footer Copyright */}
          <footer className="text-center mt-8 text-slate-400 text-[10px]">
            &copy; 2025 Cổng Đồ Án Tốt Nghiệp. Bảo lưu mọi quyền.
          </footer>
        </div>
      </main>

      {/* Global Toast Notification */}
      <Toast
        message={toastMessage}
        type={toastType}
        isVisible={isToastVisible}
        onClose={() => setIsToastVisible(false)}
      />
      <FormModal open={registerOpen} title="Đăng ký tài khoản sinh viên" formId="student-registration-form" saving={registering} saveLabel="Đăng ký" onCancel={() => setRegisterOpen(false)}>
        <Form id="student-registration-form" form={registerForm} layout="vertical" onFinish={registerStudent}>
          <Form.Item name="username" label="Tên đăng nhập" rules={[{ required: true, whitespace: true }]}><AntInput maxLength={50} autoComplete="username" /></Form.Item>
          <Form.Item name="fullName" label="Họ và tên" rules={[{ required: true, whitespace: true }]}><AntInput maxLength={100} /></Form.Item>
          <Form.Item name="email" label="Email" rules={[{ required: true, type: 'email' }]}><AntInput maxLength={120} autoComplete="email" /></Form.Item>
          <Form.Item name="password" label="Mật khẩu" rules={[{ required: true, min: 6, max: 100 }]}><AntInput.Password autoComplete="new-password" /></Form.Item>
          <Form.Item name="confirmPassword" label="Nhập lại mật khẩu" dependencies={['password']} rules={[{ required: true }, ({ getFieldValue }) => ({ validator(_, value) { return !value || getFieldValue('password') === value ? Promise.resolve() : Promise.reject(new Error('Mật khẩu nhập lại chưa khớp.')) } })]}><AntInput.Password autoComplete="new-password" /></Form.Item>
        </Form>
      </FormModal>
    </div>
  )
}
