//인증·가입·로그인 요청 함수 파일
import { api } from './client.js'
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
