import  Sidebar  from '../components/Sidebar'
import { Navigate ,Outlet } from 'react-router-dom'
import { useAuth } from '../context/Authcontext'
import Loading from '../components/Loading'


const Layout = () => {
  const { user, loading } = useAuth();
  if(loading)return <Loading />
  if(!user)return <Navigate to="/login" replace />

  return (
    <div className="flex h-screen bg-linear-to-br from-slate-50 via-white to-indigo-50/30">
      <Sidebar/>
      <main className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-7xl px-4 pt-16 py-8 sm:px-6 lg:px-8" >
          <Outlet />
        </div>
      </main>
    </div>
  )
}

export default Layout