import { useCallback, useState } from 'react'
import { getAdminItems, getItem } from '../../api/items.js'
import { getAllRentals } from '../../api/rentals.js'
import { useResource } from '../../api/useResource.js'
import { operationLabels } from '../../utils/items.js'
import AdminSearch from '../../component/AdminSearch.jsx'
import Dropdown from '../../component/Dropdown.jsx'
import ItemEditor from '../../component/ItemEditor.jsx'
import LoadState from '../../component/LoadState.jsx'
import Pagination from '../../component/Pagination.jsx'

const pageSize = 8
const filters = { '': '전체 상태', ...operationLabels }
const colors = {
    AVAILABLE: 'bg-[#beffce]',
    RENTED: 'bg-[#a3dcff]',
    INSPECTION: 'bg-[#ffeca2]',
    STOPPED: 'bg-[#ffe2e2]',
    RETIRED: 'bg-neutral-200',
    ACTIVE: 'bg-[#f2edfc]',
}
const labels = { ...operationLabels, AVAILABLE: '대여 가능', RENTED: '대여 중' }
const loadRentedIds = async signal => {
    const rentals = await getAllRentals({ admin: true, status: 'RENTED' }, signal)
    return new Set(rentals.filter(r => r.status === 'RENTED').map(r => r.itemId))
}

function ItemRow({ row, rented, selected, busy, onEdit }) {
    const id = row.itemId
    const load = useCallback(signal => getItem(id, signal), [id])
    const { data: detail } = useResource(!rented && row.operationStatus === 'ACTIVE' ? load : null)
    let status = row.operationStatus
    if (rented) status = 'RENTED'
    else if (status === 'ACTIVE' && detail?.isRentable === true) status = 'AVAILABLE'

    return <li data-selected={selected} className="grid min-h-17 grid-cols-[21%_33%_29%_17%] items-center border-b border-[#cacaca] py-2 text-center text-[13px] wrap-anywhere hover:bg-violet-50 data-[selected=true]:bg-[#e5d8ff] sm:text-[15px]">
        <span className="px-1">{row.assetCode}</span>
        <div className="px-1">{row.name}<span className="mt-1 block text-xs text-[#747078]">{row.category}</span></div>
        <span className={'mx-auto rounded-lg px-2 py-2 text-xs whitespace-nowrap sm:min-w-26 sm:text-sm ' + (colors[status] || 'bg-gray-100')}>{labels[status] || status}</span>
        <button type="button" className="rounded-lg py-2 text-violet-700 hover:underline" aria-label={row.name + ' 수정'} disabled={busy}
            onClick={() => onEdit({ id, detail })}>수정</button>
    </li>
}

function ItemPane({ selection, ...props }) {
    const { id, detail } = selection
    const load = useCallback(signal => getItem(id, signal), [id])
    const resource = useResource(id != null && !detail ? load : null)
    if (resource.loading || resource.error) return <aside className="rounded-xl border border-neutral-200 p-4">
        <button onClick={props.onClose} className="text-sm text-violet-700">닫기</button>
        <LoadState resource={resource} name="물품 상세" />
    </aside>
    return <ItemEditor item={detail ?? resource.data} {...props} />
}

export default function AdminItems() {
    const [query, setQuery] = useState('')
    const [status, setStatus] = useState('')
    const [page, setPage] = useState(1)
    const [selection, setSelection] = useState(null)
    const [busy, setBusy] = useState(false)
    const [notice, setNotice] = useState('')
    const load = useCallback(signal => getAdminItems(query, status, signal), [query, status])
    const list = useResource(load)
    const rented = useResource(loadRentedIds)
    const rows = list.data ?? []
    const total = Math.ceil(rows.length / pageSize)
    const current = Math.min(page, total || 1)
    function open(value) {
        if (busy) return
        setNotice('')
        setSelection(value)
    }
    function refresh() {
        list.reload()
        rented.reload()
    }

    return <main className="mx-auto w-[92%] max-w-[1200px] pt-6 pb-14 md:w-[85%] md:pt-[clamp(40px,5vw,70px)]">
        <title>물품 관리 | 빌리지</title>
        <h1 className="sr-only">물품 관리</h1>
        <div className="mb-6 grid gap-3 lg:grid-cols-[minmax(0,1.95fr)_minmax(360px,1fr)] lg:gap-5">
            <AdminSearch placeholder="물품명 또는 일련번호" onSearch={value => { setQuery(value); setPage(1); setNotice('') }} />
            <div className="grid grid-cols-2 gap-3">
                <Dropdown label="물품 상태" options={filters} value={status} onChange={value => { setStatus(value); setPage(1); setNotice('') }}
                    className="w-full" buttonClass="h-11 rounded-[13px] border-[#595959] px-4 md:h-[55px]" />
                <button type="button" className="flex items-center justify-center gap-2 rounded-[13px] bg-[#9868ff] font-semibold text-white hover:bg-[#8652f8] disabled:opacity-50"
                    disabled={busy} onClick={() => open({})}><span className="text-2xl" aria-hidden="true">+</span>물품 등록</button>
            </div>
        </div>
        {notice && <p role="status" className="mb-3 text-sm text-violet-700">{notice}</p>}
        {rented.error && <p role="alert" className="mb-3 text-sm text-[#625975]">
            현재 대여 건을 확인하지 못해 대여 중 표시를 생략했어요.{' '}
            <button type="button" className="text-violet-700 underline underline-offset-4" onClick={rented.reload}>다시 시도</button>
        </p>}
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.95fr)_minmax(360px,1fr)]">
            <section aria-label="등록 물품">
                <div className="grid grid-cols-[21%_33%_29%_17%] rounded-[14px] bg-[#f0f0f0] py-5 text-center text-xs font-medium sm:text-[15px]">
                    <span>일련 번호</span><span>물품명</span><span>상태</span><span>관리</span>
                </div>
                <LoadState resource={list} name="물품 목록" empty={!rows.length && (status || query ? '조건에 맞는 물품이 없어요.' : '아직 등록된 물품이 없어요.')} />
                <ul className="mt-1">
                    {rows.slice((current - 1) * pageSize, current * pageSize).map(row => <ItemRow key={row.itemId}
                        row={row} rented={rented.data?.has(row.itemId)} selected={selection?.id === row.itemId} busy={busy} onEdit={open} />)}
                </ul>
                <Pagination page={current} total={total} change={setPage} label="등록 물품 페이지" />
            </section>
            {selection && <div className="max-lg:row-start-1">
                <ItemPane key={selection.id ?? 'new'} selection={selection} onClose={() => open(null)} busy={busy} setBusy={setBusy}
                    onPartial={refresh} onSaved={message => {
                        setSelection(null)
                        setNotice(message)
                        refresh()
                    }}/>
            </div>}
        </div>
    </main>
}
