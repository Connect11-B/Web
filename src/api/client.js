// Axios 공통 설정
import axios from 'axios'
import { getAccessToken } from './token.js'
import { refreshAccessToken } from './session.js'

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  withCredentials: true
})

api.interceptors.request.use((config) => {
    const token = getAccessToken()
    if (token) {
        config.headers.Authorization = `Bearer ${token}`
    }

    return config
})

api.interceptors.response.use(
    (response) => response,

    async (error) => {
        const originalRequest = error.config

        if (!originalRequest || error.response?.status !== 401) {
            throw error
        }

        const path = new URL(
            api.getUri(originalRequest),
            window.location.origin,
        ).pathname

        if (path.startsWith('/api/v1/auth/')) {
            throw error
        }

        if (originalRequest._retry) {
            throw error
        }

        const currentToken = getAccessToken()

        if (!currentToken) {
            throw error
        }

        originalRequest._retry = true

        if (
            originalRequest.headers.Authorization ===
            `Bearer ${currentToken}`
        ) {
            await refreshAccessToken()
        }

        return api(originalRequest)
    },
)