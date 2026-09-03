import NepaliDate from 'nepali-date-converter'

/**
 * Formats a given Date object or ISO string into a Bikram Sambat (B.S.) date string.
 * Format: DD MMM YYYY (e.g., 25 Jestha 2083)
 */
export function formatDateBS(dateString: string | Date | null | undefined): string {
  if (!dateString) return 'N/A'
  
  try {
    const date = new Date(dateString)
    const nepaliDate = new NepaliDate(date)
    return nepaliDate.format('DD MMMM YYYY')
  } catch (error) {
    console.error('Error formatting Nepali date:', error)
    return 'Invalid Date'
  }
}

/**
 * Gets today's date in Bikram Sambat (B.S.)
 */
export function getTodayBS(): string {
  return new NepaliDate().format('DD MMMM YYYY')
}

/**
 * Gets the raw NepaliDate instance for today
 */
export function getTodayNepaliDate(): NepaliDate {
  return new NepaliDate()
}
