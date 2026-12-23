import { useState } from 'react'
import { downloadApplication } from '../api/rentals.js'
import { primary } from './controls.js'

export default function ApplicationDownload({ id }) {
    const [busy, setBusy] = useState(false)
    const [error, setError] = useState('')

    async function download() {
        if (busy) return
        setBusy(true)
        setError('')
        try {
            await downloadApplication(id)
        } catch (err) {
            setError([401, 404, 405].includes(err.response?.status)
                ? '서버에서 신청서 PDF를 제공하지 않아요.'
                : 'PDF를 내려받지 못했어요. 다시 시도해 주세요.')
        } finally {
            setBusy(false)
        }
    }

    return <div className="grid justify-items-center gap-1.5">
        <button type="button" disabled={busy} className={primary} onClick={download}>{busy ? '받는 중…' : 'PDF 다운받기'}</button>
        {error && <p role="alert" className="max-w-52 text-xs text-red-600">{error}</p>}
    </div>
}
