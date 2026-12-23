import { useEffect, useRef, useState } from 'react'
import { changeItemStatus, createItem, getCategories, itemImageUrl, updateItem, uploadImage } from '../api/items.js'
import { apiMessage } from '../api/response.js'
import { useResource } from '../api/useResource.js'
import { operationLabels } from '../utils/items.js'
import Dropdown from './Dropdown.jsx'
import LoadState from './LoadState.jsx'
import { primary, secondary } from './controls.js'
import upload from '../asset/ui/upload.png'
import close from '../asset/ui/close.png'

const row = 'grid min-w-0 grid-cols-[74px_1fr] items-center gap-2 text-[13px]'
const input = 'w-full min-w-0 rounded-md border border-[#d9d9d9] bg-white px-2.5 py-2 text-sm outline-none focus:border-[#9868ff] read-only:bg-neutral-50 read-only:text-neutral-500'
const buttonClass = 'h-9 rounded-md border-[#d9d9d9] px-2.5'

function ImageInput({ src, onChange, setError }) {
    const [preview, setPreview] = useState('')
    useEffect(() => () => { if (preview) URL.revokeObjectURL(preview) }, [preview])
    function select(file) {
        if (!file) return
        if (!['image/png', 'image/jpeg'].includes(file.type)) {
            setError('JPEG, PNG 이미지를 선택해 주세요.')
            return
        }
        setError('')
        setPreview(URL.createObjectURL(file))
        onChange(file)
    }
    return <div className="relative">
        <label className="relative grid h-30 cursor-pointer place-items-center overflow-hidden rounded-[10px] bg-[#f0f0f0] text-center focus-within:ring-2 focus-within:ring-violet-400"
            onDragOver={event => event.preventDefault()}
            onDrop={event => { event.preventDefault(); select(event.dataTransfer.files[0]) }}>
            <input type="file" aria-label="물품 사진" accept="image/jpeg,image/png" className="sr-only"
                onChange={event => { select(event.target.files?.[0]); event.target.value = '' }} />
            {preview || src ? <>
                <img src={preview || src} className="absolute size-full object-contain" alt="물품 사진 미리보기" />
                <span className="absolute right-2 bottom-2 rounded-md bg-white/95 px-2 py-1 text-xs">사진 변경</span>
            </> : <span className="grid justify-items-center gap-2 text-xs text-neutral-700">
                <img src={upload} className="size-9" alt="" />JPEG, PNG 파일을<br />추가해 주세요.
            </span>}
        </label>
        {preview && <button type="button" className="mt-1 text-xs text-violet-700" onClick={() => { setPreview(''); onChange(null) }}>사진 선택 취소</button>}
    </div>
}

export default function ItemEditor({ item, onClose, onSaved, onPartial, busy, setBusy }) {
    const categories = useResource(item ? null : getCategories)
    const [category, setCategory] = useState(item?.category ?? '')
    const [status, setStatus] = useState(item?.operationStatus ?? 'ACTIVE')
    const [photo, setPhoto] = useState(null)
    const [uploaded, setUploaded] = useState(null)
    const [statusOnlyId, setStatusOnlyId] = useState(null)
    const [error, setError] = useState('')
    const heading = useRef(null)
    const statusChanged = status !== (item?.operationStatus ?? 'ACTIVE')
    const choices = Object.fromEntries((categories.data ?? []).map(value => [value, value]))

    useEffect(() => {
        heading.current.focus({ preventScroll: true })
        if (window.matchMedia('(max-width: 1023px)').matches) heading.current.scrollIntoView({ block: 'start' })
    }, [])

    async function submit(event) {
        event.preventDefault()
        if (busy) return
        const form = new FormData(event.currentTarget)
        const name = form.get('name')?.trim()
        const assetCode = form.get('assetCode')?.trim()
        const storageLocation = form.get('storageLocation')?.trim()
        const description = form.get('description')?.trim()
        const reason = form.get('reason')?.trim()
        if (statusOnlyId == null && (!name || !assetCode || !category || !storageLocation)) {
            return setError('물품명, 관리번호, 분류, 보관 위치를 확인해 주세요.')
        }
        if (statusChanged && !reason) return setError('상태 변경 사유를 입력해 주세요.')
        setBusy(true)
        setError('')
        let savedId = statusOnlyId
        try {
            if (savedId == null) {
                let imageUrl = uploaded
                if (photo && !imageUrl) {
                    imageUrl = await uploadImage(photo)
                    setUploaded(imageUrl)
                }
                const values = { name, storageLocation, description }
                if (imageUrl) values.imageUrl = imageUrl

                if (item) {
                    const changes = Object.fromEntries(Object.entries(values).filter(([key, value]) => value !== (item[key] ?? '')))
                    if (Object.keys(changes).length) await updateItem(item.itemId, changes)
                    savedId = item.itemId
                } else {
                    const created = await createItem({ assetCode, category, ...values })
                    savedId = created.itemId
                }
            }
            if (statusChanged) await changeItemStatus(savedId, status, reason)
            onSaved(item ? '물품 정보를 수정했어요.' : '물품을 등록했어요.')
        } catch (err) {
            if (savedId != null) {
                // 등록 성공 후 상태만 실패한 경우 물품을 다시 만들지 않는다.
                setStatusOnlyId(savedId)
                onPartial()
                setError('물품은 저장됐지만 상태를 변경하지 못했어요. ' + apiMessage(err, '상태만 다시 저장해 주세요.'))
            } else {
                setError(apiMessage(err, '물품을 저장하지 못했어요. 목록을 확인하고 다시 시도해 주세요.'))
            }
        } finally {
            setBusy(false)
        }
    }

    return <aside className="rounded-[10px] border border-[#ceccd2] bg-white p-5 lg:p-6" aria-labelledby="item-heading">
        <div className="mb-5 flex items-center justify-between">
            <h2 id="item-heading" className="scroll-mt-5 text-[22px] font-medium outline-none" tabIndex={-1} ref={heading}>물품{item ? '수정' : '등록'}</h2>
            <button type="button" className="grid size-8 place-items-center" aria-label="편집 닫기" onClick={onClose} disabled={busy}>
                <img src={close} className="w-[18px]" alt="" />
            </button>
        </div>
        <form onSubmit={submit}>
            <fieldset disabled={busy || statusOnlyId != null} className="grid min-w-0 gap-2.5 disabled:pointer-events-none disabled:opacity-60">
                <ImageInput src={itemImageUrl(item?.imageUrl)} onChange={file => { setPhoto(file); setUploaded(null) }} setError={setError} />
                <label className={row + ' mt-3'}>물품명<input name="name" defaultValue={item?.name} className={input} required maxLength={100} /></label>
                <label className={row}>관리번호<input name="assetCode" defaultValue={item?.assetCode} className={input} required readOnly={Boolean(item)} maxLength={255} /></label>
                <div className={row}><span>분류</span>
                    {item ? <input aria-label="분류" value={category} readOnly className={input} /> :
                        <Dropdown options={{ '': '분류 선택', ...choices }} label="분류" value={category}
                            onChange={setCategory} className="w-full" buttonClass={buttonClass} />}
                </div>
                {!item && <LoadState resource={categories} name="분류" compact empty={categories.data?.length === 0 && '등록된 분류가 없어요.'} />}
                <label className={row}>보관 위치<input name="storageLocation" defaultValue={item?.storageLocation} className={input} required maxLength={255} /></label>
                <label className={row}>설명<textarea name="description" defaultValue={item?.description} className={input} rows={2} maxLength={2000} /></label>
                <div className={row}><span>관리 상태</span>
                    <Dropdown label="관리 상태" options={operationLabels} value={status} onChange={setStatus} className="w-full" buttonClass={buttonClass} />
                </div>
            </fieldset>
            {statusChanged && <label className={row + ' mt-2.5'}>변경 사유<input name="reason" required disabled={busy} maxLength={500} className={input} /></label>}
            {error && <p role="alert" className="mt-3 text-sm text-red-600">{error}</p>}
            <div className="mt-6 grid grid-cols-2 gap-4">
                <button type="button" className={secondary} onClick={onClose} disabled={busy}>취소</button>
                <button className={primary} disabled={busy}>{busy ? '저장 중…' : statusOnlyId != null ? '상태 재시도' : item ? '저장' : '추가'}</button>
            </div>
        </form>
    </aside>
}
