import { useEffect, useState, useSyncExternalStore } from 'react'
import { AuthContext } from './AuthContext.js'
import { logout as requestLogout, refreshAccessToken } from './auth.js'
import { clearAccessToken, getSession, subscribeSession } from './token.js'

export default function AuthProvider({ children }) {
    const session = useSyncExternalStore(subscribeSession, getSession)
    const [checking, setChecking] = useState(true)
    const [restoreError, setRestoreError] = useState(false)
    const [attempt, setAttempt] = useState(0)
    const [loggingOut, setLoggingOut] = useState(false)
    const [logoutError, setLogoutError] = useState('')

    useEffect(() => {
        let active = true
        refreshAccessToken().catch(error => {
            if (active) setRestoreError(error.response?.status !== 401)
        }).finally(() => {
            if (active) setChecking(false)
        })
        return () => { active = false }
    }, [attempt])

    function retry() {
        setChecking(true)
        setRestoreError(false)
        setAttempt(prev => prev + 1)
    }

    async function logout() {
        if (!session || loggingOut) return
        setRestoreError(false)
        setLoggingOut(true)
        setLogoutError('')
        try {
            await requestLogout()
            if (getSession()?.sid === session.sid) clearAccessToken()
        } catch (error) {
            if (error.response?.status === 401) {
                if (getSession()?.sid === session.sid) clearAccessToken()
            }
            else setLogoutError('로그아웃하지 못했어요. 다시 시도해 주세요.')
        } finally {
            setLoggingOut(false)
        }
    }

    const user = session?.user
    const status = user ? 'authenticated' : checking ? 'checking' : restoreError ? 'error' : 'anonymous'
    return (
        <AuthContext.Provider value={{
            status,
            user,
            isAuthenticated: Boolean(user),
            isAdmin: user?.role === 'ADMIN',
            isStudent: user?.role === 'STUDENT',
            retry, logout, loggingOut, logoutError,
        }}>
            {children}
        </AuthContext.Provider>
    )
}
