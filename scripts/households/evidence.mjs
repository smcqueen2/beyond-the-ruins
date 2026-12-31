// Apply the same rule to authored records and to data read back from the page.
export function evidenceURL(value) {
  if (typeof value !== 'string') return
  let url
  try { url = new URL(value) } catch { return }
  if (url.protocol !== 'https:' || url.username || url.password) return
  return url.href
}
