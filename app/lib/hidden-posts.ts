const MAX_HIDDEN_POSTS = 250

export function addHiddenPost(ids: Array<number>, id: number): Array<number> {
  let hidden = new Set(ids)
  hidden.add(id)
  return [...hidden].slice(-MAX_HIDDEN_POSTS)
}
