import { useEffect, useState } from 'react'
import { AuthContext } from './AuthContext.js'
import { refreshAccessToken } from '../api/auth.js'
import { clearAccessToken } from '../api/token.js'

let restorePromise = null

function restoreSession() {
    if (!restorePromise) {
        restorePromise = refreshAccessToken().finally(() => {
            restorePromise = null
        })
    }

    return restorePromise
}

export default function AuthProvider({ children }) {
    const [status, setStatus] = useState('checking')
    const [attempt, setAttempt] = useState(0)

    useEffect(() => {
        let active = true

        async function restore() {
            try {
                await restoreSession()

                if (active) {
                    setStatus('authenticated')
                }
            } catch (error) {
                if (!active) return

                if (error.response?.status === 401) {
                    clearAccessToken()
                    setStatus('anonymous')
                } else {
                    setStatus('error')
                }
            }
        }

        restore()

        return () => {
            active = false
        }
    }, [attempt])

    function retry() {
        setStatus('checking')
        setAttempt((prev) => prev + 1)
    }

    return (
        <AuthContext.Provider
            value={{
                status,
                retry,
                isAuthenticated: status === 'authenticated',
                markAuthenticated: () => setStatus('authenticated'),
            }}
        >
            {children}
        </AuthContext.Provider>
    )
}