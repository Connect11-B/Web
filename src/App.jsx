import { Routes, Route } from 'react-router-dom'
import NotFound from './pages/NotFound.jsx'
import AuthProvider from './api/AuthProvider.jsx'
import Login from './pages/Login.jsx'
import Signup from './pages/Signup.jsx'
import './App.css'

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/" element={<div>홈페이지</div>} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </AuthProvider>
  )
}
