import { useContext } from 'react'
import { Outlet } from 'react-router-dom'
import { AuthContext } from '../api/AuthContext.js'
import AdminHeader from './Admin_Header.jsx'
import StudentHeader from './Student_Header.jsx'

export default function Header() {
    const { isAdmin, logoutError } = useContext(AuthContext)
    return (
        <>
            {isAdmin ? <AdminHeader /> : <StudentHeader />}
            {logoutError && <p role="alert" className="text-center text-red-600">{logoutError}</p>}
            <Outlet />
        </>
    )
}
