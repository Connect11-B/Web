import { useCallback, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { getAllRentals } from '../../api/rentals.js'
import { getItem, itemImageUrl } from '../../api/items.js'
import { useResource } from '../../api/useResource.js'
import { fullDate, overdueDays } from '../../utils/dates.js'
import MobileBanner from '../../component/MobileBanner.jsx'
import Dropdown from '../../component/Dropdown.jsx'
import LoadState from '../../component/LoadState.jsx'
import Footer from '../../component/Footer.jsx'
import Pagination from '../../component/Pagination.jsx'
import RentalDetails from '../../component/RentalDetails.jsx'
import RentalStatus from '../../component/RentalStatus.jsx'
import clipboard from '../../asset/ui/clipboard.png'
import next from '../../asset/ui/next.png'
import box from '../../asset/catalog/box.png'

const pageSize = 6
const sorts = { latest: '최신순', oldest: '오래된순', due: '반납일순' }
const loadRentals = signal => getAllRentals({}, signal)

function RentalItem({ rental, showDetails }) {
    const { itemId, itemName, rentalId, status } = rental
    const getDetails = useCallback(signal => getItem(itemId, signal), [itemId])
    const { data: item } = useResource(itemId ? getDetails : null)
    const late = overdueDays(rental)
    const start = rental.actualCheckoutAt || rental.desiredPickupDate

    return <li className="grid grid-cols-[1fr_auto_auto] items-center gap-3 rounded-2xl bg-white p-4 shadow-[0_2px_8px_#291d4918] md:grid-cols-[30%_17%_17%_13%_18%_5%] md:gap-0 md:rounded-none md:px-[2%] md:py-4 md:shadow-none">
        <button type="button" className="flex min-w-0 items-center gap-3 text-left md:gap-4" onClick={showDetails} aria-label={itemName + ' 대여 상세'}>
            <span className="relative grid h-[60px] w-[72px] shrink-0 place-items-center overflow-hidden rounded-[10px] bg-[#f6f4fb] lg:h-[76px] lg:w-[104px]">
                <img src={box} alt="" className="size-7 opacity-50"/>
                {item?.imageUrl && <img src={itemImageUrl(item.imageUrl)} className="absolute inset-0 size-full bg-white object-cover" alt=""
                    referrerPolicy="no-referrer" onError={event => { event.currentTarget.hidden = true }} />}
            </span>
            <span className="min-w-0 pr-1">
                <strong className="block truncate text-[15px] font-semibold md:text-sm">{itemName}</strong>
                <span className="mt-1 block truncate text-xs text-[#77737d]">{item?.category || rental.assetCode}</span>
            </span>
        </button>
        <div className="col-span-3 row-start-2 grid gap-1 rounded-xl bg-[#f7f7fa] px-3.5 py-3 text-[13px] md:contents md:text-center">
            <p className="flex justify-between md:block">
                <span className="text-gray-500 md:hidden">대여일</span>
                {fullDate(start)}
            </p>
            <p className="flex justify-between md:block">
                <span className="text-gray-500 md:hidden">반납 예정일</span>
                <span>{fullDate(rental.expectedReturnDate)}
                    {late > 0 && <strong className="ml-1 font-medium text-red-600 md:ml-0 md:block">{late}일 초과</strong>}
                </span>
            </p>
        </div>
        <div className="text-center"><RentalStatus rental={rental} /></div>
        <div className="col-span-3 row-start-3 text-center empty:hidden md:col-span-1 md:row-auto md:empty:block">
            {status === 'RENTED' && <Link to="/inquiries" state={{ rentalId, itemId, extension: true }}
                className="block rounded-[10px] border border-[#9868ff] px-1 py-2.5 text-sm font-medium text-[#7746e4] hover:bg-violet-50 md:inline-block md:px-3 md:py-1 md:text-xs lg:px-5">
                반납 연장 요청
            </Link>}
        </div>
        <button type="button" className="grid h-9 place-items-center rounded-md hover:bg-violet-50" onClick={showDetails} aria-label={itemName + ' 자세히 보기'}>
            <img src={next} alt="" className="size-4 md:size-5" />
        </button>
    </li>
}

export default function Rentals() {
    const rentals = useResource(loadRentals)
    const [current, setCurrent] = useState(true)
    const [sort, setSort] = useState('latest')
    const [page, setPage] = useState(1)
    const [selected, setSelected] = useState(null)
    const [notice, setNotice] = useState('')
    const rows = useMemo(() => (rentals.data ?? [])
        .filter(row => (row.status === 'RENTED') === current)
        .sort((a, b) => {
            if (sort === 'due') return (a.expectedReturnDate || '9999').localeCompare(b.expectedReturnDate || '9999')
            const byDate = (a.createdAt || '').localeCompare(b.createdAt || '') || a.rentalId - b.rentalId
            return sort === 'latest' ? -byDate : byDate
        }), [rentals.data, current, sort])
    const total = Math.ceil(rows.length / pageSize)
    const activePage = Math.min(page, total || 1)

    return <>
        <title>내 대여 현황 | 빌리지</title>
        <main className="min-h-[calc(100dvh-138px)] bg-[#fcfbff] pt-4 pb-7 text-[#1a1920] md:min-h-[calc(100dvh-250px)] md:pt-9 md:pb-10">
            <div className="mx-auto w-9/10 max-w-[1200px]">
                <MobileBanner title="나의 대여 현황" icon={clipboard} description="현재 대여 중인 물품과 대여 내역을 확인할 수 있어요" />
                <div className="mb-4 flex items-center justify-between gap-1 md:mb-8">
                    <div className="flex gap-1.5 sm:gap-2" role="group" aria-label="대여 구분">
                        {['대여 중인 물품', '그 외 물품'].map((label, i) =>
                            <button key={label} aria-pressed={current === (i === 0)}
                                className="h-8 rounded-lg border border-[#dedbe6] bg-white px-2.5 text-[13px] font-medium whitespace-nowrap text-[#595661] aria-pressed:border-[#9868ff] aria-pressed:bg-[#9868ff] aria-pressed:text-white max-[365px]:px-1.5 max-[365px]:text-xs sm:h-9 sm:px-6 sm:text-sm"
                                onClick={() => { setCurrent(i === 0); setPage(1); setNotice('') }}>{label}</button>)}
                    </div>
                    <Dropdown value={sort} options={sorts} onChange={v => { setSort(v); setPage(1) }}
                        className="w-20 sm:w-[122px]" buttonClass="h-8 rounded-lg border-[#dedbe6] px-2 sm:h-10 sm:px-4" />
                </div>
                {notice && <p className="mb-4 text-sm text-violet-700" role="status">{notice}</p>}
                <div className="md:overflow-hidden md:rounded-[18px] md:bg-white md:shadow-[0_4px_10px_#44247a17]">
                    <div aria-hidden="true" className="hidden grid-cols-[30%_17%_17%_13%_18%_5%] bg-[#f8f8fa] px-[2%] py-5 text-center text-sm font-medium text-neutral-600 md:grid">
                        <span>물품명</span><span>대여일</span><span>반납 예정일</span><span>상태</span>{current && <span>관리</span>}
                    </div>
                    <LoadState resource={rentals} name="대여 내역" empty={!rows.length && (current ? '대여 중인 물품이 없어요.' : '다른 대여 내역이 없어요.')} />
                    {rows.length > 0 && <ul className="grid gap-4 md:gap-0 md:py-2">
                        {rows.slice((activePage - 1) * pageSize, activePage * pageSize).map(row =>
                            <RentalItem key={row.rentalId} rental={row} showDetails={() => setSelected(row.rentalId)} />)}
                    </ul>}
                </div>
                <Pagination page={activePage} total={total} change={setPage} label="내 대여 현황 페이지" />
            </div>
            {selected != null && <RentalDetails id={selected} onClose={() => setSelected(null)} onSaved={message => {
                setSelected(null)
                setNotice(message)
                rentals.reload()
            }} />}
        </main>
        <Footer />
    </>
}
