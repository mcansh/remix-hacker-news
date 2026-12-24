export function storyUrl(value: string | null | undefined) {
  if (!value) return
  let url = URL.parse(value)
  if (url?.protocol === "https:" || url?.protocol === "http:") return url.href
}
