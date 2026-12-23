import { api } from './client.js'
import { checkSaved, responseData } from './response.js'

const root = '/api/v1/inquiries'

export async function getInquiries(admin, page, size, signal) {
    const path = admin ? '/api/v1/admin/inquiries' : root + '/me'
    return responseData(await api.get(path, { params: { page, size }, signal }))
}

export async function getInquiry(id, signal) {
    return responseData(await api.get(root + '/' + encodeURIComponent(id), { signal }))
}

export async function createInquiry(body) {
    const result = responseData(await api.post(root, body))
    if (!result.inquiryId) throw new Error('문의 번호가 없어요.')
    return result
}

export async function addMessage(id, content) {
    checkSaved(await api.post(root + '/' + encodeURIComponent(id) + '/messages', { content }))
}

export async function changeInquiryStatus(id, status) {
    checkSaved(await api.patch(root + '/' + encodeURIComponent(id) + '/status', { status }))
}
