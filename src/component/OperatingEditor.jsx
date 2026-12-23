import { useState } from 'react'
import { createException, getExceptions, saveHours } from '../api/operating.js'
import { apiMessage } from '../api/response.js'
import { useResource } from '../api/useResource.js'
import { dateKey, fullDate } from '../utils/dates.js'
import { operations, period, upcoming, weekdays } from '../utils/operating.js'
import LoadState from './LoadState.jsx'
import Modal from './Modal.jsx'
import { field, primary, secondary } from './controls.js'

const tab = 'rounded-lg border border-[#e0ddea] bg-white px-3 py-2 text-sm aria-pressed:border-[#9868ff] aria-pressed:bg-[#9868ff] aria-pressed:text-white'

function WeekEditor({ hours, busy, onSave }) {
    const [type, setType] = useState('PICKUP')
    const [drafts, setDrafts] = useState({})
    const [error, setError] = useState('')
    const rows = weekdays.map((day, index) => {
        const id = type + (index + 1)
        const row = hours.find(value => value.operationType === type && value.dayOfWeek === index + 1)
        return {
            id, day,
            value: drafts[id] ?? {
                operationType: type, dayOfWeek: index + 1, isActive: row?.isActive ?? false,
                startTime: row?.startTime?.slice(0, 5) || '', endTime: row?.endTime?.slice(0, 5) || '', location: row?.location || '',
            },
        }
    })

    function update(row, change) {
        setDrafts(previous => ({ ...previous, [row.id]: { ...row.value, ...change } }))
        setError('')
    }

    function submit(event) {
        event.preventDefault()
        const changed = Object.values(drafts).map(row => ({ ...row, location: row.location.trim() }))
            .filter(row => row.isActive || hours.some(old => old.operationType === row.operationType && old.dayOfWeek === row.dayOfWeek))
        if (!changed.length) return setError('변경할 운영 시간을 입력해 주세요.')
        const invalid = changed.find(row => !row.startTime || !row.endTime || row.startTime >= row.endTime || !row.location)
        if (invalid) {
            setType(invalid.operationType)
            return setError(weekdays[invalid.dayOfWeek - 1] + '요일의 시작·종료 시간과 장소를 확인해 주세요.')
        }
        onSave(() => saveHours(changed))
    }

    return <form onSubmit={submit} className="grid gap-4">
        <div className="flex items-center gap-2" role="group" aria-label="운영 구분">
            {Object.entries(operations).map(([key, label]) => <button type="button" key={key} className={tab} aria-pressed={type === key}
                onClick={() => { setType(key); setError('') }}>{label}</button>)}
        </div>
        <p className="text-xs text-gray-600">운영할 요일을 선택하고 시간과 장소를 입력해 주세요. 선택을 해제하면 해당 요일은 휴무로 변경됩니다.</p>
        <fieldset disabled={busy} className="grid min-w-0 gap-2">
            {rows.map(row => <div className="grid grid-cols-[68px_1fr_1fr] items-center gap-2 sm:grid-cols-[68px_1fr_1fr_1.5fr]" key={row.id}>
                <label className="flex items-center gap-1.5"><input className="size-4 accent-violet-600" type="checkbox" checked={row.value.isActive}
                    onChange={event => update(row, { isActive: event.target.checked })} />{row.day}요일</label>
                {['startTime', 'endTime'].map(key => <input key={key} type="time"
                    aria-label={row.day + '요일 ' + (key === 'startTime' ? '시작' : '종료') + ' 시간'}
                    className="min-w-0 rounded-md border border-gray-300 px-1 py-2 text-[13px] disabled:bg-gray-50 disabled:text-gray-400"
                    disabled={!row.value.isActive} value={row.value[key]} onChange={event => update(row, { [key]: event.target.value })} />)}
                <input className={field + ' max-sm:col-span-2 max-sm:col-start-2'} placeholder="장소" aria-label={row.day + '요일 장소'} maxLength={255}
                    disabled={!row.value.isActive} value={row.value.location} onChange={event => update(row, { location: event.target.value })} />
            </div>)}
        </fieldset>
        {error && <p role="alert" className="text-red-600">{error}</p>}
        <button type="submit" className={primary} disabled={busy}>{busy ? '저장 중…' : '운영 시간 저장'}</button>
    </form>
}

function ExceptionEditor({ busy, onSave }) {
    const [closed, setClosed] = useState(true)
    const [type, setType] = useState('PICKUP')
    const exceptions = useResource(getExceptions)
    const [error, setError] = useState('')

    function submit(event) {
        event.preventDefault()
        const form = new FormData(event.currentTarget)
        const fields = {
            operationType: type, exceptionDate: form.get('date'),
            isClosed: closed, reason: form.get('reason').trim() || undefined,
        }
        if (!closed) {
            fields.startTime = form.get('startTime')
            fields.endTime = form.get('endTime')
            fields.location = form.get('location').trim() || undefined
            if (fields.startTime >= fields.endTime) return setError('종료 시간은 시작 시간보다 늦어야 해요.')
        }
        setError('')
        onSave(() => createException(fields))
    }

    return <form onSubmit={submit}>
        <fieldset className="grid min-w-0 gap-4" disabled={busy}>
            <div className="flex gap-2" role="group" aria-label="예외 구분">
                {Object.entries(operations).map(([key, label]) => <button type="button" className={tab} key={key}
                    aria-pressed={key === type} onClick={() => setType(key)}>{label}</button>)}
            </div>
            <label>날짜<input name="date" className={field} type="date" min={dateKey()} required /></label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={closed} className="size-4 accent-violet-600"
                onChange={event => { setClosed(event.target.checked); setError('') }} />이 날은 운영하지 않아요</label>
            {!closed && <>
                <div className="grid grid-cols-2 gap-2">
                    <label>시작 시간<input name="startTime" className={field} type="time" required /></label>
                    <label>종료 시간<input name="endTime" className={field} type="time" required /></label>
                </div>
                <label>변경 장소<input name="location" className={field} maxLength={255} /></label>
            </>}
            <label>변경 사유<input name="reason" className={field} maxLength={500} /></label>
            {error && <p role="alert" className="text-red-600">{error}</p>}
            <button type="submit" className={primary} disabled={busy}>{busy ? '저장 중…' : '예외 일정 등록'}</button>
        </fieldset>
        <LoadState resource={exceptions} compact name="예외 일정" />
        <ul className="mt-3 max-h-32 space-y-2 overflow-y-auto text-xs wrap-anywhere">
            {upcoming(exceptions.data).map(row => <li key={row.exceptionDate + row.operationType}>
                {fullDate(row.exceptionDate)} · {operations[row.operationType]} · {period(row)} {row.location} {row.reason}
            </li>)}
        </ul>
    </form>
}

export default function OperatingEditor({ hours, onClose, onSaved }) {
    const [exception, setException] = useState(false)
    const [busy, setBusy] = useState(false)
    const [error, setError] = useState('')

    async function save(request) {
        if (busy) return
        setBusy(true)
        setError('')
        try {
            await request()
            onSaved(exception ? '예외 일정을 등록했어요.' : '운영 시간을 저장했어요.')
        } catch (err) {
            setError(apiMessage(err, '저장하지 못했어요. 운영 일정 API 연결을 확인해 주세요.'))
        } finally {
            setBusy(false)
        }
    }

    return <Modal title="운영 가능시간 편집" onClose={onClose} busy={busy} wide>
        <div className="mb-5 flex gap-2 border-b border-gray-200 pb-4">
            {['요일별 운영 시간', '휴무 및 변경 일정'].map((name, i) =>
                <button key={name} type="button" className={exception === Boolean(i) ? primary : secondary}
                    onClick={() => { setException(Boolean(i)); setError('') }} disabled={busy}>{name}</button>)}
        </div>
        <div hidden={exception}>
            <LoadState resource={hours} name="운영 시간" />
            {hours.data && <WeekEditor hours={hours.data} busy={busy} onSave={save} />}
        </div>
        {exception && <ExceptionEditor busy={busy} onSave={save} />}
        {error && <p role="alert" className="mt-3 text-red-600">{error}</p>}
    </Modal>
}
