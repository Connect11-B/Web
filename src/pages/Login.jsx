import { Link, useNavigate } from 'react-router-dom'
import { setAccessToken } from '../api/token.js'
import { useContext, useState } from 'react'
import { AuthContext } from '../api/AuthContext.js'

import Flowbg from '../asset/flowbg.svg'
import Logo from '../asset/logo.png'

import { login } from '../api/auth.js'

function Login() {
    const navigate = useNavigate()
    const [loginError, setLoginError] = useState('')
    const { status, retry } = useContext(AuthContext)

    const [pending, setPending] = useState(false)

    async function handleLogin(event) {
        event.preventDefault()
        if (pending || status === 'checking') return
        setLoginError('')

        const form = new FormData(event.currentTarget)
        const username = form.get('username').trim()
        const password = form.get('password')

        setPending(true)
        try {
            const { data: responseBody } = await login({ username, password })
            const accessToken = responseBody?.data?.accessToken

            if (!accessToken) {
                setLoginError('로그인 토큰을 받지 못했어요.')
                return
            }

            const account = responseBody.data.user
            setAccessToken(accessToken, {
                ...account,
                // 로그인 아이디는 가입 이메일이므로 서버가 이메일을 주지 않으면 이 값을 쓴다.
                email: account?.email ?? (username.includes('@') ? username.trim().toLowerCase() : undefined),
            })
            navigate('/', { replace: true })
        } catch {
            setLoginError('로그인하지 못했어요. 입력값을 확인하고 다시 시도해 주세요.')
        } finally {
            setPending(false)
        }
    }
  return(
    <main className='relative flex min-h-dvh items-center justify-center overflow-hidden px-4'>
        <title>로그인 | 빌리지</title>
        <img src={Flowbg} alt="background" className='pointer-events-none absolute inset-0 h-full w-full object-cover object-bottom origin-bottom scale-y-[0.85]'/>
        <div className="relative z-10 w-full max-w-120 min-h-150 pb-8 rounded-3xl bg-white shadow-[0_0_12px_rgba(0,0,0,0.18)] justify-items-center px-10">
            <form onSubmit={handleLogin} className="flex w-full flex-col gap-15">
                    <div>
                        <img src={Logo} alt='logo' className='block mx-auto w-56 mt-10'/>
                        <p className='text-center'>필요한 학교 물품을, 쉽고 편하게</p>
                        {status === 'checking' && (
                            <p role="status" className="mt-3 text-center text-sm text-gray-600">
                                로그인 상태를 확인하고 있어요…
                            </p>
                        )}
                        {status === 'error' && (
                            <div className="mt-4 rounded-xl bg-violet-50 p-3 text-center text-sm text-violet-950">
                                <p role="alert">로그인 상태를 확인하지 못했어요. 연결을 확인하고 다시 시도해 주세요.</p>
                                <button
                                    type="button"
                                    disabled={pending} onClick={retry}
                                    className="mt-2 cursor-pointer font-semibold text-violet-700 underline underline-offset-4"
                                >
                                    다시 시도
                                </button>
                            </div>
                        )}
                    </div>
                        <div>
                            <div className="relative z-10">
                                <input
                                    id="Id"
                                    type="text"
                                    name="username"
                                    autoComplete="username"
                                    required
                                    placeholder=" "
                                    className="
                                    peer block w-full appearance-none
                                    border-0 border-b-2 border-[#24006F]
                                    placeholder-shown:border-[#4a4a4b]
                                    focus:border-[#8965D5]
                                    bg-transparent px-0 py-2.5
                                    text-base text-[#24006F] focus:text-[#8965D5]
                                    focus:outline-none focus:ring-0
                                    "
                                /><label
                                    htmlFor="Id"
                                    className="
                                    absolute left-0 top-3 origin-left
                                    -translate-y-6 scale-75
                                    text-base text-[#24006F] duration-300
                                    peer-placeholder-shown:translate-y-0
                                    peer-placeholder-shown:scale-100
                                    peer-placeholder-shown:text-[#838384]
                                    peer-focus:-translate-y-6
                                    peer-focus:scale-75
                                    peer-focus:text-[#8965D5]
                                    "
                                >이메일
                                </label>
                            </div>
                            <div className='mt-10'>
                                    <div className="relative z-10">
                                        <input
                                            id="Password"
                                            type="password"
                                            name="password"
                                            autoComplete="current-password"
                                            required
                                            placeholder=" "
                                            className="
                                            peer block w-full appearance-none
                                            border-0 border-b-2 border-[#24006F]
                                            placeholder-shown:border-[#4a4a4b]
                                            focus:border-[#8965D5]
                                            bg-transparent px-0 py-2.5
                                            text-base text-[#24006F] focus:text-[#8965D5]
                                            focus:outline-none focus:ring-0
                                            "
                                        /><label
                                            htmlFor="Password"
                                            className="
                                            absolute left-0 top-3 origin-left
                                            -translate-y-6 scale-75
                                            text-base text-[#24006F] duration-300
                                            peer-placeholder-shown:translate-y-0
                                            peer-placeholder-shown:scale-100
                                            peer-placeholder-shown:text-[#838384]
                                            peer-focus:-translate-y-6
                                            peer-focus:scale-75
                                            peer-focus:text-[#8965D5]
                                            "
                                        >비밀번호
                                        </label>
                                    </div>
                                <div className="flex justify-between">
                                    <p className='text-gray-500 text-xs'>비밀번호를 잊으셨나요?</p>
                                    <Link to="/signup" state={{ fromLogin: true }} className="text-[#4C3480] text-xs">계정이 없으신가요?</Link>
                                </div>
                            </div>
                        </div>
                        <div className="mt-8">
                            {loginError && <p role="alert" className="mb-2 text-sm text-red-500">{loginError}</p>}
                            <button type="submit" disabled={pending || status === 'checking'} className="w-full rounded-2xl bg-[#8F5DFD] bg-[linear-gradient(44deg,#8F5DFD_0%,#BEA0FF_100%)] py-3 text-white cursor-pointer">로그인</button>
                        </div>
            </form>
        </div>
    </main>
    
  )
}
export default Login
