import { overdueDays } from '../utils/dates.js'
import { rentalLabels } from '../utils/rentalStatus.js'

const colors = {
    PENDING: 'bg-[#e0d1ff]',
    APPROVED: 'bg-[#ffebc0]',
    RENTED: 'bg-[#a2dcff]',
    RETURNED: 'bg-[#eeeeef] text-[#545454]',
    REJECTED: 'bg-[#ffe2e2] text-[#992e36]',
    CANCELLED: 'bg-[#f0eef2] text-[#625975]',
}

export default function RentalStatus({ rental, admin = false }) {
    const color = overdueDays(rental) > 0 ? 'bg-[#ffc7c7]' : colors[rental.status] || 'bg-gray-100'
    const size = admin ? 'min-w-24 rounded-lg px-3 py-2.5 text-sm' : 'min-w-16 rounded-lg px-2.5 py-1 text-xs max-md:rounded-full'
    return <span className={'inline-block text-center font-medium whitespace-nowrap ' + size + ' ' + color}>
        {rentalLabels[rental.status] || rental.status}
    </span>
}
