const dateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

/** "22 December 2026". Frontmatter dates are calendar days, so format in UTC. */
export function formatDate(iso: string): string {
  return dateFormat.format(new Date(iso));
}
