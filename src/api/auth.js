//인증·가입·로그인 요청 함수 파일
import { api } from './client.js'
import { responseData, checkSaved } from './response.js'
//이메일 인증 보내기
export function sendEmailCode(body) {
  return api.post('/api/v1/auth/email/send', body)
}
export function verifyEmailCode(body) {
  return api.post('/api/v1/auth/email/verify', body)
}
export function signup(body, config) {
  return api.post('/api/v1/auth/signup', body, config)
}
export function login(body){
    return api.post('/api/v1/auth/login', body)
}
export { refreshAccessToken } from './session.js'
export function logout() {
    return api.post('/api/v1/auth/logout', null, { timeout: 10000 })
}

const customPath = import.meta.env.VITE_PROFILE_ME_PATH
const profilePath = customPath?.startsWith('/api/v1/') ? customPath : '/api/v1/users/me'

export async function getMyProfile(signal) {
    return responseData(await api.get(profilePath, { signal, timeout: 10000, skipRefresh: true }))
}

export async function updateMyProfile(displayName) {
    const response = await api.patch(profilePath, { displayName })
    checkSaved(response)
    return response.data?.data?.displayName ?? displayName
}

export async function resetPassword(resetToken, newPassword) {
    const response = await api.post('/api/v1/password/reset', { newPassword }, {
        skipSession: true,
        headers: { Authorization: 'Bearer ' + resetToken },
    })
    checkSaved(response)
    if (response.data?.data?.passwordUpdated === false) throw new Error('비밀번호 변경 실패')
}
