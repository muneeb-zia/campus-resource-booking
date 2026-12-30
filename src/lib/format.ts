const dateTime = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'Asia/Karachi', // the server runs in UTC, the campus does not
});

export const formatDateTime = (iso: string) => dateTime.format(new Date(iso));
export const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;
