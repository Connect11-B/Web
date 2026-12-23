import { useContext } from 'react'
import { Outlet } from 'react-router-dom'
import { AuthContext } from '../api/AuthContext.js'
import AdminHeader from './Admin_Header.jsx'
import StudentHeader from './Student_Header.jsx'

export default function Header() {
    const { isAdmin, logoutError } = useContext(AuthContext)
    return (
        <div className={isAdmin ? undefined : 'max-md:pb-[calc(78px+env(safe-area-inset-bottom))] max-md:bg-[#fcfbff]'}>
            {isAdmin ? <AdminHeader /> : <StudentHeader />}
            {logoutError && <p role="alert" className="text-center text-red-600">{logoutError}</p>}
            <Outlet />
        </div>
    )
}
