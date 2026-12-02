"use client";

import { useSearchParams, usePathname, useRouter } from "next/navigation";
import { useState, useEffect, useRef, Suspense } from "react";
import Link from "next/link";
import Image from "next/image";
import { getRole, logout } from "@/functions/actions";
import { PopUpComponent, usePopUp } from "./PopUpComponent";

export const portfolioNavigation = [
    { label: "HOME", href: "/" },
    { label: "CASE STORIES", href: "/case-stories" },
    { label: "EXPLORATIONS", href: "/explorations" },
    { label: "CONTACT", href: "/contact" },
];

function PortfolioTabs({ active }: { active?: string }) {
    return <nav className="portfolio-tabs" aria-label="Main navigation">
        {portfolioNavigation.map(({ href, label }) => <Link className="text-navigation" key={href} href={href} aria-current={active && (href === "/" ? active === "/" : active.startsWith(href)) ? "page" : undefined}>{label}</Link>)}
    </nav>;
}

function ActivePortfolioNavigation() {
    const pathname = usePathname();
    const active = pathname === "/login" ? "/case-stories" : pathname;
    return <PortfolioTabs active={active} />;
}

export function PortfolioNavigation() {
    return <Suspense fallback={<PortfolioTabs />}><ActivePortfolioNavigation /></Suspense>;
}

const Header = ({ isLoginPage = false, isNewPage = false, newHidden = false }) => {
    const searchParams = useSearchParams();
    const pathname = usePathname();
    const [role, setRole] = useState<"none" | "member" | "admin" | "expired">("none")
    const [dropdown, setDropdown] = useState(false);
    const dropdownRef = useRef(null);
    const parentDropdownRef = useRef(null);
    const [popUp, setPopUp] = usePopUp();
    
    const handleLogOut = (expired: boolean) => {
        logout();
        if (expired) {
            router.push("/?expired=true")
        } else {
            router.push("/")
        }
        setRole("none")
    }

    useEffect(() => {
        const getAccess = async () => {
            setRole(await getRole())
        }

        getAccess();
        
        const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !(dropdownRef.current as any).contains(event.target) && !(parentDropdownRef.current as any).contains(event.target)) {
                setDropdown(false);
            }
        };
        
        document.addEventListener("mousedown", handleClickOutside);
        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, [])
    const router = useRouter();

    const handleEdit = () => {
        setDropdown(false);
        if (searchParams.get("edit") === "true") {
            setPopUp({ message: "You are already in edit mode!", type: "message", duration: 1000 })
            return;
        }
        const editableRoutes = ["/explorations", "/case-stories"]
        if (editableRoutes.map((route) => pathname.startsWith(route)).some((bool) => bool)) {
            if (pathname.startsWith("/case-stories")) {
                router.push(`${pathname}?edit=true`)
            } else if (pathname.startsWith("/explorations")) {
                router.push("/explorations?edit=true")
            }
        } else {
            setPopUp({ message: "Go to the page you want to edit first! To edit project thumbnails or delete projects, go to /case-stories!", type: "message", duration: 2000 })
        }
    }

    const openDropdown = () => {
        if (window.innerWidth > 1024) {
            setDropdown(!dropdown);
        } else {
            setPopUp({ message: "This feature is not available on mobile devices!", type: "message", duration: 1000 })
        }
    }

    const navItems = portfolioNavigation;

    return (
        <>
            <header className="fixed top-0 z-2026 w-full left-[50%] translate-x-[-50%] bg-sage-green-400">
                <nav aria-label="Main navigation" className="flex h-[96px] items-start overflow-hidden bg-sage-green-400">
                    {navItems.map((item, index) => {
                        const isActiveIndex = navItems.findIndex((navItem) => navItem.href === pathname);
                        const isActive = index === isActiveIndex;

                        return (
                            <div
                                key={item.href}
                                style={{ zIndex: isActive ? navItems.length + 1 : navItems.length - index }}
                                className={`relative flex min-w-0 flex-1 flex-col items-start ${index === 0 ? "" : "mr-[-16px]"} ${index === navItems.length - 1 ? "" : "ml-[-16px]"}`}
                            >
                                <Link
                                    href={item.href}
                                    className={`relative z-10 flex h-[48px] w-full items-start justify-center rounded-tr-2xl border-r ${index === 0 || isActive ? "rounded-tl-2xl border-l" : ""} border-t border-monsoon-300 px-8 py-4 ${isActive ? "border-monsoon-700 bg-sage-green-50" : "bg-sage-green-400"}`}
                                >
                                    <span className={`whitespace-nowrap px-4 text-base uppercase tracking-[1.44px] text-navigation ${isActive ? "font-medium text-brick-500" : "font-light text-monsoon-900"}`}>
                                        {item.label}
                                    </span>
                                </Link>
                                <div className={`h-[48px] w-full border-monsoon-700 bg-sage-green-50 ${index === navItems.length - 1 ? "border-r " : " "} ${isActive ? "" : "border-t"}`} />
                            </div>
                        );
                    })}
                </nav>
                <div ref={parentDropdownRef} className="fixed lg:left-[60px] left-[20px]">
                    {(!isNewPage && role === "admin" && !newHidden) && (
                        <>
                            <button className="place-self-center cursor-pointer flex justify-center items-center" onClick={() => { openDropdown() }}>
                                <h5 className="h-[16px]">NEW</h5>
                                <Image
                                    src="/icons/dropdown.svg"
                                    alt="v"
                                    width={32}
                                    height={32}
                                />
                            </button>
                            <div ref={dropdownRef} className={`fixed top-[70px] left-[10px] bg-pale-butter shadow-sm opacity-90 w-[160px] xs-regular rounded-lg p-2 ${dropdown ? "" : "hidden"}`}>
                                <Link className="w-full flex justify-start items-center gap-2 p-2 rounded-lg hover:bg-white hover:cursor-pointer" href="/new?type=project" rel="noopener noreferrer">
                                    <svg xmlns="http://www.w3.org/2000/svg" x="0px" y="0px" width="16" height="16" viewBox="0 0 24 24">
                                        <path fillRule="evenodd" d="M 11 2 L 11 11 L 2 11 L 2 13 L 11 13 L 11 22 L 13 22 L 13 13 L 22 13 L 22 11 L 13 11 L 13 2 Z" />
                                    </svg>
                                    New project
                                </Link>
                                
                                <Link className="w-full flex justify-start items-center gap-2 p-2 rounded-lg hover:bg-white hover:cursor-pointer" href="/new?type=funstuff" rel="noopener noreferrer">
                                    <Image
                                        src="/icons/party.png"
                                        alt="party"
                                        width={16}
                                        height={16}
                                    />
                                    New fun stuff
                                </Link>
                                <button className="w-full flex justify-start items-center gap-2 p-2 rounded-lg hover:bg-white hover:cursor-pointer" onClick={handleEdit}>
                                    <svg xmlns="http://www.w3.org/2000/svg" x="0px" y="0px" width="16" height="16" viewBox="0 0 50 50">
                                        <path d="M 43.125 2 C 41.878906 2 40.636719 2.488281 39.6875 3.4375 L 38.875 4.25 L 45.75 11.125 C 45.746094 11.128906 46.5625 10.3125 46.5625 10.3125 C 48.464844 8.410156 48.460938 5.335938 46.5625 3.4375 C 45.609375 2.488281 44.371094 2 43.125 2 Z M 37.34375 6.03125 C 37.117188 6.0625 36.90625 6.175781 36.75 6.34375 L 4.3125 38.8125 C 4.183594 38.929688 4.085938 39.082031 4.03125 39.25 L 2.03125 46.75 C 1.941406 47.09375 2.042969 47.457031 2.292969 47.707031 C 2.542969 47.957031 2.90625 48.058594 3.25 47.96875 L 10.75 45.96875 C 10.917969 45.914063 11.070313 45.816406 11.1875 45.6875 L 43.65625 13.25 C 44.054688 12.863281 44.058594 12.226563 43.671875 11.828125 C 43.285156 11.429688 42.648438 11.425781 42.25 11.8125 L 9.96875 44.09375 L 5.90625 40.03125 L 38.1875 7.75 C 38.488281 7.460938 38.578125 7.011719 38.410156 6.628906 C 38.242188 6.246094 37.855469 6.007813 37.4375 6.03125 C 37.40625 6.03125 37.375 6.03125 37.34375 6.03125 Z" />
                                    </svg>
                                    Edit this page
                                </button>
                            </div>
                        </>
                    )}
                </div>
            </header>
            <PopUpComponent popUpProps={popUp} />
        </>
    )
};

const HeaderComponent = ({ isLoginPage = false, isNewPage = false, newHidden = false }) => {
    const fallback =  (
        <header className=" w-[100vw] pr-2 h-[40px] lg:h-[70px] fixed z-10 bg-pale-butter flex flex-col justify-center shadow-sm">
            <div className="fixed left-[50%] transform -translate-x-1/2">
                <Link href="/" rel="noopener noreferrer">
                    <h1 className="p-1 hover:cursor-pointer">
                        Juliette Khoo
                    </h1>
                </Link>
            </div>
        </header>
    );

    return (
        <Suspense fallback={fallback}>
            <Header isLoginPage={isLoginPage} isNewPage={isNewPage} newHidden={newHidden} />
        </Suspense>
    )
}

export default HeaderComponent;
