import { useCallback, useEffect, useRef, useState } from 'react'
import { resetPassword, sendEmailCode, verifyEmailCode } from '../api/auth.js'
import { apiMessage, responseData } from '../api/response.js'
import Modal from './Modal.jsx'
import { field, primary, outline } from './controls.js'

// 가입 이메일을 알면 창을 열자마자 인증번호를 보내고, 코드 확인 → 새 비밀번호 순서로 진행한다.
export default function PasswordDialog({ email, onClose, onSaved }) {
    const [target, setTarget] = useState(email || '')
    const [verificationId, setId] = useState('')
    const [token, setToken] = useState('')
    const [busy, setBusy] = useState(false)
    const [wait, setWait] = useState(0)
    const [error, setError] = useState('')
    const autoSent = useRef(false)

    useEffect(() => {
        if (!wait) return
        const timer = setTimeout(() => setWait(wait - 1), 1000)
        return () => clearTimeout(timer)
    }, [wait])

    const send = useCallback(async address => {
        setError('')
        setBusy(true)
        try {
            const result = responseData(await sendEmailCode({ email: address, purpose: 'PASSWORD_RESET' }))
            if (!result.verificationId) throw new Error()
            setTarget(address)
            setId(result.verificationId)
            setWait(result.resendAfter ?? 60)
        } catch (err) {
            setError(apiMessage(err, '인증번호를 보내지 못했어요. 잠시 후 다시 시도해 주세요.'))
        } finally {
            setBusy(false)
        }
    }, [])

    useEffect(() => {
        if (!email || autoSent.current) return
        autoSent.current = true
        send(email)
    }, [email, send])

    async function submit(event) {
        event.preventDefault()
        if (busy) return
        const form = new FormData(event.currentTarget)
        if (!verificationId) return send(form.get('email').trim())
        setError('')
        setBusy(true)
        try {
            if (token) {
                const password = form.get('password')
                if (!/[a-z]/i.test(password) || !/[0-9]/.test(password)) return setError('영문과 숫자를 모두 포함해 주세요.')
                if (password !== form.get('confirm')) return setError('두 비밀번호가 일치하지 않아요.')
                await resetPassword(token, password)
                onSaved('비밀번호를 변경했어요.')
            } else {
                const result = responseData(await verifyEmailCode({ verificationId, code: form.get('code') }))
                if (!result.resetToken) return setError('비밀번호 변경용 인증 토큰을 받지 못했어요.')
                setToken(result.resetToken)
            }
        } catch (err) {
            setError(apiMessage(err, token ? '비밀번호를 변경하지 못했어요. 다시 시도해 주세요.' : '인증번호를 확인하지 못했어요. 번호와 유효 시간을 확인해 주세요.'))
        } finally {
            setBusy(false)
        }
    }

    const step = token ? 'password' : verificationId ? 'code' : email ? 'sending' : 'email'
    return <Modal title="비밀번호 변경" busy={busy} onClose={onClose}>
        <form onSubmit={submit} className="grid gap-4">
            {/* 단계가 바뀔 때마다 key가 바뀌어 새 단계가 옆에서 밀려 들어온다. */}
            <div key={step} className="step-in grid gap-4">
            {step === 'password' && <>
                <label>새 비밀번호<input className={field} type="password" name="password" required minLength={10} maxLength={72} autoComplete="new-password" placeholder="영문과 숫자 포함 10~72자" /></label>
                <label>새 비밀번호 확인<input className={field} type="password" name="confirm" required autoComplete="new-password" /></label>
            </>}
            {step === 'code' && <>
                <p role="status" className="text-sm text-neutral-600"><b className="font-medium text-neutral-800 wrap-anywhere">{target}</b>로 인증번호를 보냈어요.</p>
                <label>이메일 인증번호<input key={verificationId} className={field} name="code" inputMode="numeric" autoComplete="one-time-code" required pattern="[0-9]{6}" maxLength={6} placeholder="숫자 6자리" autoFocus /></label>
            </>}
            {step === 'sending' && <p role="status" className="text-sm text-neutral-600">
                {busy ? <><b className="font-medium text-neutral-800 wrap-anywhere">{email}</b>로 인증번호를 보내는 중…</> : '인증번호를 보내지 못했어요.'}
            </p>}
            {step === 'email' && <>
                <p className="text-sm text-neutral-600">가입 이메일을 확인하지 못했어요. 가입한 이메일을 입력해 주세요.</p>
                <label>가입 이메일<input className={field} type="email" name="email" required autoComplete="email" /></label>
            </>}
            </div>
            {error && <p role="alert" className="text-red-600">{error}</p>}
            {step === 'sending'
                ? !busy && <button type="button" className={primary} onClick={() => send(email)}>인증번호 다시 보내기</button>
                : <button className={primary} disabled={busy}>{busy ? '처리 중…' : step === 'password' ? '비밀번호 변경' : step === 'code' ? '인증번호 확인' : '인증번호 보내기'}</button>}
            {step === 'code' && <button type="button" className={outline} disabled={busy || wait > 0} onClick={() => send(target)}>재전송 {wait > 0 && wait + '초 후'}</button>}
        </form>
    </Modal>
}
