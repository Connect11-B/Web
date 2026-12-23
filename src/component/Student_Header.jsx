import LogoutButton from './LogoutButton.jsx'
import {
    useCallback,
    useEffect,
    useLayoutEffect,
    useRef,
} from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import profile from '../asset/profile.png'
import logo from '../asset/logo.png'

import boxTab from '../asset/ui/boxTab.png'
import rentalsTab from '../asset/ui/rentalsTab.png'
import guideTab from '../asset/ui/guideTab.png'
import inquiryTab from '../asset/ui/inquiryTab.png'
import userIcon from '../asset/ui/user.png'

const menus = [
    { name: '물품 대여', path: '/', icon: boxTab },
    { name: '내 대여 현황', short: '대여 현황', path: '/rentals', icon: rentalsTab },
    { name: '이용 안내', path: '/guide', icon: guideTab },
    { name: '문의', path: '/inquiries', icon: inquiryTab },
]

export default function StudentHeader() {
    const { pathname } = useLocation()

    // 메뉴 영역, 각 메뉴, 밑줄 요소를 기억
    const navRef = useRef(null)
    const itemRefs = useRef([])
    const underlineRef = useRef(null)

    // 현재 주소에 해당하는 메뉴 찾기
    const activeIndex = menus.findIndex((menu) => {
        if (menu.path === '/') {
            return pathname === '/'
        }

        return (
            pathname === menu.path ||
            pathname.startsWith(`${menu.path}/`)
        )
    })

    // 선택된 메뉴 아래로 밑줄 이동
    const updateUnderline = useCallback(() => {
        const nav = navRef.current
        const underline = underlineRef.current
        const activeItem = itemRefs.current[activeIndex]

        if (!nav || !underline) return

        if (!activeItem) {
            underline.style.opacity = '0'
            return
        }

        const navRect = nav.getBoundingClientRect()
        const itemRect = activeItem.getBoundingClientRect()

        Object.assign(underline.style, {
            transform: `translateX(${itemRect.left - navRect.left}px)`,
            width: `${itemRect.width}px`,
            opacity: '1',
        })
    }, [activeIndex])

    // 메뉴가 바뀌면 화면에 그리기 전에 위치 계산
    useLayoutEffect(() => {
        updateUnderline()
    }, [updateUnderline])

    // 화면 크기나 폰트가 바뀌면 다시 계산
    useEffect(() => {
        let active = true

        const observer = new ResizeObserver(updateUnderline)

        if (navRef.current) {
            observer.observe(navRef.current)
        }

        itemRefs.current.forEach((item) => {
            if (item) observer.observe(item)
        })

        document.fonts.ready.then(() => {
            if (active) updateUnderline()
        })

        return () => {
            active = false
            observer.disconnect()
        }
    }, [updateUnderline])

    return (
        <header className="w-full border-b border-gray-100 bg-white">
            <div
                className="
                    mx-auto flex max-w-7xl flex-wrap
                    items-center justify-between
                    gap-x-6 gap-y-3 px-5 py-3 md:px-6
                    lg:h-16 lg:flex-nowrap lg:py-0
                "
            >
                {/* 로고 */}
                <Link
                    to="/"
                    aria-label="빌리지 홈"
                    className="shrink-0"
                >
                    <img
                        src={logo}
                        alt="빌리지"
                        className="w-26 md:w-32"
                    />
                </Link>

                {/* 데스크톱 메뉴 */}
                <div
                    className="
                        order-3 hidden w-full min-w-0 overflow-x-auto md:block
                        lg:order-2 lg:w-auto
                    "
                >
                    <nav
                        ref={navRef}
                        aria-label="학생 메뉴"
                        className="
                            relative mx-auto flex w-fit
                            items-center gap-8 pb-1 lg:gap-10
                        "
                    >
                        {menus.map((menu, index) => (
                            <NavLink
                                key={menu.path}
                                to={menu.path}
                                end={menu.path === '/'}
                                caseSensitive
                                ref={(element) => {
                                    itemRefs.current[index] = element
                                }}
                                className={`
                                    whitespace-nowrap text-[15px] font-bold leading-6
                                    transition-colors duration-200
                                    ${
                                        activeIndex === index
                                            ? 'text-[#A175FF]'
                                            : 'text-black hover:text-[#A175FF]'
                                    }
                                `}
                            >
                                {menu.name}
                            </NavLink>
                        ))}

                        {/* 메뉴 사이를 이동하는 밑줄 하나 */}
                        <span
                            ref={underlineRef}
                            aria-hidden="true"
                            className="
                                pointer-events-none absolute bottom-0 left-0
                                h-0.5 w-0 rounded-full bg-[#A175FF] opacity-0
                                transition-[transform,width,opacity]
                                duration-300 ease-in-out
                                motion-reduce:transition-none
                            "
                        />
                    </nav>
                </div>

                {/* 오른쪽 계정 영역 */}
                <div className="order-2 flex shrink-0 items-center gap-3 lg:order-3">
                    <Link
                        to="/mypage" aria-label="마이페이지"
                        className="flex items-center gap-3 max-md:size-9 max-md:justify-center max-md:rounded-full max-md:border max-md:border-[#d1bfff]"
                    >
                        <img src={profile} alt="" className="hidden size-9 md:block" />
                        <img src={userIcon} alt="" className="size-5 md:hidden" />
                        <span className="hidden text-[15px] md:inline">마이페이지</span>
                    </Link>
                    <div className="hidden md:block"><LogoutButton /></div>
                </div>
            </div>
            <nav aria-label="학생 하단 메뉴" className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-[#ebeaf1] bg-white px-2 pb-[calc(12px+env(safe-area-inset-bottom))] md:hidden">
                {menus.map(menu => <NavLink key={menu.path} to={menu.path} end={menu.path === '/'}
                    className="flex h-[65px] flex-col items-center justify-center gap-1 text-[11px] font-medium text-[#74747e] aria-[current=page]:font-bold aria-[current=page]:text-[#905bff]">
                    <span aria-hidden="true" className="size-6 bg-current mask-contain mask-no-repeat" style={{ maskImage: 'url(' + menu.icon + ')' }} />
                    {menu.short || menu.name}
                </NavLink>)}
            </nav>
        </header>
    )
}
