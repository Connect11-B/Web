export function apiMessage(error, fallback) {
    const { data, status } = error?.response ?? {}
    const message = data?.error?.message ?? data?.message
    if (status < 500 && typeof message === 'string' && message.trim()) return message
    if (status === 403) return '이 작업을 할 권한이 없어요.'
    if (status === 429) return '요청이 많아요. 잠시 후 다시 시도해 주세요.'
    return fallback
}

// API 경로가 아직 배포되지 않아 Vite가 HTML을 돌려줄 때도 성공으로 처리하지 않는다.
export function responseData(response) {
    const body = response.data
    if (body?.data == null) throw new Error('응답에 데이터가 없어요.')
    return body.data
}

export function checkSaved(response) {
    if (response.status !== 204 && (!response.data || typeof response.data !== 'object' || response.data.error)) {
        throw new Error('요청 처리 결과를 확인할 수 없어요.')
    }
}
