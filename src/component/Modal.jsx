import { useEffect, useId, useRef } from 'react'
import close from '../asset/ui/close.png'

export default function Modal({ title, children, onClose, busy = false, wide = false }) {
    const ref = useRef(null)
    const heading = useId()
    useEffect(() => {
        const dialog = ref.current
        const previous = document.body.style.overflow
        dialog.showModal()
        document.body.style.overflow = 'hidden'
        return () => {
            dialog.close()
            document.body.style.overflow = previous
        }
    }, [])

    return <dialog ref={ref} aria-labelledby={heading} onCancel={event => {
        event.preventDefault()
        if (!busy) onClose()
    }} className={'m-auto max-h-[90dvh] w-[92vw] overflow-y-auto overscroll-contain rounded-2xl bg-white p-5 text-sm text-neutral-900 shadow-2xl backdrop:bg-black/35 sm:p-7 ' + (wide ? 'max-w-2xl' : 'max-w-md')}>
        <div className="mb-5 flex items-center justify-between gap-3">
            <h2 id={heading} className="text-lg font-semibold">{title}</h2>
            <button type="button" aria-label="닫기" className="grid size-8 place-items-center rounded hover:bg-violet-50" disabled={busy} onClick={onClose}>
                <img src={close} alt="" className="w-4" />
            </button>
        </div>
        {children}
    </dialog>
}
