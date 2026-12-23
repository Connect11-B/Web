import { dateKey } from './dates.js'

export const operations = { PICKUP: '수령', RETURN: '반납' }
export const weekdays = ['월', '화', '수', '목', '금', '토', '일']

export function period(row) {
    if (row.isClosed) return '휴무'
    if (!row.startTime || !row.endTime) return '운영 시간 미정'
    return row.startTime.slice(0, 5) + ' – ' + row.endTime.slice(0, 5)
}

export function upcoming(exceptions) {
    const today = dateKey()
    return (exceptions ?? []).filter(entry => entry.exceptionDate >= today)
        .sort((a, b) => a.exceptionDate.localeCompare(b.exceptionDate))
}

// 시간과 장소가 같은 요일끼리 묶어서 표시한다.
export function groupHours(hours) {
    const groups = new Map()
    for (const row of hours ?? []) {
        if (!row.isActive) continue
        const key = JSON.stringify([row.startTime, row.endTime, row.location])
        if (!groups.has(key)) groups.set(key, { ...row, days: [] })
        groups.get(key).days.push(row.dayOfWeek)
    }
    return Array.from(groups.values(), row => {
        const days = row.days.sort((a, b) => a - b)
        const sequence = days.join('')
        const label = { '12345': '평일', '67': '주말', '1234567': '매일' }[sequence]
        return { ...row, label: label || days.map(day => weekdays[day - 1]).join('·') }
    }).sort((a, b) => a.days[0] - b.days[0])
}
