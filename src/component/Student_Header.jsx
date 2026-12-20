import LogoutButton from './LogoutButton.jsx'
import {
    useCallback,
    useEffect,
    useLayoutEffect,
    useRef,
} from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import logo from '../asset/logo.svg'

const menus = [
    { name: '물품 대여', path: '/' },
    { name: '내 대여 현황', path: '/rentals' },
    { name: '이용 안내', path: '/guide' },
    { name: '문의', path: '/inquiries' },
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
                    gap-x-6 gap-y-3 px-6 py-3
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
                        className="w-32"
                    />
                </Link>

                {/* 메뉴: 작은 화면에서는 아래 줄에 표시 */}
                <div
                    className="
                        order-3 w-full min-w-0 overflow-x-auto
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
                        to="/mypage"
                        className="flex items-center gap-3"
                    >
                        <span
                            className="
                                flex size-9 items-center justify-center
                                rounded-full border border-gray-300
                                text-[#351080]
                            "
                        >
                            <svg
                                viewBox="0 0 24 24"
                                className="size-6"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.8"
                                strokeLinecap="round"
                                aria-hidden="true"
                            >
                                <circle cx="12" cy="7" r="4" />
                                <path d="M4 21v-2a8 8 0 0 1 16 0v2" />
                            </svg>
                        </span>
                        <span className="text-[15px]">마이페이지</span>
                    </Link>
                    <LogoutButton />
                </div>
            </div>
        </header>
    )
}
