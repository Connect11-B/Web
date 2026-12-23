// Axios 공통 설정
import axios from 'axios'
import { getAccessToken, getSession } from './token.js'
import { refreshAccessToken } from './session.js'

export const api = axios.create({
  baseURL: import.meta.env.DEV ? '' : import.meta.env.VITE_API_BASE_URL,
  withCredentials: true,
  timeout: 15000
})

api.interceptors.request.use((config) => {
    const token = getAccessToken()
    if (token && !config.skipSession) {
        config.sessionId = getSession().sid
        config.headers.Authorization = `Bearer ${token}`
    }

    return config
})

api.interceptors.response.use(
    (response) => response,

    async (error) => {
        const originalRequest = error.config

        if (!originalRequest || originalRequest.skipSession || originalRequest.skipRefresh || error.response?.status !== 401) {
            throw error
        }

        const path = new URL(
            api.getUri(originalRequest),
            window.location.origin,
        ).pathname

        if (path.startsWith('/api/v1/auth/') && path !== '/api/v1/auth/logout') {
            throw error
        }

        if (originalRequest._retry) {
            throw error
        }

        const currentToken = getAccessToken()

        if (!currentToken || originalRequest.sessionId !== getSession().sid) {
            throw error
        }

        originalRequest._retry = true

        if (
            originalRequest.headers.Authorization ===
            `Bearer ${currentToken}`
        ) {
            await refreshAccessToken()
        }

        if (getSession()?.sid !== originalRequest.sessionId) throw error
        return api(originalRequest)
    },
)
