export const DEPARTMENTS = [
  'Engineering',
  'Human Resources',
  'Marketing',
  'Sales',
  'Finance',
  'Operations',
  'IT Support',
  'Customer Success',
  'Product Management',
  'Design',
]

export function getWorkingHoursDisplay(record) {
  if (record.workingHours != null) {
    const hours = Math.floor(record.workingHours)
    const minutes = Math.round((record.workingHours - hours) * 60)
    return `${hours}h ${minutes}m`
  }
  if (record.checkIn && !record.checkOut) {
    const diffHours = (Date.now() - new Date(record.checkIn).getTime()) / (1000 * 60 * 60)
    const hours = Math.floor(diffHours)
    const minutes = Math.round((diffHours - hours) * 60)
    return `${hours}h ${minutes}m (ongoing)`
  }
  return '—'
}

export function getDayTypeDisplay(record) {
  if (record.dayType) {
    const classes = {
      'Full Day': 'badge-success',
      'Three Quarter Day': 'bg-blue-100 text-blue-700',
      'Half Day': 'badge-warning',
      'Short Day': 'badge-danger',
    }
    return {
      label: record.dayType,
      className: classes[record.dayType] || 'bg-slate-100 text-slate-600',
    }
  }
  if (record.checkIn && !record.checkOut) {
    return { label: 'In Progress', className: 'bg-indigo-100 text-indigo-700' }
  }
  return { label: '—', className: '' }
}
