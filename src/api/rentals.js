import { api } from './client.js'
import { checkSaved, responseData } from './response.js'

export async function applyRental(form, signature) {
    const png = await new Promise(resolve => signature.toBlob(resolve, 'image/png'))
    if (!png || png.size > 1024 * 1024) {
        throw new Error('서명을 다시 작성해 주세요.')
    }
    form.set('signature', png, 'signature.png')
    const { data } = await api.post('/api/v1/rentals', form)
    return responseData({ data })
}

const studentRentals = '/api/v1/rentals/me'
const adminRentals = '/api/v1/admin/rentals'

export async function getRentalPage({ admin = false, status, page = 0, size = 100 }, signal) {
    const path = admin ? adminRentals : studentRentals
    const params = { page, size, status: status || undefined }
    return responseData(await api.get(path, { params, signal }))
}

// 검색어·연체 여부·정렬은 API 필터에 없어서 이 조건이 필요할 때만 전체 페이지를 읽는다.
export async function getAllRentals(options, signal) {
    const items = []
    let page = 0
    while (!signal.aborted) {
        const data = await getRentalPage({ ...options, page }, signal)
        if (data.page != null && data.page !== page) throw new Error('대여 목록 페이지 오류')
        items.push(...data.items)
        if (!data.items.length || data.totalElements == null || items.length >= data.totalElements) break
        page += 1
    }
    return items
}

export async function getRental(id, admin, signal) {
    const path = admin ? adminRentals : studentRentals
    return responseData(await api.get(path + '/' + encodeURIComponent(id), { signal }))
}

export async function cancelRental(id) {
    checkSaved(await api.post('/api/v1/rentals/' + encodeURIComponent(id) + '/cancel'))
}

// 운영 서버의 승인·반려·지급 경로는 문서와 다르다. 변경 작업은 한 번만 전송한다.
const base = import.meta.env.VITE_API_BASE_URL?.replace(/\/+$/, '')
export const deployedRentals = (import.meta.env.VITE_RENTAL_API ??
    (base === 'https://village.jylabs.dev' ? 'deployed' : 'notion')) === 'deployed'

export async function manageRental(id, action, fields) {
    const path = adminRentals + '/' + encodeURIComponent(id) + '/'
    if (action === 'approve' || action === 'reject') {
        const method = deployedRentals ? 'post' : 'patch'
        const body = action === 'reject' ? { reason: fields.reason } : undefined
        checkSaved(await api[method](path + action, body))
    } else if (action === 'pickup') {
        checkSaved(await api.post(path + (deployedRentals ? 'checkout' : 'pickup')))
    } else if (action === 'return') {
        checkSaved(await api.post(path + 'return', deployedRentals ? undefined : fields))
    } else {
        throw new Error('알 수 없는 대여 처리 요청입니다.')
    }
}

export async function downloadApplication(id) {
    const { data } = await api.get('/api/v1/rentals/' + encodeURIComponent(id) + '/application.pdf', {
        responseType: 'blob', skipRefresh: true,
    })
    if (await data.slice(0, 5).text() !== '%PDF-') throw new Error('PDF 파일을 확인할 수 없어요.')
    const url = URL.createObjectURL(data)
    const link = document.createElement('a')
    link.href = url
    link.download = '빌리지-대여신청서-' + id + '.pdf'
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 30000)
}
