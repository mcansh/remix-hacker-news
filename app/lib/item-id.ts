import * as s from "remix/data-schema"

function isItemId(value: number) {
  return Number.isSafeInteger(value) && value > 0
}

export const itemId = s.number().refine(isItemId, "Invalid item ID")
export const itemIdText = s
  .string()
  .refine((value) => /^[1-9]\d*$/.test(value) && isItemId(Number(value)), "Invalid item ID")
  .transform(Number)
