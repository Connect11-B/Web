import axios from 'axios'
import { setAccessToken } from './token.js'

const sessionApi = axios.create({
    baseURL: import.meta.env.VITE_API_BASE_URL,
    withCredentials: true,
    timeout: 10000,
})
let refreshPromise = null
export function refreshAccessToken() {
    // 이미 갱신 중이면 같은 요청의 결과를 기다려.
    if (refreshPromise) return refreshPromise

    refreshPromise = sessionApi.post('/api/v1/auth/refresh')
        .then(({ data: responseBody }) => {
            const accessToken = responseBody?.data?.accessToken

            if (!accessToken) {
                throw new Error('새 액세스 토큰을 받지 못했어요.')
            }

            setAccessToken(accessToken)
            return accessToken
        })
        .finally(() => {
            refreshPromise = null
        })

    return refreshPromise
}