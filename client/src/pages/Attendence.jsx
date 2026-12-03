import { useCallback, useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import api from '../api/axios'
import AttendenceHistory from '../components/attencence/AttendenceHistory'
import AttendenceStats from '../components/attencence/AttendenceStats'
import CheckInButton from '../components/attencence/checkInButton'

const Attendence = () => {
  const [history, setHistory] = useState([])
  const [todayRecord, setTodayRecord] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const fetchData = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const { data } = await api.get('/attendance')
      setHistory(data.data || [])
      setTodayRecord(data.todayRecord || null)
    } catch (requestError) {
      const message = requestError.response?.data?.error || requestError.message || 'Failed to load attendance'
      setError(message)
      toast.error(message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <h1 className="page-title">Attendance</h1>
        <p className="page-subtitle">Track your work hours and daily check-ins</p>
      </div>

      {loading ? (
        <div className="py-12 text-center text-slate-500">Loading attendance...</div>
      ) : error ? (
        <div className="mb-8 rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center" role="alert">
          <p className="text-sm text-rose-700">{error}</p>
          <button type="button" onClick={fetchData} className="mt-4 rounded-lg border border-rose-200 bg-white px-4 py-2 text-sm font-medium text-rose-700 hover:bg-rose-100">
            Try again
          </button>
        </div>
      ) : (
        <>
          <div className="mb-8">
            <CheckInButton todayRecord={todayRecord} onAction={fetchData} />
          </div>
          <AttendenceStats history={history} />
          <AttendenceHistory history={history} />
        </>
      )}
    </div>
  )
}

export default Attendence
