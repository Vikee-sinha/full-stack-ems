import { useState } from 'react'
import { LockKeyholeIcon, XIcon } from 'lucide-react'
import api from '../api/axios'
import toast from 'react-hot-toast'

const EMPTY_FORM = { currentPassword: '', newPassword: '', confirmPassword: '' }

const ChangePassword = () => {
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState(EMPTY_FORM)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const closeDialog = () => {
    if (loading) return
    setOpen(false)
    setForm(EMPTY_FORM)
    setError('')
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')

    if (form.newPassword !== form.confirmPassword) {
      setError('New passwords do not match.')
      return
    }

    setLoading(true)
    try {
      await api.post('/auth/change-password', {
        currentPassword: form.currentPassword,
        newPassword: form.newPassword,
      })
      setOpen(false)
      setForm(EMPTY_FORM)
      toast.success('Password updated')
    } catch (requestError) {
      setError(requestError.response?.data?.error || requestError.message || 'Failed to change password')
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <section className="flex max-w-md items-center justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-5">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-slate-50 text-slate-600">
            <LockKeyholeIcon className="size-5" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Password</h2>
            <p className="mt-0.5 text-xs text-slate-500">Update your account password.</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => { setError(''); setOpen(true) }}
          className="shrink-0 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
        >
          Change
        </button>
      </section>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeDialog()
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="change-password-title"
            className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl sm:p-6"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="change-password-title" className="font-semibold text-slate-900">Change password</h2>
                <p className="mt-2 text-sm leading-6 text-slate-600">Enter your current password and choose a new one.</p>
              </div>
              <button
                type="button"
                aria-label="Close change password dialog"
                onClick={closeDialog}
                disabled={loading}
                className="flex size-8 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 disabled:opacity-50"
              >
                <XIcon className="size-4" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              {[
                ['currentPassword', 'Current password', 'current-password'],
                ['newPassword', 'New password', 'new-password'],
                ['confirmPassword', 'Confirm new password', 'new-password'],
              ].map(([field, label, autoComplete]) => (
                <label key={field} className="block text-sm font-medium text-slate-700">
                  {label}
                  <input
                    type="password"
                    required
                    minLength={field === 'currentPassword' ? undefined : 8}
                    autoComplete={autoComplete}
                    value={form[field]}
                    onChange={(event) => setForm((current) => ({ ...current, [field]: event.target.value }))}
                    className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </label>
              ))}
              {error && <p role="alert" className="text-sm text-rose-600">{error}</p>}
              <div className="flex justify-end gap-3">
                <button type="button" disabled={loading} onClick={closeDialog} className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50">
                  Cancel
                </button>
                <button type="submit" disabled={loading} className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60">
                  {loading ? 'Updating...' : 'Update password'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </>
  )
}

export default ChangePassword
