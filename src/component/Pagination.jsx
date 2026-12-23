export default function Pagination({ page, total, change, label = '목록 페이지', className = 'mt-8' }) {
    if (total < 2) return null
    const start = Math.max(2, Math.min(page - 1, total - 3))
    const middle = Array.from({ length: Math.min(3, total - 2) }, (_, i) => start + i)
    const numbers = [1, ...middle, total]
    return <nav aria-label={label} className={className + ' flex items-center justify-center gap-3.5 max-[601px]:gap-[3px] [&_button]:size-8 [&_button]:rounded-full [&_button]:leading-none [&>button]:text-2xl [&_button:disabled]:text-[#a9a6ad]'}>
        <button disabled={page === 1} aria-label="이전 페이지" onClick={() => change(page - 1)}>‹</button>
        {numbers.map((number, index) => <span key={number} className="flex items-center gap-3.5 max-[601px]:gap-[3px]">
            {number - numbers[index - 1] > 1 && <span aria-hidden="true">…</span>}
            <button className="aria-[current=page]:bg-[#9263f9] aria-[current=page]:text-white" aria-current={page === number ? 'page' : undefined} onClick={() => change(number)}>{number}</button>
        </span>)}
        <button disabled={page === total} aria-label="다음 페이지" onClick={() => change(page + 1)}>›</button>
    </nav>
}
