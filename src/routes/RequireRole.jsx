import { useContext } from 'react'
import { Navigate, Outlet } from 'react-router-dom'
import { AuthContext } from '../api/AuthContext.js'

export default function RequireRole({ role }) {
    const { status, user } = useContext(AuthContext)
    if (status === 'checking') return <p role="status">로그인 확인 중…</p>
    if (!user) return <Navigate to="/login" replace />
    if (user.role !== role) return <Navigate to="/" replace />
    return <Outlet />
}
