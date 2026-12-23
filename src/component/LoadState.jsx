import { apiMessage } from '../api/response.js'

export default function LoadState({ resource, name, empty, compact = false }) {
    const { loading, error, reload } = resource
    if (!loading && !error && !empty) return null
    return <div role={error ? 'alert' : 'status'}
        className={'grid place-content-center justify-items-center gap-3 text-center text-sm text-[#625975] ' + (compact ? 'p-3' : 'min-h-52 p-6')}>
        {loading ? name + ' 불러오는 중…' : error ? <>
            {apiMessage(error, name + ' 정보를 불러오지 못했어요.')}
            <button type="button" className="text-violet-700 underline underline-offset-4" onClick={reload}>다시 시도</button>
        </> : empty}
    </div>
}
