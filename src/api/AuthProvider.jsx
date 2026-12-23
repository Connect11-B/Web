import { useCallback, useEffect, useState, useSyncExternalStore } from 'react'
import { useResource } from './useResource.js'
import { AuthContext } from './AuthContext.js'
import { getMyProfile, logout as requestLogout, refreshAccessToken } from './auth.js'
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

    const sid = session?.sid
    const account = session?.user
    const userId = account?.userId
    const loadProfile = useCallback(async signal => {
        const info = await getMyProfile(signal)
        if (info.userId != null && String(info.userId) !== String(userId)) {
            throw new Error('로그인한 계정 정보가 일치하지 않아요.')
        }
        return info
    }, [userId])
    const profile = useResource(sid ? loadProfile : null)
    const [edit, setEdit] = useState(null)
    const user = account && {
        ...account,
        name: (edit?.sid === sid ? edit.name : null) ?? profile.data?.displayName ?? account.name,
        email: profile.data?.email ?? account.email,
        studentNumber: profile.data?.studentNumber ?? account.studentNumber,
    }

    function saveName(name) {
        if (getSession()?.sid === sid) setEdit({ sid, name })
    }

    const status = user ? 'authenticated' : checking ? 'checking' : restoreError ? 'error' : 'anonymous'
    return (
        <AuthContext.Provider value={{
            status,
            user,
            isAuthenticated: Boolean(user),
            isAdmin: user?.role === 'ADMIN',
            isStudent: user?.role === 'STUDENT',
            retry, logout, loggingOut, logoutError, profile, saveName,
        }}>
            {children}
        </AuthContext.Provider>
    )
}
