import { useEffect, useState } from 'react'
import { Link, useLocation , useNavigate} from 'react-router-dom'
import { CalendarIcon, ChevronRightIcon, DollarSignIcon, FileTextIcon, LayoutGridIcon, Loader2, LogOutIcon, MenuIcon, SettingsIcon, UserIcon , XIcon } from 'lucide-react'
import { useAuth } from '../context/Authcontext.jsx'
import api from '../api/axios'
import { clearCurrentUser } from '../auth'

const Sidebar = () => {
    const { pathname } = useLocation()
    const [userName, setUserName] = useState('')
    const [mobileOpen, setMobileOpen] = useState(false)
    const {user, loading , logout} = useAuth()

    useEffect(()=>{
        if (user?.firstName) {
            setUserName([user.firstName, user.lastName].filter(Boolean).join(' '))
            return
        }
        api.get("/profile")
            .then(({ data }) => {
                if (data.firstName) {
                    setUserName([data.firstName, data.lastName].filter(Boolean).join(' '))
                }
            })
            .catch((error) => {
                console.error('Failed to load profile:', error)
            })
    },[user?.firstName, user?.lastName])

    //close mobile sidebar on route change
    useEffect(()=>{
        setMobileOpen(false)
    },[pathname])

    const role = user?.role || "EMPLOYEE";
    const navItems = [
        {name: "Dashboard", href: "/dashboard", icon: LayoutGridIcon},
        role === "ADMIN" ? 
        {name: "Employee", href: "/employees", icon: UserIcon} :
        {name: "Attendance", href:"/attendance", icon: CalendarIcon},
        {name: "Leaves", href:"/leaves", icon: FileTextIcon},
        {name: "Payslips", href:"/payslips", icon: DollarSignIcon},
        {name: "Settings", href:"/settings", icon: SettingsIcon}, 
    ]
    const navigate = useNavigate()
    const handleLogout = () => {
        logout()
        clearCurrentUser()
        navigate('/login', { replace: true })
    }

    const sidebarContent =(
        <>
        {/* Brand header */}
        <div className='px-5 pt-6 pb-5 border-b border-white/6 '>
            <div className='flex items-center justify-between'>
                <div className='flex items-center gap-3'>
                    <UserIcon className='text-white size-7'/>
                    <div>
                        <p className='font-semibold text-[13px] text-white tracking-wide'>Employee MS</p>
                        <p className='text-[11px] text-slate-500 font-medium ' >Management system</p>
                    </div>
                </div>
                {/* close button on mobile */}
                    <button onClick={()=>setMobileOpen(false)} className='lg:hidden text-slate-400 hover:text-white p-1'>
                        <XIcon size={20}/>
                    </button>

            </div>
        </div>

        {/* User profile card */}
        {userName &&(
            <div className='mx-3 mt-4 mb-1 p-3 rounded-lg bg-white/3 border border-white/4'>
                <div className='flex items-center gap-3'>
                    <div className='w-9 h-9 rounded-lg bg-slate-800 flex items-center justify-center ring-1 ring-white/10 shrink-0'>
                        <span className='text-slate-400 text-xs font-semibold'>
                            {userName.charAt(0).toUpperCase()}
                        </span>
                    </div>
                    <div className='min-w-0'>
                        <p className='text-[13px] font-medium text-slate-200 truncate'>{userName}</p>
                        <p className='text-[11px] text-slate-500 truncate'>{role === "ADMIN"? "administrator" : "Employee"}</p>
                    </div>
                </div>
            </div>
        )}

        {/* Section label */}
        <div className='px-5 pt-5 pb-2'>
            <p className='text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-500'>Navigation</p>
        </div>

        {/* Navigation List  */}
        <div className='flex-1 px-3 space-y-0.5 overflow-y-auto'>
            {loading ?(
                <div className='flex items-center justify-center gap-2 py-3'>
                    <Loader2 className='animate-spin w-4 h-4'/>
                    <span className='ml-2 text-slate-400 text-[13px]'>Loading...</span>
                </div>
            ):(
                navItems.map((item) => {
                const isActive = pathname.startsWith(item.href)
                return(
                    <Link key={item.href} to={item.href} className={`group relative flex items-center gap-3 rounded-md px-3 py-2.5 text-[13px] font-medium transition-all duration-150 relative ${isActive ? "bg-indigo-500/12 text-indigo-300" : "text-slate-300 hover:text-white hover:bg-white/4"}`}>
                    {isActive && <div className='absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-indigo-500'/>}
                    <item.icon className={`h-[17px] w-[17px] shrink-0 ${isActive ? "text-indigo-300" : "text-slate-400 group-hover:text-slate-300"}`}/>
                    <span className='flex-1'>{item.name}</span>
                    {isActive && <ChevronRightIcon className='w-3.5 h-3.5 text-indigo-500/50'/>}
                    </Link>
                )}
            )
            )}
        </div>

        {/* Logout */}
        <div className='p-3 border-t border-white/6'>
            <button onClick={handleLogout} className='flex items-center gap-3 w-full px-3 py-2.5 rounded-md text-[13px] font-medium text-slate-400 hover:text-rose-400 hover:bg-rose-500/8 transition-all duration-150'>
                <LogOutIcon className='w-[17px] h-[17px]'/>
                <span>Log out</span>

            </button>

        </div>
        </>
    )

  return (
    <>
        {/* Mobile hamburger button */}
        <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation menu"
            aria-expanded={mobileOpen}
            className='fixed left-4 top-4 z-50 rounded-lg border border-white/10 bg-slate-900 p-2 text-white shadow-lg lg:hidden'
        >
            <MenuIcon size={20} />
        </button>

        {/* Mobile overlay */}
        {mobileOpen && (
            <button
                type="button"
                aria-label="Close navigation menu"
                className='fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden'
                onClick={() => setMobileOpen(false)}
            />
        )}

        {/* Sidebar - desktop */}
        <aside className='hidden h-full w-64 shrink-0 flex-col border-r border-white/10 bg-linear-to-b from-slate-900 via-slate-900 to-slate-950 text-white lg:flex'>
            {sidebarContent}
        </aside>

        {/* Sidebar - mobile */}
        <aside
            aria-label="Mobile navigation"
            aria-hidden={!mobileOpen}
            className={`fixed inset-y-0 left-0 z-50 flex w-72 max-w-[85vw] flex-col overflow-y-auto border-r border-white/10 bg-linear-to-b from-slate-900 via-slate-900 to-slate-950 text-white shadow-2xl transition-transform duration-300 ease-in-out lg:hidden ${
                mobileOpen ? 'translate-x-0' : '-translate-x-full'
            }`}
        >
            {sidebarContent}
        </aside>
    </>
  )
}

export default Sidebar
