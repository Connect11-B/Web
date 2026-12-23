let session = null
const listeners = new Set()
const profileKey = 'village.profile'

export function getAccessToken() {
    return session?.accessToken ?? null
}

export function getSession() {
    return session
}

export function subscribeSession(listener) {
    listeners.add(listener)
    return () => listeners.delete(listener)
}

// 서버에서 받은 JWT의 화면 표시용 정보만 읽는다. API 권한 검증은 서버가 담당한다.
export function setAccessToken(accessToken, profile) {
    const payload = accessToken.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    const { sub, role, sid } = JSON.parse(atob(payload))
    if (!sub || !sid || !['ADMIN', 'STUDENT'].includes(role)) {
        throw new Error('사용자 정보를 확인하지 못했어요.')
    }
    let name = profile?.name ?? profile?.displayName
    let email = profile?.email
    let studentNumber = profile?.studentNumber
    try {
        if (profile) {
            sessionStorage.setItem(profileKey, JSON.stringify({ sub, name, email, studentNumber }))
        } else {
            const saved = JSON.parse(sessionStorage.getItem(profileKey))
            if (saved?.sub === sub) {
                if (typeof saved.name === 'string') name = saved.name
                email = saved.email
                studentNumber = saved.studentNumber
            }
        }
    } catch {
        // 브라우저 저장소가 차단돼도 로그인은 유지한다.
    }
    session = { accessToken, sid, user: { userId: sub, role, name, email, studentNumber } }
    listeners.forEach(listener => listener())
}

export function clearAccessToken() {
    session = null
    try {
        sessionStorage.removeItem(profileKey)
    } catch {
        // 저장소 접근이 제한된 경우에도 메모리는 비운다.
    }
    listeners.forEach(listener => listener())
}
