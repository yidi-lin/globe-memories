import { format, parseISO } from 'date-fns'

export function formatMonthYear(ym: string): string {
  // ym = "YYYY-MM"
  try {
    return format(parseISO(`${ym}-01`), 'MMM yyyy')
  } catch {
    return ym
  }
}

export function formatTimeSpan(start: string, end?: string): string {
  if (!end || end === start) return formatMonthYear(start)
  return `${formatMonthYear(start)} – ${formatMonthYear(end)}`
}
