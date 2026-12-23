import { useCallback, useState } from 'react'
import { Link } from 'react-router-dom'
import { cancelRental, deployedRentals, getRental, manageRental } from '../api/rentals.js'
import { useResource } from '../api/useResource.js'
import { apiMessage } from '../api/response.js'
import { fullDate } from '../utils/dates.js'
import { actionLabels } from '../utils/rentalStatus.js'
import { field, outline, primary, secondary } from './controls.js'
import Modal from './Modal.jsx'
import LoadState from './LoadState.jsx'
import RentalStatus from './RentalStatus.jsx'
import ApplicationDownload from './ApplicationDownload.jsx'

const actions = { PENDING: ['approve', 'reject'], APPROVED: ['pickup'], RENTED: ['return'] }

export function RentalActions({ rental, onSelect }) {
    const options = actions[rental.status]
    return options ? <div className="flex flex-wrap justify-center gap-2">
        {options.map(action => <button key={action} type="button" className={action === 'approve' ? primary : outline}
            onClick={() => onSelect(action)}>{actionLabels[action]}{['pickup', 'return'].includes(action) && '하기'}</button>)}
    </div> : <span className="text-sm text-neutral-500">처리 완료</span>
}

export default function RentalDetails({ id, admin = false, initialAction, onClose, onSaved }) {
    const load = useCallback(signal => getRental(id, admin, signal), [id, admin])
    const resource = useResource(load)
    const rental = resource.data
    const [action, setAction] = useState(initialAction)
    const [saving, setSaving] = useState(false)
    const [error, setError] = useState('')
    const canCancel = !admin && rental?.status === 'PENDING'
    const allowed = admin ? actions[rental?.status]?.includes(action) : canCancel && action === 'cancel'

    async function submit(event) {
        event.preventDefault()
        if (saving || !allowed) return
        const values = new FormData(event.currentTarget)
        const reason = values.get('reason')?.trim()
        if (action === 'reject' && !reason) return setError('반려 사유를 입력해 주세요.')
        setSaving(true)
        setError('')
        try {
            if (admin) await manageRental(id, action, {
                reason, returnCondition: values.get('returnCondition') || undefined,
                memo: values.get('memo')?.trim() || undefined,
            })
            else await cancelRental(id)
            onSaved(actionLabels[action] + ' 처리가 완료됐어요.')
        } catch (err) {
            setError(apiMessage(err, '처리 결과를 확인하지 못했어요. 대여 상태를 다시 확인해 주세요.'))
            if (err.response?.status === 409) resource.reload()
        } finally {
            setSaving(false)
        }
    }

    return <Modal title="대여 상세" busy={saving} onClose={onClose}>
        <LoadState resource={resource} name="대여 상세" />
        {rental && <>
            <div className="flex items-center justify-between gap-3 rounded-xl bg-[#f7f4ff] p-4">
                <div className="min-w-0 wrap-anywhere">
                    <h3 className="text-base font-bold">{rental.itemName}</h3>
                    <p className="mt-1 text-xs text-gray-600">{rental.assetCode}</p>
                </div>
                <RentalStatus rental={rental} />
            </div>
            <dl className="my-5 grid grid-cols-[auto_1fr] gap-x-5 gap-y-3 wrap-anywhere [&_dt]:text-gray-500">
                {admin && <><dt>신청자</dt><dd>{rental.applicantName} {rental.studentNumber}</dd></>}
                {rental.applicationNumber && <><dt>신청 번호</dt><dd>{rental.applicationNumber}</dd></>}
                <dt>신청일</dt><dd>{fullDate(rental.createdAt)}</dd>
                <dt>{rental.actualCheckoutAt ? '대여일' : '수령 예정일'}</dt><dd>{fullDate(rental.actualCheckoutAt || rental.desiredPickupDate)}</dd>
                <dt>반납 예정일</dt><dd>{fullDate(rental.expectedReturnDate)}</dd>
                {rental.actualReturnAt && <><dt>반납일</dt><dd>{fullDate(rental.actualReturnAt)}</dd></>}
                <dt>대여 사유</dt><dd className="whitespace-pre-wrap">{rental.purpose || '—'}</dd>
                {rental.rejectionReason && <><dt>반려 사유</dt><dd>{rental.rejectionReason}</dd></>}
            </dl>
            {action && !allowed && <p role="alert" className="mb-3 text-red-600">현재 대여 상태에서는 이 작업을 할 수 없어요.</p>}
            {action && allowed ? <form onSubmit={submit} className="grid gap-4 border-t border-gray-200 pt-4">
                <p>{actionLabels[action]} 처리를 진행할까요?</p>
                {action === 'reject' && <label>반려 사유<textarea name="reason" className={field} required maxLength={500} /></label>}
                {action === 'return' && !deployedRentals && <>
                    <fieldset className="flex gap-4">
                        <legend className="mb-2">반납 상태</legend>
                        <label><input type="radio" name="returnCondition" value="NORMAL" required /> 정상</label>
                        <label><input type="radio" name="returnCondition" value="NEEDS_INSPECTION" /> 점검 필요</label>
                    </fieldset>
                    <label>메모<textarea className={field} name="memo" maxLength={500} /></label>
                </>}
                <div className="flex justify-end gap-2">
                    <button className={secondary} type="button" disabled={saving} onClick={() => { setAction(null); setError('') }}>돌아가기</button>
                    <button className={primary} disabled={saving}>{saving ? '처리 중…' : actionLabels[action]}</button>
                </div>
            </form> : <div className="flex flex-wrap items-start justify-between gap-3">
                {admin ? <RentalActions rental={rental} onSelect={setAction} /> : <div className="flex gap-2">
                    {canCancel && <button type="button" className={secondary} onClick={() => setAction('cancel')}>신청 취소</button>}
                    <Link className={outline} to="/inquiries" state={{ rentalId: id, itemId: rental.itemId }}>문의하기</Link>
                </div>}
                <ApplicationDownload id={id} />
            </div>}
            {error && <p role="alert" className="mt-3 text-red-600">{error}</p>}
        </>}
    </Modal>
}
