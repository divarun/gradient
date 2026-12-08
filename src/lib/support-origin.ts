export function getSupportOrigin(value: unknown) {
  if (typeof value !== "string" || value.length > 200) return ""
  return /^\/(?:practice|learn|scenarios|missions|dashboard|profile|onboarding)(?:\/[a-z0-9-]+)*\/?$/.test(value) ? value : ""
}
