import { useCallback, useEffect, useState } from 'react'

// loader가 바뀌면 이전 요청의 응답이 새 화면을 덮지 않게 한다.
export function useResource(loader) {
    const [attempt, setAttempt] = useState(0)
    const [result, setResult] = useState(null)
    const reload = useCallback(() => setAttempt(value => value + 1), [])

    useEffect(() => {
        if (!loader) return
        const controller = new AbortController()
        const { signal } = controller
        async function load() {
            try {
                const data = await loader(signal)
                if (!signal.aborted) setResult({ loader, attempt, data })
            } catch (error) {
                if (!signal.aborted) setResult({ loader, attempt, error })
            }
        }
        load()
        return () => controller.abort()
    }, [loader, attempt])

    const current = result?.loader === loader ? result : null
    const pending = Boolean(loader && current?.attempt !== attempt)
    return {
        data: current?.data,
        error: pending ? null : current?.error,
        loading: pending && !current?.data,
        pending,
        reload,
    }
}
