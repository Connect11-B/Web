import search from '../asset/ui/searchAdmin.png'
import { primary } from './controls.js'

export default function AdminSearch({ placeholder, onSearch, showButton = false }) {
    return <form role="search" className="flex min-w-0 flex-1 gap-3" onSubmit={event => {
        event.preventDefault()
        onSearch(new FormData(event.currentTarget).get('query').trim())
    }}>
        <div className="flex min-w-0 flex-1 items-center gap-2 rounded-[13px] border-[1.5px] border-[#9868ff] bg-white px-3 focus-within:ring-2 focus-within:ring-violet-100">
            <button type="submit" aria-label="검색" className="grid size-8 shrink-0 place-items-center" tabIndex={showButton ? -1 : 0}>
                <img src={search} className="size-8" alt="" />
            </button>
            <input type="search" name="query" className="h-11 w-full min-w-0 text-sm outline-none md:h-[52px]" placeholder={placeholder}
                aria-label={placeholder} maxLength={100} onChange={event => { if (!event.target.value) onSearch('') }} />
        </div>
        {showButton && <button className={primary + ' min-w-20 md:min-w-24'} type="submit">검색</button>}
    </form>
}
