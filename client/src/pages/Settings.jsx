import { useEffect, useState } from 'react'
import { SaveIcon, UserRoundIcon } from 'lucide-react'
import api from '../api/axios'
import toast from 'react-hot-toast'
import { useAuth } from '../context/Authcontext.jsx'
import ChangePassword from '../components/ChangePassword.jsx'

function Settings() {
  const { user: currentUser, updateUser } = useAuth()
  const isAdmin = currentUser?.role === 'ADMIN'
  const [profile, setProfile] = useState({ fullName: '', email: '', position: '', bio: '' })
  const [profileLoading, setProfileLoading] = useState(true)
  const [profileError, setProfileError] = useState('')
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    let active = true
    api.get('/profile')
      .then(({ data }) => {
        if (!active) return
        setProfile({
          fullName: [data.firstName, data.lastName].filter(Boolean).join(' '),
          email: data.email || '',
          position: data.position || '',
          bio: data.bio || '',
        })
        updateUser({ firstName: data.firstName, lastName: data.lastName, email: data.email })
      })
      .catch((error) => {
        if (active) setProfileError(error.response?.data?.error || error.message || 'Failed to load profile')
      })
      .finally(() => {
        if (active) setProfileLoading(false)
      })
    return () => { active = false }
  }, [updateUser])

  const updateProfileField = (field, value) => {
    setProfile((current) => ({ ...current, [field]: value }))
    setSaved(false)
  }

  const handleSave = async (event) => {
    event.preventDefault()
    setSaved(false)
    setProfileError('')
    const [firstName, ...lastNameParts] = profile.fullName.trim().split(/\s+/)
    setSaving(true)
    try {
      const { data } = await api.put('/profile', {
        firstName,
        lastName: lastNameParts.join(' '),
        email: profile.email.trim(),
        position: profile.position.trim(),
        bio: profile.bio.trim(),
      })
      const updatedProfile = data.profile
      setProfile((current) => ({
        ...current,
        fullName: [updatedProfile.firstName, updatedProfile.lastName].filter(Boolean).join(' '),
        email: updatedProfile.email,
        position: updatedProfile.position || '',
        bio: updatedProfile.bio || '',
      }))
      updateUser({
        firstName: updatedProfile.firstName,
        lastName: updatedProfile.lastName,
        email: updatedProfile.email,
      })
      setSaved(true)
      toast.success('Profile updated')
    } catch (error) {
      setProfileError(error.response?.data?.error || error.message || 'Failed to save profile')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="animate-fade-in">
      <div className="mb-7">
        <h1 className="page-title">Settings</h1>
        <p className="page-subtitle">Manage your account and preferences.</p>
      </div>

      <div className="space-y-5">
        {!isAdmin && (
          <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
          <div className="flex items-center gap-2.5 border-b border-slate-100 px-5 py-4 sm:px-6">
            <UserRoundIcon className="size-4 text-slate-500" />
            <h2 className="font-semibold text-slate-900">Public Profile</h2>
          </div>
          {profileLoading ? (
            <p className="px-5 py-8 text-sm text-slate-500 sm:px-6">Loading profile...</p>
          ) : profileError && !profile.fullName ? (
            <p className="px-5 py-8 text-sm text-rose-600" role="alert">{profileError}</p>
          ) : <form onSubmit={handleSave}>
            <div className="grid gap-x-5 gap-y-4 px-5 py-5 sm:grid-cols-2 sm:px-6">
              <label className="block text-sm font-medium text-slate-700">
                Full Name
                <input
                  type="text"
                  required
                  maxLength={100}
                  value={profile.fullName}
                  onChange={(event) => updateProfileField('fullName', event.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm font-normal text-slate-800 focus:border-indigo-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </label>
              <label className="block text-sm font-medium text-slate-700">
                Email
                <input
                  type="email"
                  required
                  maxLength={254}
                  value={profile.email}
                  onChange={(event) => updateProfileField('email', event.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm font-normal text-slate-800 focus:border-indigo-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </label>
              <label className="block text-sm font-medium text-slate-700 sm:col-span-2">
                Position
                <input
                  type="text"
                  maxLength={100}
                  value={profile.position}
                  onChange={(event) => updateProfileField('position', event.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm font-normal text-slate-800 focus:border-indigo-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </label>
              <label className="block text-sm font-medium text-slate-700 sm:col-span-2">
                Bio
                <textarea
                  rows={4}
                  maxLength={500}
                  value={profile.bio}
                  onChange={(event) => updateProfileField('bio', event.target.value)}
                  placeholder="Write a brief bio..."
                  className="mt-1.5 w-full resize-y rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm font-normal text-slate-800 placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
                <span className="mt-1.5 block text-xs font-normal text-slate-400">
                  This will be displayed on your profile.
                </span>
              </label>
            </div>
            <div className="flex flex-col-reverse items-start justify-between gap-3 border-t border-slate-100 bg-slate-50/60 px-5 py-4 sm:flex-row sm:items-center sm:px-6">
              <p role={profileError ? 'alert' : 'status'} aria-live="polite" className={`text-sm ${profileError ? 'text-rose-600' : 'text-emerald-700'}`}>
                {profileError || (saved ? 'Changes saved.' : '')}
              </p>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-indigo-500/25"
              >
                <SaveIcon className="size-4" />
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>}
          </section>
        )}

        <ChangePassword />
      </div>
    </div>
  )
}

export default Settings
