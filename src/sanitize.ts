import sanitizeHtml from "sanitize-html"

const SANITIZE_OPTIONS: sanitizeHtml.IOptions = {
  allowedTags: [],
  allowedAttributes: {},
  disallowedTagsMode: "discard",
  allowedSchemes: [],
  allowedSchemesByTag: {},
}

export function sanitize(val: string | null | undefined): string {
  if (!val) return ""
  return sanitizeHtml(val, SANITIZE_OPTIONS).trim()
}

export function sanitizeOptional(val: string | null | undefined): string | undefined {
  if (!val) return undefined
  const cleaned = sanitizeHtml(val, SANITIZE_OPTIONS).trim()
  return cleaned || undefined
}
