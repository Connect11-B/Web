import { useContext } from 'react'
import { AuthContext } from '../api/AuthContext.js'

export default function LogoutButton() {
    const { logout, loggingOut } = useContext(AuthContext)
    return (
        <button type="button" disabled={loggingOut} onClick={logout}
            className="cursor-pointer rounded-lg bg-violet-50 px-3 py-2 text-sm text-violet-800 hover:bg-violet-100 disabled:opacity-60">
            {loggingOut ? '로그아웃 중…' : '로그아웃'}
        </button>
    )
}
