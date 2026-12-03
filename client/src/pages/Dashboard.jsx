import { useEffect, useState } from 'react'
import EmployeeDashboard from '../components/EmployeeDashboard'
import AdminDashboard from '../components/AdminDashboard'
import api from '../api/axios'
import toast from 'react-hot-toast'
import Loading from '@/components/Loading'

const Dashboard = () => {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    api.get('/dashboard')
      .then((res) => setData(res.data))
      .catch((err) => {
        const message =
          err.response?.data?.error ||
          err.message ||
          'Unable to load dashboard data.'
        setError(message)
        toast.error(message)
      })
      .finally(() => setLoading(false))
  }, [])

  if (loading) {
    return <Loading/>
  }

  if (error || !data) {
    return (
      <p role="alert" className="text-sm text-rose-600">
        {error || 'Dashboard data is not available.'}
      </p>
    )
  }

  if (data.role === 'ADMIN') {
    return <AdminDashboard data={data} />
  }

  if (data.role === 'EMPLOYEE') {
    return <EmployeeDashboard data={data} />
  }

  return (
    <p role="alert" className="text-sm text-rose-600">
      The server returned invalid dashboard data.
    </p>
  )
}

export default Dashboard