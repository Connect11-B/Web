import { useEffect, useMemo, useRef, useState } from 'react'
import { getCategories, getItem, getItems, itemImageUrl } from '../../api/items.js'
import MobileBanner from '../../component/MobileBanner.jsx'
import Pagination from '../../component/Pagination.jsx'
import Dropdown from '../../component/Dropdown.jsx'
import RentalDialog from '../../component/RentalDialog.jsx'
import Footer from '../../component/Footer.jsx'
import art from '../../asset/catalog/banner.png'
import box from '../../asset/catalog/box.png'
import search from '../../asset/catalog/search.png'
import searchWhite from '../../asset/catalog/search-white.png'

const pageSize = 9
const messageClass = 'grid min-h-60 place-content-center gap-4.5 text-center text-[#625975] [&>button]:text-[#7642db] [&>button]:underline'
const filterClass = 'h-9 min-w-23 rounded-[9px] border border-[#dddce1] bg-white px-4 text-sm text-[#58555e] hover:border-[#9263f9] aria-pressed:border-[#9263f9] aria-pressed:bg-[#9263f9] aria-pressed:text-white max-[601px]:min-w-0 max-md:shrink-0 max-md:min-w-13 max-md:h-8 max-md:px-2 max-md:text-xs'
const statuses = { INSPECTION: '점검 중', STOPPED: '운영 중단', RETIRED: '폐기' }

// 같은 검색 결과 안에서만 최근에 조회한 상세 정보를 재사용한다.
const detailTtl = 15_000

function ItemCard({ item, cache }) {
    const [open, setOpen] = useState(false)
    const [detail, setDetail] = useState(() => {
        const cached = cache.get(item.itemId)
        return cached && cached.expiresAt > Date.now() ? cached.data : null
    })
    const [failed, setFailed] = useState(false)
    const [retry, setRetry] = useState(0)

    useEffect(() => {
        if (detail) return
        const controller = new AbortController()
        getItem(item.itemId, controller.signal)
            .then(result => {
                if (controller.signal.aborted) return
                cache.set(item.itemId, { data: result, expiresAt: Date.now() + detailTtl })
                setDetail(result)
            })
            .catch(() => { if (!controller.signal.aborted) setFailed(true) })
        return () => controller.abort()
    }, [item.itemId, retry, cache, detail])

    const available = detail?.isRentable === true && detail.operationStatus === 'ACTIVE'
    const label = statuses[detail?.operationStatus ?? item.operationStatus] ??
        (failed ? '상태 확인 불가' : !detail ? '확인 중' : available ? '대여 가능' : '대여 불가')

    return <article className="rounded-[11px] bg-white shadow-[0_4px_8px_#221c3220,0_1px_4px_#23194009] transition-shadow duration-200 hover:shadow-[0_5px_16px_#45347730]">
        <button className="relative w-full rounded-[inherit] max-md:p-2 max-md:text-[13px] max-md:[&_span]:px-0 max-md:[&_.tag]:px-1.5 max-md:[&_.tag]:text-[10px] p-[clamp(10px,1.05vw,15px)] text-left" aria-haspopup="dialog" onClick={() => {
            if (detail && (cache.get(item.itemId)?.expiresAt ?? 0) <= Date.now()) setDetail(null)
            setOpen(true)
        }}>
            <span className="relative grid aspect-3/2 place-items-center overflow-hidden rounded-lg bg-[#f6f4fb]">
                <img src={box} alt="" className="w-12 opacity-42" />
                {detail?.imageUrl && <img className="absolute inset-0 size-full bg-white object-cover" src={itemImageUrl(detail.imageUrl)} alt="" referrerPolicy="no-referrer"
                    onError={event => { event.currentTarget.hidden = true }} />}
                <span className="tag absolute top-2 left-2 max-w-[calc(100%-16px)] truncate rounded-[5px] bg-[#e9deff] px-[11px] py-0.5 text-[11px] font-medium text-[#6943bc]" title={item.category}>{item.category}</span>
                <span className="tag absolute right-2 bottom-2 rounded-[5px] bg-[#f1eef4] px-[11px] py-0.5 text-[11px] font-medium text-[#53495c] data-[available=true]:bg-[#e1ffd8] data-[available=true]:text-[#24531a]" data-available={available}>{label}</span>
            </span>
            <strong className="mt-[7px] mr-8 ml-[3px] block truncate font-semibold" title={item.name}>{item.name}</strong>
            <span className="mt-[3px] mr-8 ml-[3px] block truncate text-[12px] max-md:text-[10px] text-[#76717c]">자산번호 {item.assetCode}</span>
            <span aria-hidden="true" className="absolute right-[7%] bottom-3.5 grid size-[21px] place-content-center rounded-full border border-[#ceb5ff] bg-[#f7f3ff] text-[#8553ed]">›</span>
        </button>
        {open && <RentalDialog item={item} detail={detail} available={available} label={label}
            failed={failed} onRetry={() => {
                setFailed(false)
                setRetry(value => value + 1)
            }}
            onClose={() => setOpen(false)}
            onSuccess={() => cache.delete(item.itemId)}
        />}
    </article>
}

const sortLabels = { latest: '최신순', oldest: '오래된순', name: '이름순' }

function Results({ query, category, sort, changeSort, page, changePage, reset }) {
    const [items, setItems] = useState(null)
    const [failed, setFailed] = useState(false)
    const [retry, setRetry] = useState(0)
    useEffect(() => {
        const controller = new AbortController()
        getItems(query, category, controller.signal)
            .then(result => { if (!controller.signal.aborted) setItems(result) })
            .catch(() => { if (!controller.signal.aborted) setFailed(true) })
        return () => controller.abort()
    }, [query, category, retry])

    const [cache] = useState(() => new Map())
    const sorted = useMemo(() => items && [...items].sort((a, b) => sort === 'name'
        ? a.name.localeCompare(b.name, 'ko', { numeric: true })
        : sort === 'latest' ? b.itemId - a.itemId : a.itemId - b.itemId), [items, sort])

    if (failed) return <div role="alert" className={messageClass}>
        물품 목록을 불러오지 못했어요.
        <button onClick={() => { setFailed(false); setRetry(value => value + 1) }}>다시 시도</button>
    </div>
    if (!items) return <p role="status" className={messageClass}>물품을 불러오고 있어요…</p>
    if (!items.length) return <div role="status" className={messageClass}>
        {query || category ? <>조건에 맞는 물품이 없어요.<button onClick={reset}>전체 목록 보기</button></> : '아직 등록된 물품이 없어요.'}
    </div>

    return <>
        <p className="sr-only" role="status">검색 결과 {items.length}건, {page}페이지</p>
        <div className="mb-4 flex items-center justify-between md:hidden">
            <span className="text-[13px] font-medium text-[#56525c]">전체 {items.length}개</span>
            <Dropdown options={sortLabels} value={sort} onChange={changeSort} className="w-21" buttonClass="h-8 rounded-lg border-[#dedbe6] px-2" />
        </div>
        <div className="grid grid-cols-2 gap-3 md:gap-6 min-[901px]:grid-cols-3 min-[901px]:gap-x-[5.5%] min-[901px]:gap-y-[clamp(22px,2.6vw,36px)]">
            {sorted.slice((page - 1) * pageSize, page * pageSize).map(item =>
                <ItemCard key={item.itemId} item={item} cache={cache} />)}
        </div>
        <Pagination label="물품 페이지" className="mt-[clamp(44px,7vw,94px)]" page={page} total={Math.ceil(items.length / pageSize)} change={changePage}/>
    </>
}

export default function Myitem() {
    const [categories, setCategories] = useState([])
    const [draft, setDraft] = useState('')
    const [query, setQuery] = useState('')
    const [category, setCategory] = useState('')
    const [sort, setSort] = useState('latest')
    const [page, setPage] = useState(1)
    const [categoryRetry, setCategoryRetry] = useState(0)
    const filters = useRef(null)
    useEffect(() => {
        const controller = new AbortController()
        getCategories(controller.signal)
            .then(data => { if (!controller.signal.aborted) setCategories(data) })
            .catch(() => { if (!controller.signal.aborted) setCategories(null) })
        return () => controller.abort()
    }, [categoryRetry])

    function reset() {
        setQuery('')
        setDraft('')
        setCategory('')
        setPage(1)
    }

    return <>
        <title>물품 목록 | 빌리지</title>
        <main className="min-h-[calc(100dvh-65px)] bg-[#fcfbff] pt-[clamp(20px,2.5vw,34px)] pb-15 text-[#19181b] [&_button:enabled]:cursor-pointer [&_button:focus-visible]:outline-2 [&_button:focus-visible]:outline-offset-3 [&_button:focus-visible]:outline-[#673bc3]">
            <div className="mx-auto w-9/10 max-w-[1200px]">
                <MobileBanner title="물품 목록" description="필요한 물품을 찾고 대여 신청할 수 있어요" icon={box} />
                <section className="hidden md:flex h-[clamp(88px,8.2vw,110px)] items-center gap-[clamp(20px,3.5vw,50px)] overflow-hidden rounded-[10px] bg-[#f5f1ff] px-[3%] max-[601px]:gap-3.5 max-[601px]:pl-[6%]">
                    <img src={box} alt="" className="w-[clamp(36px,3.8vw,48px)] drop-shadow-[0_2px_9px_#9868ff70]" />
                    <div><h1 className="text-[clamp(18px,1.65vw,22px)] leading-[1.3] font-bold">물품 목록</h1><p className="text-[13px] text-[#56525c] max-[601px]:text-xs">필요한 물품을 찾고 대여 신청할 수 있어요</p></div>
                    <img className="ml-auto h-full max-[601px]:hidden" src={art} alt=""/>
                </section>
                <div className="mt-[clamp(20px,2.3vw,32px)] flex scroll-mt-4 justify-between gap-2.5 max-[601px]:gap-1.5" ref={filters}>
                    <form className="flex w-[65%] min-w-0 gap-2.5 max-[901px]:flex-1 max-[601px]:gap-1.5" role="search" onSubmit={event => {
                        event.preventDefault()
                        setQuery(draft.trim())
                        setPage(1)
                    }}>
                        <label className="flex min-w-0 flex-1 items-center gap-2.5 rounded-[9px] border border-[#cbb2ff] bg-white px-3 text-[#9263f9] focus-within:border-[#9263f9] focus-within:ring-2 focus-within:ring-[#ede4ff] max-[601px]:gap-1 max-[601px]:px-[7px]">
                            <img src={search} alt="" className="size-5 shrink-0" />
                            <input className="w-full min-w-0 text-[13px] text-[#222] outline-none max-[601px]:text-xs" aria-label="물품명" type="search" maxLength={100}
                            placeholder="물품명으로 검색하세요" value={draft} onChange={e => setDraft(e.target.value)} /></label>
                        <button className="grid h-10 w-[50px] place-items-center rounded-[9px] bg-[#9263f9] text-white hover:bg-[#7e48ee] max-[601px]:w-10" aria-label="검색">
                            <img src={searchWhite} alt="" className="size-6" />
                        </button>
                    </form>
                    <Dropdown options={sortLabels} className="hidden w-[122px] md:block" value={sort} onChange={value => {
                        setSort(value)
                        setPage(1)
                    }} />
                </div>
                <div className="mt-[clamp(20px,2.3vw,32px)] mb-[clamp(28px,3.8vw,50px)] flex flex-wrap gap-2 max-md:my-4 max-md:flex-nowrap max-md:gap-1.5 max-md:overflow-x-auto" role="group" aria-label="카테고리">
                    {['', ...(categories ?? [])].map(value => <button className={filterClass} key={value} aria-pressed={value === category}
                        onClick={() => { setCategory(value); setPage(1) }}>{value || '전체'}</button>)}
                    {!categories && <button className={filterClass} onClick={() => setCategoryRetry(n => n + 1)}>카테고리 다시 불러오기</button>}
                </div>
                <Results changeSort={value => { setSort(value); setPage(1) }} key={JSON.stringify([query, category])} query={query} category={category} sort={sort}
                    page={page} reset={reset} changePage={next => {
                        setPage(next)
                        filters.current.scrollIntoView({ block: 'start' })
                    }} />
            </div>
        </main>
        <Footer/>
    </>
}
