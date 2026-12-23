import { useContext, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { AuthContext } from '../api/AuthContext.js'
import { itemImageUrl } from '../api/items.js'
import { applyRental } from '../api/rentals.js'
import box from '../asset/catalog/box.png'

const field = 'mt-1 block h-10 w-full min-w-0 rounded-[9px] border border-[#c9afff] px-3 text-xs outline-none placeholder:text-[#aaa] focus:border-[#9263f9] focus:ring-2 focus:ring-violet-100'

function Signature({ canvas, signed, setSigned }) {
    function draw(event) {
        const pad = canvas.current
        if (!pad.hasPointerCapture(event.pointerId)) return
        const rect = pad.getBoundingClientRect()
        const x = (event.clientX - rect.left) * pad.width / rect.width
        const y = (event.clientY - rect.top) * pad.height / rect.height
        const pen = pad.getContext('2d')
        if (event.type === 'pointerdown') {
            pen.beginPath()
            pen.moveTo(x, y)
            return
        }
        pen.lineWidth = 5
        pen.lineCap = 'round'
        pen.lineTo(x, y)
        pen.stroke()
        pen.beginPath()
        pen.moveTo(x, y)
        setSigned(true)
    }

    return <div>
        <div className="flex justify-between">
            서명
            {signed && <button type="button" className="text-xs text-violet-700" onClick={() => {
                const pad = canvas.current
                pad.getContext('2d').clearRect(0, 0, pad.width, pad.height)
                setSigned(false)
            }}>다시 쓰기</button>}
        </div>
        <div className="relative mt-1 overflow-hidden rounded-[9px] border border-[#c9afff] bg-[#f5f5f5]">
            {!signed && <span className="pointer-events-none absolute inset-0 grid place-items-center text-3xl" aria-hidden="true">✎</span>}
            <canvas ref={canvas} width="900" height="315" aria-label="마우스나 손가락으로 서명"
                className="block w-full touch-none cursor-crosshair"
                onPointerDown={event => {
                    if (!event.isPrimary || event.button !== 0) return
                    event.currentTarget.setPointerCapture(event.pointerId)
                    draw(event)
                }} onPointerMove={event => { if (event.isPrimary && event.buttons) draw(event) }} />
        </div>
    </div>
}

export default function RentalDialog({ item, detail, available, label, failed, onRetry, onClose, onSuccess }) {
    const { user } = useContext(AuthContext)
    const dialog = useRef(null)
    const canvas = useRef(null)
    const [applying, setApplying] = useState(false)
    const [signed, setSigned] = useState(false)
    const [pending, setPending] = useState(false)
    const [done, setDone] = useState(false)
    const [error, setError] = useState('')
    const today = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Seoul' })

    useEffect(() => {
        const modal = dialog.current
        modal.showModal()
        const overflow = document.body.style.overflow
        document.body.style.overflow = 'hidden'
        return () => {
            modal.close()
            document.body.style.overflow = overflow
        }
    }, [])

    async function submit(event) {
        event.preventDefault()
        if (!available || pending || done) return
        const form = new FormData(event.currentTarget)
        const purpose = form.get('purpose').trim()
        if (!purpose) return setError('대여 사유를 입력해 주세요.')
        if (!signed) return setError('서명을 작성해 주세요.')
        form.set('purpose', purpose)
        form.set('itemId', item.itemId)
        form.set('desiredPickupDate', today)
        setPending(true)
        setError('')
        try {
            await applyRental(form, canvas.current)
            setDone(true)
            onSuccess()
        } catch (err) {
            setError(err.response?.data?.message || '신청 결과를 확인하지 못했어요. 내 대여 현황을 확인해 주세요.')
        } finally {
            setPending(false)
        }
    }

    return <dialog ref={dialog} aria-label="물품 대여" onCancel={event => {
        event.preventDefault()
        if (!pending) onClose()
    }} className="m-auto max-md:h-dvh max-md:max-h-dvh max-md:w-screen max-md:max-w-full max-md:rounded-none max-md:bg-[#fcfbff] max-h-[92dvh] w-[94vw] max-w-[920px] overflow-y-auto overscroll-contain rounded-[10px] bg-white pb-8 text-[#171717] shadow-xl backdrop:bg-black/35">
        <header className="sticky top-0 z-10 flex items-center justify-between bg-white px-5 pt-2">
            <button type="button" className="text-sm text-violet-700 md:hidden" disabled={pending}
                onClick={() => { if (!applying || done) onClose(); else setApplying(false); dialog.current.scrollTop = 0 }}>
                {applying && !done ? <><span aria-hidden="true" className="text-xl text-[#171717]">←</span><span className="sr-only">상세로 돌아가기</span></> : '← 목록'}
            </button>
            <h2 className="text-lg font-medium">물품 대여</h2>
            <button type="button" aria-label="닫기" disabled={pending} onClick={onClose} className="size-9 text-[34px] leading-none hover:text-violet-600">×</button>
        </header>
        <div className="grid gap-6 px-5 wrap-anywhere md:grid-cols-[1fr_1.07fr] md:gap-5 md:px-[5.5%]">
            <section className={applying || done ? "max-md:hidden md:pt-6" : "pt-2 md:pt-6"}>
                <div className="relative grid aspect-[383/281] place-items-center overflow-hidden rounded-[10px] bg-[#f6f4fb]">
                    <img src={box} alt="" className="w-14 opacity-50" />
                    {detail?.imageUrl && <img className="absolute inset-0 size-full bg-white object-cover" src={itemImageUrl(detail.imageUrl)} alt={item.name}
                        referrerPolicy="no-referrer" onError={event => { event.currentTarget.hidden = true }} />}
                </div>
                <div className="mt-6 flex justify-between text-[11px]">
                    <span className="rounded bg-[#e9deff] px-3 py-0.5 text-[#6943bc]">{item.category}</span>
                    <span data-available={available} className="rounded bg-gray-100 px-3 py-0.5 data-[available=true]:bg-[#e1ffd8]">{label}</span>
                </div>
                <div className="mt-2 flex items-center justify-between gap-3">
                    <h3 className="text-xl font-medium">{item.name}</h3>
                    {!pending && <Link className="shrink-0 text-sm text-violet-700 underline" to="/inquiries" state={{ itemId: item.itemId }}>문의하기</Link>}
                </div>
                <p className="mt-1 text-xs text-gray-600">{detail?.storageLocation && detail.storageLocation + ' · '}자산번호 {item.assetCode}</p>
                {detail?.description && <p className="mt-3 text-sm whitespace-pre-wrap">{detail.description}</p>}
                <h3 className="mt-6 text-lg"><span className="mr-2 font-bold text-violet-600">!</span>주의사항</h3>
                <ul className="mt-3 list-inside list-disc space-y-3 text-xs">
                    <li>대여 후 정해진 기간 내에 반납해 주세요.</li>
                    <li>학생의 부주의로 파손 또는 분실 시 전액 본인 부담</li>
                    <li>모두가 사용하는 물품이므로 깨끗이 사용 바랍니다.</li>
                </ul>
                <div className="sticky bottom-0 mt-5 bg-white py-3 md:hidden">
                    {failed ? <button className="text-violet-700" onClick={onRetry}>상세 정보 다시 시도</button> :
                        <button type="button" disabled={!available} onClick={() => { setApplying(true); dialog.current.scrollTop = 0 }}
                            className="h-12 w-full rounded-xl bg-[#9868ff] font-bold text-white disabled:bg-gray-400">{available ? '대여 신청하기' : label}</button>}
                </div>
            </section>
            <section className={'min-w-0 ' + (applying || done ? '' : 'max-md:hidden')}>
                <div className="mb-5 flex min-w-0 items-center gap-3 rounded-[10px] bg-white p-2.5 shadow-[0_1px_6px_#23194014] md:hidden">
                    <span className="relative grid size-14 shrink-0 place-items-center overflow-hidden rounded-lg bg-[#f6f4fb]">
                        <img src={box} alt="" className="w-7 opacity-50" />
                        {detail?.imageUrl && <img className="absolute inset-0 size-full bg-white object-cover" src={itemImageUrl(detail.imageUrl)} alt=""
                            referrerPolicy="no-referrer" onError={event => { event.currentTarget.hidden = true }} />}
                    </span>
                    <div className="min-w-0">
                        <div className="flex min-w-0 gap-1 text-[10px]">
                            <span className="truncate rounded bg-[#e9deff] px-2 py-0.5 text-[#6943bc]">{item.category}</span>
                            <span data-available={available} className="shrink-0 rounded bg-gray-100 px-2 py-0.5 data-[available=true]:bg-[#e1ffd8]">{label}</span>
                        </div>
                        <p className="mt-1 truncate text-sm font-semibold">{item.name}</p>
                        <p className="truncate text-[11px] text-gray-600">자산번호 {item.assetCode}</p>
                    </div>
                </div>
                <h3 className="mb-1 text-lg max-md:mb-3 max-md:font-semibold">신청<span className="md:hidden"> 정보</span></h3>
                {done ? <p role="status" className="rounded-lg bg-violet-50 p-6">대여 신청이 완료됐어요.</p>
                    : failed ? <button onClick={onRetry} className="text-violet-700">상세 정보 다시 시도</button>
                    : !available ? <p role="status">{detail ? '현재 대여할 수 없는 물품이에요.' : '물품 정보를 확인하고 있어요…'}</p>
                    : <form onSubmit={submit} className="text-sm md:rounded-[10px] md:border md:border-[#eee] md:bg-white md:px-[10%] md:pt-6 md:pb-4">
                        <fieldset disabled={pending} className="grid min-w-0 gap-4 disabled:pointer-events-none">
                            <label>학번
                                <input readOnly value={user?.studentNumber ?? ''} placeholder="학번 정보 없음" className={field} />
                            </label>
                            <label className="min-w-0">반납 예정일
                                <input required name="expectedReturnDate" type="date" min={today} className={field} />
                                <span className="mt-1 block text-xs text-gray-600">수령일은 신청 당일로 자동 지정돼요.</span>
                            </label>
                            <label>대여 물품<input readOnly value={item.name} className={field} /></label>
                            <label>대여 사유<textarea name="purpose" required maxLength={500} rows={3} placeholder="대여 사유를 작성해 주세요." className={field + ' h-auto resize-none py-2.5'} /></label>
                            <Signature canvas={canvas} signed={signed} setSigned={setSigned} />
                            {error && <p role="alert" className="text-red-600">{error}</p>}
                            <div className="max-md:sticky max-md:bottom-0 max-md:bg-[#fcfbff] max-md:py-3">
                                <button className="mx-auto block h-10 w-[85%] rounded-md bg-[#9263f9] text-white hover:bg-violet-600 disabled:opacity-60 max-md:h-12 max-md:w-full max-md:rounded-xl max-md:font-bold">{pending ? '신청 중…' : '대여 신청하기'}</button>
                            </div>
                        </fieldset>
                    </form>}
            </section>
        </div>
    </dialog>
}
