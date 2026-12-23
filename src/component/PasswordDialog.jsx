import { useEffect, useState } from 'react'
import { resetPassword, sendEmailCode, verifyEmailCode } from '../api/auth.js'
import { apiMessage, responseData } from '../api/response.js'
import Modal from './Modal.jsx'
import { field, primary, outline } from './controls.js'

export default function PasswordDialog({ email, onClose, onSaved }) {
    const [verificationId, setId] = useState('')
    const [token, setToken] = useState('')
    const [busy, setBusy] = useState(false)
    const [wait, setWait] = useState(0)
    const [error, setError] = useState('')
    useEffect(() => {
        if (!wait) return
        const timer = setTimeout(() => setWait(wait - 1), 1000)
        return () => clearTimeout(timer)
    }, [wait])

    async function submit(event) {
        event.preventDefault()
        if (busy) return
        const form = new FormData(event.currentTarget)
        const send = !verificationId || event.nativeEvent.submitter?.name === 'resend'
        setError('')
        setBusy(true)
        try {
            if (token) {
                const password = form.get('password')
                if (!/[a-z]/i.test(password) || !/[0-9]/.test(password)) return setError('영문과 숫자를 모두 포함해 주세요.')
                if (password !== form.get('confirm')) return setError('두 비밀번호가 일치하지 않아요.')
                await resetPassword(token, password)
                onSaved('비밀번호를 변경했어요.')
            } else if (send) {
                if (wait > 0) return
                const result = responseData(await sendEmailCode({ email: email || form.get('email').trim(), purpose: 'PASSWORD_RESET' }))
                if (!result.verificationId) throw new Error()
                setId(result.verificationId)
                setWait(result.resendAfter ?? 60)
            } else {
                const result = responseData(await verifyEmailCode({ verificationId, code: form.get('code') }))
                if (!result.resetToken) return setError('비밀번호 변경용 인증 토큰을 받지 못했어요.')
                setToken(result.resetToken)
            }
        } catch (err) {
            setError(apiMessage(err, '처리하지 못했어요. 이메일과 인증 유효 시간을 확인해 주세요.'))
        } finally {
            setBusy(false)
        }
    }

    return <Modal title="비밀번호 변경" busy={busy} onClose={onClose}>
        <form onSubmit={submit} className="grid gap-4">
            {token ? <>
                <label>새 비밀번호<input className={field} type="password" name="password" required minLength={10} maxLength={72} autoComplete="new-password" placeholder="영문과 숫자 포함 10~72자" /></label>
                <label>새 비밀번호 확인<input className={field} type="password" name="confirm" required autoComplete="new-password" /></label>
            </> : <>
                <label>가입 이메일<input className={field} type="email" name="email" required readOnly={Boolean(email || verificationId)} defaultValue={email} /></label>
                {verificationId && <label>이메일 인증번호<input key={verificationId} className={field} name="code" inputMode="numeric" autoComplete="one-time-code" required pattern="[0-9]{6}" maxLength={6} placeholder="숫자 6자리" /></label>}
            </>}
            {error && <p role="alert" className="text-red-600">{error}</p>}
            <button className={primary} disabled={busy}>{busy ? '처리 중…' : token ? '비밀번호 변경' : verificationId ? '인증번호 확인' : '인증번호 보내기'}</button>
            {verificationId && !token && <button name="resend" formNoValidate className={outline} disabled={busy || wait > 0}>재전송 {wait > 0 && wait + '초 후'}</button>}
        </form>
    </Modal>
}
