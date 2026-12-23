import { useCallback, useState } from 'react'
import { addMessage, createInquiry } from '../api/inquiries.js'
import { apiMessage } from '../api/response.js'
import { getAllRentals } from '../api/rentals.js'
import { getItem, getItems } from '../api/items.js'
import { useResource } from '../api/useResource.js'
import Dropdown from './Dropdown.jsx'
import LoadState from './LoadState.jsx'
import { field, primary, secondary } from './controls.js'
import send from '../asset/ui/send.png'

const currentRentals = signal => getAllRentals({ status: 'RENTED' }, signal)
const availableItems = signal => getItems('', '', signal)

export function MessageInput({ id, admin, onSent }) {
    const [text, setText] = useState('')
    const [pending, setPending] = useState(false)
    const [error, setError] = useState('')
    async function submit(event) {
        event.preventDefault()
        if (!text.trim() || pending) return
        setPending(true)
        setError('')
        try {
            await addMessage(id, text.trim())
            setText('')
            onSent()
        } catch (err) {
            setError(apiMessage(err, '메시지를 보내지 못했어요. 다시 시도해 주세요.'))
        } finally {
            setPending(false)
        }
    }
    return <form onSubmit={submit} className="mx-1 mb-2 md:mx-6">
        {error && <p role="alert" className="mb-2 text-sm text-red-600">{error}</p>}
        <div className="flex items-center gap-2 rounded-[14px] border border-neutral-300 bg-white p-1.5 pl-3 focus-within:border-violet-400">
            <textarea aria-label="메시지" rows={1} value={text} disabled={pending} maxLength={5000} required
                placeholder={admin ? '답변을 작성해주세요' : '메시지를 작성해주세요'} className="max-h-28 min-h-7 min-w-0 flex-1 resize-none py-1 text-sm outline-none [field-sizing:content]"
                onChange={e => setText(e.target.value)} onKeyDown={e => {
                    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                        e.preventDefault()
                        e.currentTarget.form.requestSubmit()
                    }
                }} />
            <button type="submit" aria-label="메시지 보내기" className="grid size-11 shrink-0 place-items-center rounded-full bg-[#c4a6ff] hover:bg-[#ae87ff] disabled:opacity-70" disabled={pending || !text.trim()}>
                <img src={send} alt="" className="size-6" />
            </button>
        </div>
    </form>
}

export default function InquiryComposer({ context, onCancel, onCreated }) {
    const [mode, setMode] = useState('rental')
    const [choice, setChoice] = useState('')
    const [busy, setBusy] = useState(false)
    const [query, setQuery] = useState('')
    const [error, setError] = useState('')
    const itemId = context?.itemId
    const loadItem = useCallback(signal => getItem(itemId, signal), [itemId])
    const related = useResource(itemId ? loadItem : null)
    const rentalMode = mode === 'rental'
    const resource = useResource(itemId ? null : rentalMode ? currentRentals : availableItems)
    const choices = (resource.data ?? []).filter(row => (row.itemName || row.name || '').toLowerCase().includes(query.toLowerCase()) ||
        row.assetCode?.toLowerCase().includes(query.toLowerCase()))
    const selected = choices.find(row => String(rentalMode ? row.rentalId : row.itemId) === choice)
    const options = Object.fromEntries(choices.map(row => [
        rentalMode ? row.rentalId : row.itemId,
        [row.itemName || row.name, row.assetCode].filter(Boolean).join(' · '),
    ]))

    async function submit(event) {
        event.preventDefault()
        if (busy) return
        const form = new FormData(event.currentTarget)
        const content = form.get('content').trim()
        const title = form.get('title').trim()
        const item = itemId || selected?.itemId
        if (!item) return setError('관련 물품을 선택해 주세요.')
        if (!content) return setError('문의 내용을 작성해 주세요.')
        setBusy(true)
        setError('')
        try {
            const result = await createInquiry({
                itemId: item, rentalId: context?.rentalId || selected?.rentalId,
                title: title || undefined, content,
            })
            onCreated(result)
        } catch (err) {
            setError(apiMessage(err, '문의를 등록하지 못했어요. 입력 내용을 확인해 주세요.'))
        } finally {
            setBusy(false)
        }
    }

    return <form onSubmit={submit} className="h-full overflow-y-auto p-4 md:p-8">
        <h2 className="mb-5 text-xl font-semibold">새 문의</h2>
        <fieldset disabled={busy} className="grid min-w-0 gap-4">
            {itemId ? <div className="rounded-xl bg-violet-50 p-4 text-sm">
                <LoadState resource={related} name="관련 물품" compact />
                {related.data && <p>관련 물품 · {related.data.name} · {related.data.assetCode}</p>}
                {context.extension && <p className="mt-2 text-violet-800">관리자에게 반납 연장을 문의합니다. 답변을 받기 전까지 기존 반납 기한이 유지돼요.</p>}
            </div> : <>
                <div className="flex gap-2">
                    {['현재 대여 목록', '전체 물품'].map((text, i) => <button key={text} type="button"
                        className={rentalMode === (i === 0) ? primary : secondary}
                        onClick={() => { setMode(i ? 'item' : 'rental'); setChoice(''); setQuery('') }}>{text}</button>)}
                </div>
                {!rentalMode && <input type="search" aria-label="물품 검색" className={field} value={query} onChange={e => { setQuery(e.target.value); setChoice('') }} placeholder="물품명 또는 일련번호" />}
                <LoadState resource={resource} name="관련 물품" compact empty={!choices.length && (rentalMode ? '현재 대여 중인 물품이 없어요. 전체 물품에서 선택해 주세요.' : '일치하는 물품이 없어요.')} />
                {choices.length > 0 && <Dropdown label="관련 물품" value={choice} options={options} className="w-full" onChange={setChoice} />}
            </>}
            <label className="text-sm">제목<input name="title" className={field} maxLength={200} placeholder="문의 제목 (선택)" defaultValue={context?.extension ? '반납 연장 요청' : ''} /></label>
            <label className="text-sm">문의 내용<textarea className={field} name="content" required rows={5} maxLength={5000}
                placeholder={context?.extension ? '희망 반납일과 연장 사유를 작성해 주세요.' : '문의 내용을 작성해 주세요.'} /></label>
            {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
            <div className="flex justify-end gap-2">
                <button type="button" className={secondary} onClick={onCancel}>취소</button>
                <button className={primary} disabled={itemId ? !related.data : !selected}>{busy ? '등록 중…' : '문의 등록'}</button>
            </div>
        </fieldset>
    </form>
}
