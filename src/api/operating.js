import { api } from './client.js'
import { responseData, checkSaved } from './response.js'

export async function getHours(signal) {
    const result = responseData(await api.get('/api/v1/operating/hours', { signal, skipSession: true }))
    if (!Array.isArray(result.hours)) throw new Error('운영 시간 응답 형식이 올바르지 않아요.')
    return result.hours
}

export async function getExceptions(signal) {
    const result = responseData(await api.get('/api/v1/operating/exceptions', { signal, skipSession: true }))
    if (!Array.isArray(result.exceptions)) throw new Error('예외 일정 응답 형식이 올바르지 않아요.')
    return result.exceptions
}

export async function saveHours(hours) {
    checkSaved(await api.put('/api/v1/admin/operating/hours', { hours }))
}

export async function createException(fields) {
    checkSaved(await api.post('/api/v1/admin/operating/exceptions', fields))
}
