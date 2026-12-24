const MAX_HIDDEN_POSTS = 250
// Leave room for base64 expansion, session metadata, the signature and cookie attributes.
const MAX_HIDDEN_JSON_BYTES = 2500

export function addHiddenPost(ids: Array<number>, id: number): Array<number> {
  let hidden = [...new Set([...ids, id])].slice(-MAX_HIDDEN_POSTS)
  let bytes = JSON.stringify(hidden).length
  let first = 0
  while (bytes > MAX_HIDDEN_JSON_BYTES) {
    bytes -= String(hidden[first]).length + 1
    first++
  }
  return hidden.slice(first)
}

export function removeHiddenPost(ids: Array<number>, id: number): Array<number> {
  return ids.filter((hiddenId) => hiddenId !== id)
}
