import { useContext, useState } from 'react'
import { AuthContext } from '../../api/AuthContext.js'
import { updateMyProfile } from '../../api/auth.js'
import { apiMessage } from '../../api/response.js'
import { getHours } from '../../api/operating.js'
import { useResource } from '../../api/useResource.js'
import { groupHours, period } from '../../utils/operating.js'
import OperatingEditor from '../../component/OperatingEditor.jsx'
import PasswordDialog from '../../component/PasswordDialog.jsx'

const line = 'flex w-full items-center justify-between gap-4 border-b border-[#777] py-2.5 text-left text-[#737373] focus-within:border-violet-500'
const output = 'min-w-0 flex-1 text-right wrap-anywhere text-[#444]'

export default function MyPage() {
    const { user, profile, isAdmin, saveName } = useContext(AuthContext)
    const hours = useResource(isAdmin ? getHours : null)
    const schedule = groupHours(hours.data)
    const [modal, setModal] = useState(null)
    const [draft, setDraft] = useState(null)
    const [busy, setBusy] = useState(false)
    const [error, setError] = useState('')
    const [notice, setNotice] = useState('')
    // 학생 이름은 가입 규칙대로 "학번 4자리 + 이름"(예: 1218홍길동) 한 값으로 다룬다.
    const label = isAdmin ? '이름' : '학번이름'
    function done(message) {
        if (modal === 'hours') hours.reload()
        setModal(null)
        setNotice(message)
        setError('')
    }

    // 입력값이 저장된 이름과 다를 때만 저장 확인 줄을 보여 준다.
    const changed = draft != null && draft.trim() !== (user.name ?? '').trim()

    async function submit(event) {
        event.preventDefault()
        const name = draft?.trim()
        if (busy || !changed) return
        if (!name || name.length > 30) return setError(label + '은 공백 정리 후 1~30자로 입력해 주세요.')
        if (!isAdmin && !/^\d{4}\S/.test(name)) return setError('학번 4자리 뒤에 이름을 붙여 입력해 주세요. 예: 1218홍길동')
        setBusy(true)
        setError('')
        setNotice('')
        try {
            saveName(await updateMyProfile(name))
            setDraft(null)
            done('프로필을 저장했어요.')
        } catch (err) {
            setError(apiMessage(err, '프로필을 저장하지 못했어요. 계정 정보 연결을 확인해 주세요.'))
        } finally {
            setBusy(false)
        }
    }

    return <main className="mx-auto flex min-h-[calc(100dvh-138px)] max-w-[540px] flex-col px-5 py-6 md:min-h-0 md:pt-[clamp(64px,7vw,110px)]">
        <title>프로필 변경 | 빌리지</title>
        <h1 className="border-l-[5px] border-[#9868ff] pl-3 text-[22px] font-medium md:text-[27px]">프로필 변경</h1>
        <form className="mt-10 flex flex-1 flex-col gap-6 text-sm md:mx-2 md:text-base" onSubmit={submit}>
            <div className={line}>이메일<span className={output}>{user.email || '—'}</span></div>
            <div className={line}>비밀번호<span aria-label="비밀번호 숨김">************</span></div>
            <button type="button" className={line + ' hover:text-violet-700'} onClick={() => setModal('password')}>비밀번호 변경하기<span>›</span></button>
            {isAdmin && <button type="button" className={line + ' hover:text-violet-700'} onClick={() => setModal('hours')}>
                운영 가능시간 편집<span>{schedule.length === 1 ? period(schedule[0]) : '편집 ›'}</span>
            </button>}
            <label className={line}>{label}<input className={output + ' outline-none'} value={draft ?? user.name ?? ''} required maxLength={30}
                disabled={busy} placeholder={isAdmin ? '이름 입력' : '예: 1218홍길동'} onChange={e => { setDraft(e.target.value); setNotice(''); setError('') }} /></label>
            {profile.error && <p className="text-xs text-gray-600">최신 프로필을 불러오지 못했어요. <button type="button" className="text-violet-700 underline" onClick={profile.reload}>다시 시도</button></p>}
            {notice && <p role="status" className="text-sm text-violet-700">{notice}</p>}
            {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
            {(changed || busy) && <div className="mt-auto flex animate-[page-in_200ms_ease-out_both] items-center gap-2 rounded-xl border border-neutral-200 bg-white p-2 text-xs md:mt-3 md:text-sm">
                <span className="mr-auto pl-1 text-neutral-600">프로필 내용을 변경하시겠습니까?</span>
                <button className="shrink-0 rounded-lg bg-[#9868ff] px-4 py-2 text-white disabled:opacity-70" disabled={busy}>저장</button>
                <button type="button" className="shrink-0 rounded-lg bg-neutral-100 px-4 py-2" disabled={busy}
                    onClick={() => { setDraft(null); setNotice(''); setError('') }}>취소</button>
            </div>}
        </form>
        {modal === 'password' && <PasswordDialog email={user.email} onClose={() => setModal(null)} onSaved={done} />}
        {modal === 'hours' && isAdmin && <OperatingEditor hours={hours} onClose={() => setModal(null)} onSaved={done} />}
    </main>
}
