import { useContext } from 'react'
import { AuthContext } from '../../api/AuthContext.js'

export default function MyPage() {
    const { user } = useContext(AuthContext)
    return <main className="mx-auto max-w-7xl p-6">
        <h1 className="text-xl font-bold">마이페이지</h1>
        <p>{user.name || '학생'}님</p>
    </main>
}
