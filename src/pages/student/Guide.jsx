import { getExceptions, getHours } from '../../api/operating.js'
import { useResource } from '../../api/useResource.js'
import { fullDate } from '../../utils/dates.js'
import { groupHours, operations, period, upcoming } from '../../utils/operating.js'
import MobileBanner from '../../component/MobileBanner.jsx'
import LoadState from '../../component/LoadState.jsx'
import Footer from '../../component/Footer.jsx'
import box from '../../asset/catalog/box.png'
import time from '../../asset/ui/time.png'
import clock from '../../asset/ui/clock.png'
import returns from '../../asset/ui/returns.png'
import smallReturn from '../../asset/ui/returnSmall.png'
import info from '../../asset/ui/info.png'
import notice from '../../asset/ui/notice.png'

function GuideCard({ type, resource }) {
    const pickup = type === 'PICKUP'
    const title = operations[type]
    const schedule = groupHours(resource.data?.filter(row => row.operationType === type))
    const places = [...new Set(schedule.map(row => row.location).filter(Boolean))]
    return <section className="rounded-[18px] bg-white p-[18px] shadow-[0_2px_7px_#23194014] md:p-6 md:pb-9">
        <div className="flex items-center gap-3 md:gap-4">
            <div className="grid size-12 shrink-0 place-items-center rounded-full bg-[#f5f1ff] md:size-16">
                <img src={pickup ? box : smallReturn} className="w-7 md:w-10" alt="" />
            </div>
            <div>
                <h2 className="text-lg font-bold md:text-xl">{title} 안내</h2>
                <p className="mt-0.5 text-[13px] text-[#56525c] lg:text-sm">{pickup ? '대여한 물품은 아래 시간 내에 수령할 수 있습니다.' : '대여한 물품은 아래 시간 내에 반납해 주세요.'}</p>
            </div>
        </div>
        <div className="mt-3.5 flex min-h-[100px] items-center gap-4 rounded-2xl bg-[#f6f2ff] px-[5%] py-4 md:mt-5 md:min-h-36 lg:gap-7 lg:px-[8%]">
            <div className="grid size-16 shrink-0 place-items-center rounded-full bg-[#eee7ff] max-[360px]:size-11 lg:size-22">
                <img src={pickup ? clock : returns} alt="" className="w-[58%]" />
            </div>
            <div className="min-w-0 flex-1 border-l border-[#d7caff] pl-4 lg:pl-7">
                <h3 className="text-[13px] font-medium text-[#49434f] md:text-sm">{title} 가능 시간</h3>
                {resource.loading && <p role="status" className="py-1 text-sm text-violet-700">확인 중…</p>}
                {resource.error && <p className="py-1 text-sm text-violet-800">운영 시간을 확인할 수 없어요.</p>}
                {resource.data && !schedule.length && <p className="py-1 text-sm text-violet-700">등록된 시간이 없어요.</p>}
                {schedule.map(row => <p key={row.label + period(row)} className={'font-bold text-[#7a4bea] ' + (schedule.length === 1 ? 'text-[clamp(18px,2.1vw,30px)] max-md:text-[clamp(16px,5.3vw,24px)]' : 'mt-1 text-lg')}>
                    {row.label} <span className="whitespace-nowrap">{period(row)}</span>
                </p>)}
            </div>
        </div>
        <div className="mt-4 flex items-center gap-3 border-t border-[#eeebf6] pt-4 text-sm md:mt-6 md:gap-5 md:pt-6 md:text-base">
            <span className="shrink-0 rounded-full bg-[#eee7ff] px-3.5 py-1.5 text-xs font-semibold text-[#7040d4]">{title} 장소</span>
            <div className="font-medium wrap-anywhere">
                {places.length > 1 ? schedule.map(row => <p key={row.label + row.location}>{row.label} · {row.location}</p>) : places[0] || '—'}
            </div>
        </div>
    </section>
}

export default function Guide() {
    const hours = useResource(getHours)
    const exceptions = useResource(getExceptions)
    const changes = upcoming(exceptions.data)
    return <>
        <title>이용 안내 | 빌리지</title>
        <main className="min-h-[calc(100dvh-138px)] bg-[#fcfbff] py-4 text-[#1a1920] md:min-h-[calc(100dvh-250px)] md:py-10">
            <div className="mx-auto w-9/10 max-w-[1200px]">
                <MobileBanner icon={time} title="수령, 반납 시간 안내" description="물품의 수령 및 반납 시간에 대해 안내드려요." />
                <div className="grid gap-4 md:grid-cols-2 md:gap-[3.3%]">
                    <GuideCard type="PICKUP" resource={hours} />
                    <GuideCard type="RETURN" resource={hours} />
                </div>
                {hours.error && <LoadState resource={hours} name="운영 시간" compact />}
                <section className="mt-4 flex items-center justify-between gap-4 rounded-2xl border border-[#e5ddff] bg-[#faf8ff] p-5 md:mt-8 md:px-8">
                    <div className="min-w-0">
                        <h2 className="flex items-center gap-2 text-lg font-bold"><img src={info} className="size-5" alt="" />안내 사항</h2>
                        <ul className="mt-2.5 list-disc space-y-1 pl-5 text-[13px] leading-relaxed text-[#4e485a] marker:text-[#7a4bea] md:text-sm">
                            {changes.map(row => <li className="font-semibold wrap-anywhere text-violet-800" key={row.exceptionDate + row.operationType}>
                                {fullDate(row.exceptionDate)} {operations[row.operationType]} · {period(row)}
                                {!row.isClosed && row.location && ' · ' + row.location}{row.reason && ' (' + row.reason + ')'}
                            </li>)}
                            <li>수령 및 반납 시간은 평일 기준이며, 공휴일에는 운영하지 않습니다.</li>
                            <li>반납 기한을 지키지 않을 경우, 대여가 제한될 수 있습니다.</li>
                        </ul>
                        {exceptions.error && <p className="mt-3 text-xs text-gray-600" role="alert">변경 일정을 확인하지 못했어요. <button className="text-violet-700 underline" onClick={exceptions.reload}>다시 시도</button></p>}
                    </div>
                    <img src={notice} alt="" className="mr-3 hidden w-32 md:block" />
                </section>
            </div>
        </main>
        <Footer />
    </>
}
