import { useCallback, useContext, useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { AuthContext } from '../api/AuthContext.js'
import { changeInquiryStatus, getInquiries, getInquiry } from '../api/inquiries.js'
import { getItem } from '../api/items.js'
import { useResource } from '../api/useResource.js'
import { apiMessage } from '../api/response.js'
import { messageTime } from '../utils/dates.js'
import LoadState from './LoadState.jsx'
import InquiryComposer, { MessageInput } from './InquiryComposer.jsx'
import profile from '../asset/profile.png'
import laptop from '../asset/ui/laptop.png'

const size = 10
const control = 'shrink-0 rounded-lg px-2 py-2 text-xs text-violet-700 hover:bg-violet-50 disabled:opacity-50'

function Conversation({ summary, admin, onBack, onUpdate }) {
    const { user } = useContext(AuthContext)
    const { inquiryId, authorName, studentNumber } = summary
    const load = useCallback(signal => getInquiry(inquiryId, signal), [inquiryId])
    const detail = useResource(load)
    const thread = detail.data
    const itemId = thread?.itemId || summary.itemId
    const loadItem = useCallback(signal => getItem(itemId, signal), [itemId])
    const item = useResource(itemId ? loadItem : null)
    const [error, setError] = useState('')
    const [pending, setPending] = useState(false)
    const closed = thread?.status === 'CLOSED'
    const peer = admin ? authorName || '학생' : '담당 선생님'
    const log = useRef(null)
    const messages = thread?.messages ?? []
    const last = messages.at(-1)?.messageId
    useEffect(() => {
        if (log.current) log.current.scrollTop = log.current.scrollHeight
    }, [last])

    function refresh() {
        detail.reload()
        onUpdate()
    }

    async function toggle() {
        if (pending || !thread || detail.pending) return
        setPending(true)
        setError('')
        try {
            await changeInquiryStatus(inquiryId, closed ? 'OPEN' : 'CLOSED')
            refresh()
        } catch (err) {
            setError(apiMessage(err, '문의 상태를 변경하지 못했어요.'))
        } finally {
            setPending(false)
        }
    }

    return <div className="flex h-full min-w-0 flex-col p-2.5 sm:p-4">
        <div className="flex items-center gap-1.5">
            <button className={control + ' md:hidden'} onClick={onBack} aria-label="문의 목록으로 돌아가기">‹ 목록</button>
            <img src={profile} className="size-8 max-sm:hidden" alt="" />
            <h2 className="min-w-0 flex-1 truncate font-medium md:text-lg">{peer} <span className="text-sm text-neutral-500">{admin && studentNumber}</span></h2>
            <button className={control} onClick={refresh} disabled={detail.pending}>새로고침</button>
            {thread && <button className={control} onClick={toggle} disabled={pending || detail.pending}>{closed ? '다시 열기' : '문의 종료'}</button>}
        </div>
        <div className="mt-2 flex min-h-11 items-center gap-2 rounded-lg bg-[#f0f0f0] px-3 text-sm">
            <img src={laptop} alt="" className="size-6" />
            <span className="shrink-0 font-medium">관련 물품</span>
            {item.data && <span className="truncate">{[item.data.name, item.data.assetCode].filter(Boolean).join(' · ')}</span>}
            {item.error && <button className={control} onClick={item.reload}>물품 다시 불러오기</button>}
        </div>
        {thread?.title && <p className="mt-2 truncate px-2 text-sm text-neutral-600" title={thread.title}>{thread.title}</p>}
        <div ref={log} className="my-3 min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-1 py-3" role="log" aria-label="문의 대화">
            <LoadState resource={detail} name="문의 내용" empty={!messages.length && '아직 메시지가 없어요.'} />
            {messages.map(message => {
                const mine = String(message.senderId) === String(user.userId)
                return <div key={message.messageId} className={'flex items-start gap-2 ' + (mine ? 'justify-end' : '')}>
                    {!mine && <img src={profile} alt="" className="size-9 shrink-0 md:size-11" />}
                    <div className="max-w-[78%]">
                        {!mine && <p className="mb-1 text-sm">{peer}</p>}
                        <p className={'rounded-xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap wrap-anywhere ' +
                            (mine ? 'rounded-tr-sm bg-[#f0ebff]' : 'rounded-tl-sm bg-[#e9e9e9]')}>{message.content}</p>
                        <time dateTime={message.createdAt} className="mt-1 block text-right text-[11px] text-neutral-500">{messageTime(message.createdAt)}</time>
                    </div>
                </div>
            })}
        </div>
        {error && <p role="alert" className="mb-3 text-sm text-red-600">{error}</p>}
        {closed ? <p className="rounded-xl bg-gray-50 p-4 text-center text-sm text-neutral-600">종료된 문의입니다.</p> :
            thread && <MessageInput id={inquiryId} admin={admin} onSent={refresh} />}
    </div>
}

export default function InquiryBoard({ admin = false }) {
    const location = useLocation()
    const navigate = useNavigate()
    const [page, setPage] = useState(1)
    const [selected, setSelected] = useState(null)
    const [compose, setCompose] = useState(() => !admin && location.state?.itemId ? location.state : null)
    const load = useCallback(signal => getInquiries(admin, page - 1, size, signal), [admin, page])
    const list = useResource(load)
    const rows = list.data?.items ?? []
    const pages = Math.ceil((list.data?.totalElements ?? 0) / size)
    const active = rows.find(row => row.inquiryId === selected?.inquiryId) ?? selected ?? rows[0]
    const showChat = selected || compose
    function closeComposer() {
        setCompose(null)
        if (location.state) navigate(location.pathname, { replace: true, state: null })
    }
    function changePage(value) {
        setSelected(null)
        setPage(value)
    }

    return <main className="mx-auto w-full max-w-[1200px] md:w-[86%] md:py-[clamp(32px,4.5vw,66px)]">
        <title>{(admin ? '문의 관리' : '문의') + ' | 빌리지'}</title>
        <div className={'grid overflow-hidden bg-white md:h-[clamp(490px,69dvh,740px)] md:grid-cols-[26%_minmax(0,1fr)] md:rounded-[10px] md:border md:border-[#999] ' +
            (admin ? 'h-[calc(100dvh-105px)]' : 'h-[calc(100dvh-139px-env(safe-area-inset-bottom))]')}>
            <section className={'min-h-0 min-w-0 flex-col md:flex md:border-r md:border-[#aaa] ' + (showChat ? 'hidden' : 'flex')}>
                <div className="flex items-center justify-between gap-1 border-b border-neutral-300 px-4 py-4">
                    <h1 className="text-xl font-medium lg:text-[24px]">문의 목록</h1>
                    {!admin && <button type="button" className={control + ' bg-violet-50'} onClick={() => { setSelected(null); setCompose({}) }}>+ 새 문의</button>}
                </div>
                <div className="min-h-0 flex-1 overflow-y-auto">
                    <LoadState resource={list} name="문의 목록" empty={!rows.length && '등록된 문의가 없어요.'} />
                    {rows.map(row => <button key={row.inquiryId} type="button" aria-pressed={!compose && active?.inquiryId === row.inquiryId}
                        className="block w-full border-b border-b-gray-200 border-l-[3px] border-l-transparent px-4 py-4 text-left hover:bg-violet-50 aria-pressed:border-l-violet-600 aria-pressed:bg-[#ebe2ff] lg:px-6"
                        onClick={() => { closeComposer(); setSelected(row) }}>
                        <span className="block truncate text-sm font-semibold">
                            {admin ? row.authorName || '학생' : row.title || '물품 문의'} <span className="text-xs font-normal text-neutral-500">{admin && row.studentNumber}</span>
                        </span>
                        <span className="mt-2 block truncate text-sm text-neutral-600">{admin ? row.title || '물품 문의' : row.status === 'CLOSED' ? '종료된 문의' : '진행 중'}</span>
                        <span className="mt-2 block text-right text-[11px] text-neutral-500">{admin && row.status === 'CLOSED' && '종료 · '}{messageTime(row.updatedAt || row.createdAt)}</span>
                    </button>)}
                </div>
                {pages > 1 && <div className="flex items-center justify-center gap-3 p-2 text-xs">
                    <button className={control} disabled={page === 1} onClick={() => changePage(page - 1)}>이전</button>{page} / {pages}
                    <button className={control} disabled={page >= pages} onClick={() => changePage(page + 1)}>다음</button>
                </div>}
            </section>
            <section aria-label="문의 상세" className={'min-h-0 min-w-0 md:block ' + (showChat ? '' : 'hidden')}>
                {compose && !admin ? <InquiryComposer context={compose} onCancel={closeComposer} onCreated={result => {
                    closeComposer()
                    setPage(1)
                    setSelected(result)
                    list.reload()
                }} /> : active ? <Conversation key={active.inquiryId} summary={active} admin={admin} onBack={() => setSelected(null)} onUpdate={list.reload} />
                    : <p className="grid h-full place-items-center text-sm text-neutral-500">{admin ? '확인할 문의를 선택해 주세요.' : '새 문의를 작성하거나 기존 문의를 선택해 주세요.'}</p>}
            </section>
        </div>
    </main>
}
