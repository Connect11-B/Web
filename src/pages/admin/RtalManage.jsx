import { useCallback, useState } from 'react'
import { getAllRentals, getRentalPage } from '../../api/rentals.js'
import { useResource } from '../../api/useResource.js'
import { overdueDays, shortDate } from '../../utils/dates.js'
import { rentalLabels } from '../../utils/rentalStatus.js'
import Dropdown from '../../component/Dropdown.jsx'
import Pagination from '../../component/Pagination.jsx'
import AdminSearch from '../../component/AdminSearch.jsx'
import LoadState from '../../component/LoadState.jsx'
import RentalStatus from '../../component/RentalStatus.jsx'
import RentalDetails, { RentalActions } from '../../component/RentalDetails.jsx'
import ApplicationDownload from '../../component/ApplicationDownload.jsx'

const filters = { '': '전체 상태', ...rentalLabels, OVERDUE: '연체' }
const pageSize = 5

function Row({ rental, open }) {
    const late = overdueDays(rental)
    const from = shortDate(rental.actualCheckoutAt || rental.desiredPickupDate)
    const until = shortDate(rental.actualReturnAt || rental.expectedReturnDate)
    return <li className="grid grid-cols-2 items-center gap-4 rounded-xl border border-neutral-200 p-4 text-center text-sm wrap-anywhere lg:grid-cols-[13%_13%_14%_15%_25%_20%] lg:gap-0 lg:rounded-none lg:border-x-0 lg:border-t-0 lg:px-0 lg:py-6">
        <div className="text-left lg:text-center"><RentalStatus rental={rental} admin /></div>
        <p className="text-right lg:text-center">{rental.applicantName}
            {rental.studentNumber && <span className="mt-1 block text-xs text-neutral-500">{rental.studentNumber}</span>}
        </p>
        <button type="button" onClick={() => open()} aria-label={rental.itemName + ' 대여 상세'}
            className="rounded-lg px-2 py-1 text-left hover:bg-violet-50 hover:text-violet-700 lg:text-center">
            <span className="block truncate">{rental.itemName}</span>
            <span className="mt-1 block truncate text-xs text-neutral-500">{rental.assetCode}</span>
        </button>
        <div className="text-right lg:text-center">
            {from === until ? from : from + ' ~ ' + until}
            {late > 0 && <p className="text-red-600">{late}일 초과</p>}
        </div>
        <div className="col-span-2 lg:col-span-1"><RentalActions rental={rental} onSelect={open} /></div>
        <div className="col-span-2 lg:col-span-1"><ApplicationDownload id={rental.rentalId} /></div>
    </li>
}

export default function AdminRentals() {
    const [status, setStatus] = useState('')
    const [query, setQuery] = useState('')
    const [page, setPage] = useState(1)
    const [notice, setNotice] = useState('')
    const [selected, setSelected] = useState(null)
    const localFilter = Boolean(query || status === 'OVERDUE')
    const apiPage = localFilter ? 0 : page - 1
    const load = useCallback(async signal => {
        const options = { admin: true, status: status === 'OVERDUE' ? 'RENTED' : status }
        if (!localFilter) return getRentalPage({ ...options, page: apiPage, size: pageSize }, signal)
        const all = await getAllRentals(options, signal)
        const items = all.filter(row => (status !== 'OVERDUE' || overdueDays(row) > 0) &&
            [row.itemName, row.assetCode].some(text => text?.toLowerCase().includes(query.toLowerCase())))
        return { items, totalElements: items.length }
    }, [status, localFilter, apiPage, query])
    const resource = useResource(load)
    const total = Math.ceil((resource.data?.totalElements ?? 0) / pageSize)
    const rows = resource.data?.items ?? []
    const visible = localFilter ? rows.slice((page - 1) * pageSize, page * pageSize) : rows

    function reset() {
        setPage(1)
        setNotice('')
    }

    return <main className="mx-auto w-[92%] max-w-[1200px] pt-6 pb-16 md:w-[85%] md:pt-10">
        <title>대여 관리 | 빌리지</title>
        <h1 className="sr-only">대여 관리</h1>
        <div className="mb-6 flex flex-col gap-3 sm:flex-row">
            <AdminSearch placeholder="물품명을 입력해주세요" showButton onSearch={value => { setQuery(value); reset() }} />
            <Dropdown label="대여 상태" options={filters} value={status} onChange={value => { setStatus(value); reset() }}
                className="w-full sm:w-[23%]" buttonClass="h-11 rounded-[13px] border-[#595959] px-4 md:h-[55px]" />
        </div>
        {notice && <p className="mb-3 text-sm text-violet-700" role="status">{notice}</p>}
        <div className="hidden grid-cols-[13%_13%_14%_15%_25%_20%] rounded-[14px] bg-[#f0f0f0] py-5 text-center text-[15px] font-medium lg:grid">
            <span>상태</span><span>신청자</span><span>물품명</span><span>대여 기간</span><span>처리</span><span>서류 다운로드 받기</span>
        </div>
        <LoadState resource={resource} name="대여 신청 목록" empty={!visible.length && (query || status ? '조건에 맞는 대여 신청이 없어요.' : '아직 대여 신청이 없어요.')} />
        <ul className="grid gap-4 lg:gap-0">
            {visible.map(row => <Row key={row.rentalId} rental={row} open={action => setSelected({ id: row.rentalId, action })} />)}
        </ul>
        <Pagination page={page} total={total} change={setPage} label="대여 관리 페이지" />
        {selected && <RentalDetails id={selected.id} admin initialAction={selected.action} onClose={() => setSelected(null)}
            onSaved={message => {
                setSelected(null)
                setNotice(message)
                if (page > 1 && visible.length === 1 && status) setPage(page - 1)
                resource.reload()
            }} />}
    </main>
}
