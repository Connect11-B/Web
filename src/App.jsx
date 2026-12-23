import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import './App.css'

import AuthProvider from './api/AuthProvider.jsx'
import Guide from './pages/student/Guide.jsx'
import Inquiries from './pages/student/Inquiries.jsx'
import Rentals from './pages/student/Rentals.jsx'
import Login from './pages/Login.jsx'
import Signup from './pages/Signup.jsx'
import Myitem from './pages/student/Myitem.jsx'
import NotFound from './pages/NotFound.jsx'

import { useContext } from 'react'
import { AuthContext } from './api/AuthContext.js'
import Header from './component/Header.jsx'
import RequireRole from './routes/RequireRole.jsx'
import MyPage from './pages/student/MyPage.jsx'
import AdminItems from './pages/admin/itemanage.jsx'
import AdminRentals from './pages/admin/RtalManage.jsx'
import AdminInquiries from './pages/admin/Inquiry_admin.jsx'

function AppRoutes() {
  const { isAdmin, isAuthenticated, status } = useContext(AuthContext)
  const location = useLocation()

  if (status === 'checking' && location.pathname !== '/login') {
    return <p role="status" className="grid min-h-dvh place-items-center">로그인 확인 중…</p>
  }

  if (!isAuthenticated) {
    if (location.pathname === '/login') return <Login />
    if (location.pathname === '/signup' && location.state?.fromLogin) return <Signup />
    return <Navigate to="/login" replace />
  }

  return (
    <Routes>
      <Route path="/login" element={<Navigate to="/" replace />} />
      <Route path="/signup" element={<Navigate to="/" replace />} />
      <Route element={<Header />}>
        <Route path="/" element={isAdmin ? <Navigate to="/admin/items" replace /> : <Myitem />} />
        <Route path="/guide" element={<Guide />} />
        <Route element={<RequireRole role="STUDENT" />}>
          <Route path="/rentals" element={<Rentals />} />
          <Route path="/inquiries" element={<Inquiries />} />
          <Route path="/mypage" element={<MyPage />} />
        </Route>
        <Route path="/admin" element={<RequireRole role="ADMIN" />}>
          <Route index element={<Navigate to="items" replace />} />
          <Route path="items" element={<AdminItems />} />
          <Route path="mypage" element={<MyPage />} />
          <Route path="rentals" element={<AdminRentals />} />
          <Route path="inquiries" element={<AdminInquiries />} />
        </Route>
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  )
}
