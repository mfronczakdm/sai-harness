/* Sitecore stores dates at midnight UTC: format in UTC so the day never shifts. */
export const formatNewsDate = (date: Date | null): string =>
  date && !isNaN(date.getTime())
    ? date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        timeZone: 'UTC',
      })
    : '';
