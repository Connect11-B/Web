import { useEffect, useRef, useState } from 'react'

export default function Dropdown({ label = '정렬', options, value, onChange, disabled = false,
    className = 'w-[122px] max-sm:w-24', buttonClass = 'h-10 rounded-[9px] border-[#dddce1] px-4 shadow-sm max-sm:px-2' }) {
    const root = useRef(null)
    const trigger = useRef(null)
    const [open, setOpen] = useState(false)

    useEffect(() => {
        if (!open) return
        function closeOutside(event) {
            if (!root.current?.contains(event.target)) setOpen(false)
        }
        document.addEventListener('pointerdown', closeOutside)
        return () => document.removeEventListener('pointerdown', closeOutside)
    }, [open])

    function close() {
        setOpen(false)
        trigger.current.focus()
    }

    function navigate(event) {
        if (event.key === 'Escape' && open) {
            event.preventDefault()
            event.stopPropagation()
            close()
        }
        if (!['ArrowDown', 'ArrowUp'].includes(event.key)) return
        event.preventDefault()
        const direction = event.key === 'ArrowDown' ? 1 : -1
        setOpen(true)
        requestAnimationFrame(() => {
            const buttons = Array.from(root.current?.querySelectorAll('[aria-pressed]') ?? [])
            const index = buttons.indexOf(document.activeElement)
            const next = index === -1 ? (direction > 0 ? 0 : buttons.length - 1) : (index + direction + buttons.length) % buttons.length
            buttons[next]?.focus()
        })
    }

    return <div ref={root} className={'relative min-w-0 shrink-0 text-sm text-[#383541] max-sm:text-xs ' + className}
        onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false) }}
        onKeyDown={navigate}>
        <button type="button" ref={trigger} disabled={disabled} aria-expanded={open} aria-label={label + ' ' + (options[value] || label)}
            onClick={() => setOpen(!open)}
            className={'group flex w-full items-center justify-between gap-2 border bg-white aria-expanded:border-[#9263f9] disabled:bg-gray-50 ' + buttonClass}>
            <span className="truncate">{options[value] || label}</span>
            <span aria-hidden="true" className="size-2 shrink-0 -translate-y-0.5 rotate-45 border-r border-b transition-transform group-aria-expanded:translate-y-0.5 group-aria-expanded:rotate-225" />
        </button>
        {open && <div className="absolute top-full right-0 z-20 mt-1.5 max-h-56 w-full min-w-27 overflow-y-auto rounded-[10px] border border-[#e7e3ef] bg-white p-1 shadow-lg" role="group" aria-label={label}>
            {Object.entries(options).map(([key, text]) =>
                <button key={key} type="button" aria-pressed={String(value) === key}
                    className="flex min-h-9 w-full items-center justify-between gap-1 rounded-md px-2 py-1 text-left wrap-anywhere hover:bg-violet-50 aria-pressed:bg-[#f3edff] aria-pressed:font-semibold aria-pressed:text-[#7642db]"
                    onClick={() => { close(); onChange(key) }}>
                    {text}{String(value) === key && <span aria-hidden="true">✓</span>}
                </button>)}
        </div>}
    </div>
}
