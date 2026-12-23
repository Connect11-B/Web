const koreaDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul' })
const koreaTime = new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', hour: 'numeric', minute: '2-digit' })

export function dateKey(value = new Date()) {
    if (!value) return ''
    if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) return value
    const date = new Date(value)
    return Number.isNaN(date.getTime()) ? '' : koreaDate.format(date)
}

export function fullDate(value) {
    const key = value && dateKey(value)
    if (!key) return '미정'
    const day = new Date(key).getUTCDay()
    return key.replaceAll('-', '.') + ' (' + '일월화수목금토'[day] + ')'
}

export function shortDate(value) {
    const key = value && dateKey(value)
    return key ? key.slice(5).replace('-', '.') : '미정'
}

export function messageTime(value) {
    if (!value || !dateKey(value)) return ''
    const time = koreaTime.format(new Date(value))
    return dateKey(value) === dateKey() ? time : shortDate(value) + ' ' + time
}

export function overdueDays(rental) {
    if (rental.status !== 'RENTED' || !rental.expectedReturnDate) return 0
    return Math.max(0, (Date.parse(dateKey()) - Date.parse(rental.expectedReturnDate)) / 86400000)
}
