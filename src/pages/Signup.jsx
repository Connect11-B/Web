import { Link, useNavigate } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { sendEmailCode, verifyEmailCode, signup } from '../api/auth.js'

import Flowbg from '../asset/flowbg.svg'
import Logo from '../asset/logo.png'
import eye from '../asset/eye.svg'
import close_eye from '../asset/close_eye.svg'

function Signup() {
    const [email,setEmail] = useState('')
    const [emailError,setEmailError] = useState('')
    const [sentEmail, setSentEmail] = useState('')
    const [code,setCode] = useState('')
    const [codeError,setCodeError] = useState('')
    const [password,setPassword] = useState('')
    const [passwordError,setPasswordError] = useState('')
    const [displayName, setDisplayName] = useState('')
    const [displayNameError, setDisplayNameError] = useState('')
    const [showPassword,setShowPassword] = useState(false)
    const [resendUntil, setResendUntil] = useState(0)
    const [resendSeconds, setResendSeconds] = useState(0)
    const [verifiedEmail, setVerifiedEmail] = useState('')
    const [pendingAction, setPendingAction] = useState(null)
    const [signupError, setSignupError] = useState('')
    const navigate = useNavigate()
    const [isSigningUp, setIsSigningUp] = useState(false)
    const [signupToken, setSignupToken] = useState('')
    const [verificationId, setVerificationId] = useState('')

    const schoolEmail = email.trim()
    const isEmailValid = /^[^\s@]+@dgsw\.hs\.kr$/i.test(schoolEmail)
    const showCode = sentEmail !== '' && sentEmail === schoolEmail
    const isEmailVerified = Boolean(signupToken) && verifiedEmail !== '' && verifiedEmail === schoolEmail
    const isSending = pendingAction === 'send'
    const isVerifying = pendingAction === 'verify'
    const isEmailRequestPending = pendingAction !== null
    const cannotSendCode = isEmailRequestPending || resendSeconds > 0 || isEmailVerified
    const cannotVerifyCode = !showCode || !verificationId || isEmailRequestPending || isEmailVerified || !/^[0-9]{6}$/.test(code)
    const isPasswordValid =
        password.length >= 10 &&
        password.length <= 72 &&
        /[A-Za-z]/.test(password) &&
        /[0-9]/.test(password)
    const normalizedDisplayName = displayName.trim().replace(/\s+/g, ' ')
    const isDisplayNameValid = normalizedDisplayName.length >= 1 && normalizedDisplayName.length <= 30

    
    //학교 이메일 확인
    function handleEmailChange(event) {
        const value = event.target.value.replace(/[^a-zA-Z0-9@._+-]/g, '')
        if (value === email || isEmailRequestPending) return

        setEmail(value)
        setVerificationId('')
        setSentEmail('')
        setVerifiedEmail('')
        setSignupToken('')
        setCode('')
        setEmailError('')
        setCodeError('')
        setSignupError('')
    }

    //인증번호 확인
    async function handleCodeVerify() {
        if (cannotVerifyCode) return
        setPendingAction('verify')
        setCodeError('')
        try {
            const { data: responseBody } = await verifyEmailCode({
                verificationId,
                code,
            })
            const result = responseBody?.data
            if (!result?.signupToken) {
                setCodeError('가입에 필요한 인증 토큰을 받지 못했어요.')
                return
            }
            setSignupToken(result.signupToken)
            setVerifiedEmail(schoolEmail)
            setEmailError('')
        } catch {
            setCodeError('인증번호를 확인하지 못했어요. 다시 시도해 주세요.')
        } finally {
            setPendingAction(null)
        }
    }

    //인증 재전송 눌렀을때 작동
    async function handleEmailCheck() {
        if (isEmailRequestPending || Date.now() < resendUntil || isEmailVerified) return

        if (!isEmailValid) {
            setEmailError('학교 이메일(@dgsw.hs.kr)을 입력해 주세요.')
            return
        }

        setPendingAction('send')
        setEmailError('')
        setCodeError('')
        setVerificationId('')
        setSignupToken('')
        setVerifiedEmail('')

        try {
            const { data: responseBody } = await sendEmailCode({
                email: schoolEmail,
                purpose: 'SIGNUP',
            })
            const result = responseBody?.data

            if (!result?.verificationId) {
                setEmailError('인증 요청 정보를 받지 못했어요.')
                return
            }

            const resendDelay = result.resendAfter ?? 60

            setVerificationId(result.verificationId)
            setSentEmail(schoolEmail)
            setCode('')
            setResendUntil(Date.now() + resendDelay * 1000)
            setResendSeconds(resendDelay)
        } catch {
            setEmailError('인증번호를 보내지 못했어요. 다시 시도해 주세요.')
        } finally {
            setPendingAction(null)
        }
    }
    //회원가입 하기
    async function handleSignup(event) {
        event.preventDefault()
        if (isSigningUp) return
        setEmailError('')
        setPasswordError('')
        setDisplayNameError('')
        setSignupError('')

        if (!isEmailValid) {
            setEmailError('학교 이메일(@dgsw.hs.kr)을 입력해 주세요.')
            return
        }
        if (!isEmailVerified) {
            setEmailError('이메일 인증을 완료해 주세요.')
            return
        }
        if (!isPasswordValid) {
            setPasswordError('비밀번호는 10~72자, 영문자와 숫자를 모두 포함해 주세요.')
            return
        }
        if (!isDisplayNameValid) {
            setDisplayNameError('이름은 공백 정리 후 1~30자로 입력해 주세요.')
            return
        }
        setIsSigningUp(true)

        try {
            await signup({
                signupToken,
                email: schoolEmail,
                password,
                displayName: normalizedDisplayName,
            })
            navigate('/login', { replace: true })
        } catch {
            setSignupError('회원가입에 실패했어요. 다시 시도해 주세요.')
        } finally {
            setIsSigningUp(false)
        }
    }

    //재전송 타이머
    useEffect(() => {
        if (resendUntil === 0) return
        const timer = setInterval(() => {
            const remaining = Math.max(0, Math.ceil((resendUntil - Date.now()) / 1000))
            setResendSeconds(remaining)
            if (remaining === 0) clearInterval(timer)
        }, 250)
        return () => clearInterval(timer)
    }, [resendUntil])
  return(
  <main className='relative flex min-h-dvh items-center justify-center overflow-hidden px-4 py-6'>
    <title>회원가입 | 빌리지</title>
    <img src={Flowbg} alt="" className='pointer-events-none absolute inset-0 h-full w-full object-cover object-bottom origin-bottom scale-y-[0.85]'/>
    <div className="relative z-10 w-full max-w-120 rounded-3xl bg-white px-5 shadow-[0_0_12px_rgba(0,0,0,0.18)] sm:px-10">
        <form noValidate onSubmit={handleSignup} className="flex min-h-150 w-full flex-col gap-8 pb-20">
            <div>
                <img src={Logo} alt='빌리지' className='block mx-auto w-56 mt-10'/>
                <p className='text-center'>필요한 학교 물품을, 쉽고 편하게</p>
                <div className="relative z-10">
                    <div className='flex w-full items-end gap-3'>
                        <div className="relative min-w-0 flex-1">
                            <input
                                    id="email"
                                    type="email"
                                    value={email}
                                    onChange={handleEmailChange}
                                    disabled={isEmailRequestPending}
                                    aria-invalid={Boolean(emailError)}
                                    aria-describedby={emailError ? 'signup-email-error' : undefined}
                                    name="email"
                                    autoComplete="email"
                                    required
                                    placeholder=" "
                                    className="
                                    peer block w-full appearance-none
                                    border-0 border-b-2 border-[#24006F]
                                    placeholder-shown:border-[#4a4a4b]
                                    focus:border-[#8965D5]
                                    bg-transparent px-0 py-2.5
                                    text-base text-[#24006F] focus:text-[#8965D5]
                                    focus:outline-none focus:ring-0
                                    "
                            /><label
                                    htmlFor="email"
                                    className="
                                    absolute left-0 top-3 origin-left
                                    -translate-y-6 scale-75
                                    text-base text-[#24006F] duration-300
                                    peer-placeholder-shown:translate-y-0
                                    peer-placeholder-shown:scale-100
                                    peer-placeholder-shown:text-[#838384]
                                    peer-focus:-translate-y-6
                                    peer-focus:scale-75
                                    peer-focus:text-[#8965D5]
                                    "
                                >이메일
                            </label>
                        </div>
                        <button onClick={handleEmailCheck} type='button' disabled={cannotSendCode || showCode}
                        className="h-10 shrink-0 cursor-pointer rounded-xl
                        bg-[#8F5DFD] bg-[linear-gradient(44deg,#8F5DFD_0%,#BEA0FF_100%)]
                        px-4 text-white disabled:cursor-not-allowed disabled:bg-gray-300 disabled:bg-none disabled:text-gray-600"
                        >
                            {isSending && !showCode ? '발송 중…' : '인증하기'}
                        </button>
                    </div>
                    {!showCode && resendSeconds > 0 && (
                        <p role="timer" className="mt-1 text-right text-xs text-gray-500">{resendSeconds}초 남음</p>
                    )}
                    {emailError && (
                        <p id="signup-email-error" role="alert" className="mt-2 text-sm text-red-500">
                            {emailError}
                        </p>
                    )}

                    {showCode && (
                        <div className="mt-8">
                            <div className='flex w-full items-end gap-2'>
                                <div className="relative min-w-0 flex-1">
                                    <input
                                    id='code'
                                    type="text"
                                    inputMode="numeric"
                                    autoComplete="one-time-code"
                                    placeholder=" "
                                    value={code}
                                    maxLength={6}
                                    disabled={isEmailRequestPending || isEmailVerified}
                                    aria-invalid={Boolean(codeError)}
                                    aria-describedby={codeError ? 'signup-code-error' : undefined}
                                    onChange={(event) => {
                                        setCode(event.target.value.replace(/[^0-9]/g, '').slice(0, 6))
                                        setCodeError('')
                                    }}
                                    className="peer block w-full appearance-none
                                    border-0 border-b-2 border-[#24006F]
                                    placeholder-shown:border-[#4a4a4b]
                                    focus:border-[#8965D5]
                                    bg-transparent px-0 py-2.5
                                    text-base text-[#24006F] focus:text-[#8965D5]
                                    focus:outline-none focus:ring-0"
                                    /><label
                                    htmlFor="code"
                                    className="
                                    absolute left-0 top-3 origin-left
                                    -translate-y-6 scale-75
                                    text-base text-[#24006F] duration-300
                                    peer-placeholder-shown:translate-y-0
                                    peer-placeholder-shown:scale-100
                                    peer-placeholder-shown:text-[#838384]
                                    peer-focus:-translate-y-6
                                    peer-focus:scale-75
                                    peer-focus:text-[#8965D5]
                                    "
                                >인증번호 6자리 입력
                            </label>
                                </div>
                                <div className="relative shrink-0">
                                    <button
                                        type="button"
                                        onClick={handleEmailCheck}
                                        disabled={cannotSendCode}
                                        className="h-10 cursor-pointer whitespace-nowrap rounded-xl bg-[#BEA0FF] px-3 text-white disabled:cursor-not-allowed disabled:bg-gray-300 disabled:text-gray-600 sm:px-4"
                                    >
                                        {isEmailVerified ? '인증 완료' : isSending ? '발송 중…' : '재전송'}
                                    </button>
                                    <p
                                        role="timer"
                                        aria-live="off"
                                        className="absolute left-1/2 top-full mt-1 -translate-x-1/2 whitespace-nowrap text-xs text-gray-500"
                                        hidden={resendSeconds <= 0 || isEmailVerified}
                                    >
                                        {resendSeconds}초 남음
                                    </p>
                                </div>
                                <button type='button' disabled={cannotVerifyCode} onClick={handleCodeVerify}
                                className="h-10 shrink-0 cursor-pointer rounded-xl
                                bg-[#8F5DFD] bg-[linear-gradient(44deg,#8F5DFD_0%,#BEA0FF_100%)]
                                px-3 text-white disabled:cursor-not-allowed disabled:opacity-50 sm:px-4">
                                    {isVerifying ? '확인 중…' : '확인'}
                                </button>
                            </div>
                            {codeError && (
                                <p id="signup-code-error" role="alert" className="mt-6 text-sm text-red-500">
                                    {codeError}
                                </p>
                            )}
                        </div>
                    )}


                        <div className={showCode ? 'mt-6' : 'mt-10'}>
                        <div className="relative z-10">
                            <input
                                id="Password"
                                type={showPassword ? 'text' : 'password'}
                                name="password"
                                value={password}
                                onChange={(event) => {
                                    setPassword(event.target.value)
                                    setPasswordError('')
                                    setSignupError('')
                                }}
                                autoComplete="new-password"
                                required
                                placeholder=" "
                                className="
                                peer block w-full appearance-none
                                border-0 border-b-2 border-[#24006F]
                                placeholder-shown:border-[#4a4a4b]
                                focus:border-[#8965D5]
                                bg-transparent py-2.5 pr-9
                                text-base text-[#24006F] focus:text-[#8965D5]
                                focus:outline-none focus:ring-0
                                "
                                />
                        <label
                            htmlFor="Password"
                            className="
                            absolute left-0 top-3 origin-left
                            -translate-y-6 scale-75
                            text-base text-[#24006F] duration-300
                            peer-placeholder-shown:translate-y-0
                            peer-placeholder-shown:scale-100
                            peer-placeholder-shown:text-[#838384]
                            peer-focus:-translate-y-6
                            peer-focus:scale-75
                            peer-focus:text-[#8965D5]
                            "
                            >비밀번호
                        </label>
                        <button
                            type="button"
                            onClick={() => setShowPassword((prev) => !prev)}
                            aria-label={showPassword ? '비밀번호 숨기기' : '비밀번호 보기'}
                            aria-pressed={showPassword}
                            className="absolute right-0 top-3 cursor-pointer"
                        >
                            <img
                            src={showPassword ? close_eye : eye}
                            alt=""
                            className="h-7 w-7"
                            />
                        </button>
                        </div>
                        {passwordError && (
                            <p role="alert" className="mt-2 text-sm text-red-500">
                                {passwordError}
                            </p>
                            )}
                        <div className={showCode ? 'mt-6' : 'mt-10'}>
                            <div className="relative z-10">
                                <input
                                    id="displayName"
                                    type="text"
                                    name="displayName"
                                    autoComplete="name"
                                    value={displayName}
                                    onChange={(event) => {
                                        setDisplayName(event.target.value)
                                        setDisplayNameError('')
                                        setSignupError('')
                                    }}
                                    aria-invalid={Boolean(displayNameError)}
                                    aria-describedby={displayNameError ? 'signup-display-name-error' : undefined}
                                    required
                                    placeholder=" "
                                    className="
                                    peer block w-full appearance-none
                                    border-0 border-b-2 border-[#24006F]
                                    placeholder-shown:border-[#4a4a4b]
                                    focus:border-[#8965D5]
                                    bg-transparent px-0 py-2.5
                                    text-base text-[#24006F] focus:text-[#8965D5]
                                    focus:outline-none focus:ring-0
                                    "
                                    />
                            <label
                                htmlFor="displayName"
                                className="
                                absolute left-0 top-3 origin-left
                                -translate-y-6 scale-75
                                text-base text-[#24006F] duration-300
                                peer-placeholder-shown:translate-y-0
                                peer-placeholder-shown:scale-100
                                peer-placeholder-shown:text-[#838384]
                                peer-focus:-translate-y-6
                                peer-focus:scale-75
                                peer-focus:text-[#8965D5]
                                "
                                >학번이름
                            </label>
                            {displayNameError && (
                            <p id="signup-display-name-error" role="alert" className="mt-2 text-sm text-red-500">
                                {displayNameError}
                            </p>
                            )}
                            </div>
                        </div>
                        <div className="flex justify-between">
                            <p className='text-gray-500 text-xs'>이미 계정이 존재하나요?</p>
                            <Link to="/login" className="text-[#4C3480] text-xs">로그인</Link>
                        </div>
                    </div>
                 </div>
            </div>
            <div className="mt-auto">
                {signupError && <p role="alert" className="mb-2 text-sm text-red-500">{signupError}</p>}
                <button
                    type="submit"
                    disabled={isSigningUp}
                    className="w-full cursor-pointer rounded-2xl bg-[#9868FF] py-3 text-white disabled:cursor-wait disabled:opacity-70"
                    >
                    {isSigningUp ? '가입 중…' : '회원가입'}
                </button>
            </div>
        </form>
    </div>
  </main>
  )
}
export default Signup
