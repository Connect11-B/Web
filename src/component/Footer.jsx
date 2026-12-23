import logo from '../asset/logo.png'

export default function Footer() {
    return (
        <footer className="hidden border-t md:block border-gray-100 bg-neutral-50 px-6 py-7 text-xs text-gray-600">
            <div className="mx-auto max-w-7xl">
                <div className="flex flex-wrap items-start gap-x-20 gap-y-5">
                    <img src={logo} alt="빌리지" className="w-32" />
                    <div className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-2">
                        <strong>팀명</strong><span>Connect-B</span>
                        <strong>팀장</strong><span>황호철</span>
                    </div>
                    <div className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-2">
                        <strong>Frontend</strong><span>황호철</span>
                        <strong>Backend</strong><span>김시영, 김재윤, 이민서</span>
                        <strong>App</strong><span>유희성</span>
                    </div>
                </div>
                <div className="mt-9 flex flex-wrap justify-between gap-3">
                    <span className="text-violet-600">C0nnect-B</span>
                    <small className="text-xs">© 2026 C0nnect-B. All rights reserved.</small>
                </div>
            </div>
        </footer>
    )
}
