import { Link } from 'react-router-dom'
import four from '../asset/ui/four.png'
import zero from '../asset/ui/zero.png'

export default function NotFound() {
    return <main className="flex min-h-[calc(100dvh-145px)] flex-col items-center justify-center bg-white px-5 text-center md:min-h-[calc(100dvh-65px)]">
        <title>페이지를 찾을 수 없어요 | 빌리지</title>
        <div role="img" aria-label="404" className="flex w-full max-w-[615px] items-center justify-between">
            <img src={four} alt="" className="w-[31%]" />
            <img src={zero} alt="" className="w-[30%]" />
            <img src={four} alt="" className="w-[31%]" />
        </div>
        <h1 className="mt-[clamp(30px,5vw,80px)] text-[clamp(23px,2.8vw,40px)] font-bold">페이지를 찾지 못했어요.</h1>
        <p className="text-base text-gray-700 md:text-xl">혹시 주소가 틀리진 않으셨나요?</p>
        <Link to="/" className="mt-3 rounded-2xl bg-linear-to-tr from-[#8F5DFD] to-[#BEA0FF] px-5 py-1 text-white shadow-[inset_0_2px_4px_rgba(0,0,0,0.25)] hover:opacity-80">
            홈으로 가기 →
        </Link>
    </main>
}
