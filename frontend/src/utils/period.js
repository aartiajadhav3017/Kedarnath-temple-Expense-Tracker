import dayjs from 'dayjs'

export function periodRange(period, anchor, custom) {
  if (period === 'complete') return {}
  if (period === 'custom') return custom
  if (!anchor) return {}
  const date = dayjs(anchor)
  if (period === 'daily') return { from: anchor, to: anchor }
  const start = period === 'weekly' ? date.subtract((date.day() + 6) % 7, 'day') : date.startOf(period === 'monthlyPeriod' ? 'month' : 'year')
  const end = period === 'weekly' ? start.add(6, 'day') : date.endOf(period === 'monthlyPeriod' ? 'month' : 'year')
  return { from: start.format('YYYY-MM-DD'), to: end.format('YYYY-MM-DD') }
}
