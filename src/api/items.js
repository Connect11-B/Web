import { api } from './client.js'
import { responseData, checkSaved } from './response.js'

export async function getCategories(signal) {
    return responseData(await api.get('/api/v1/categories', { signal }))
}

// 서버는 전체 개수와 정렬 옵션 없이 ID 오름차순 커서만 제공한다.
// 번호 페이지와 전체 정렬을 위해 요약만 모으고 사진은 현재 페이지에서 조회한다.
export function getItems(query, category, signal) {
    return listItems('/api/v1/items', { query: query || undefined, category: category || undefined }, signal)
}

const adminItems = '/api/v1/admin/items'

export function getAdminItems(query, operationStatus, signal) {
    return listItems(adminItems, { query: query || undefined, operationStatus: operationStatus || undefined }, signal)
}

async function listItems(path, filters, signal) {
    const params = { ...filters, pageSize: 100 }
    const items = []
    const seen = new Set()
    do {
        let response
        try {
            response = await api.get(path, { params, signal })
        } catch (error) {
            // 현재 서버의 검색어 누락 시 500 오류에만 LIKE 전체 검색으로 재시도.
            if (params.query || error.response?.status !== 500) throw error
            params.query = '%'
            response = await api.get(path, { params, signal })
        }
        const { items: batch, nextCursor } = response.data.data
        items.push(...batch)
        if (!nextCursor) break
        if (seen.has(nextCursor)) throw new Error('목록 커서가 반복됩니다.')
        seen.add(nextCursor)
        params.cursor = nextCursor
    } while (!signal.aborted)
    return items
}

export async function getItem(itemId, signal) {
    const { data } = await api.get('/api/v1/items/' + encodeURIComponent(itemId), { signal })
    if (!data.data) throw new Error('상세 정보가 없습니다.')
    return data.data
}

export async function uploadImage(file) {
    const form = new FormData()
    form.set('file', file)
    const image = responseData(await api.post('/api/v1/admin/files/images', form, { timeout: 30000 }))
    if (image.url) return image.url
    if (image.fileId != null) return '/api/v1/files/images/' + encodeURIComponent(image.fileId)
    throw new Error('이미지 경로를 확인할 수 없어요.')
}

export async function createItem(body) {
    const item = responseData(await api.post(adminItems, body))
    if (item.itemId == null) throw new Error('등록된 물품을 확인할 수 없어요.')
    return item
}

export async function updateItem(id, changes) {
    checkSaved(await api.patch(adminItems + '/' + encodeURIComponent(id), changes))
}

export async function changeItemStatus(id, operationStatus, reason) {
    checkSaved(await api.patch(adminItems + '/' + encodeURIComponent(id) + '/status', { operationStatus, reason }))
}

export function itemImageUrl(url) {
    if (!url) return null
    const origin = import.meta.env.DEV ? window.location.origin : import.meta.env.VITE_API_BASE_URL || window.location.origin
    if (!URL.canParse(url, origin)) return null
    const parsed = new URL(url, origin)
    if (!['http:', 'https:'].includes(parsed.protocol)) return null
    return parsed.href
}
