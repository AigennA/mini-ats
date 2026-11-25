// Innehållskontroll: bucketen litar på filtypen som webbläsaren anger, så här läses filens början.
const PDF_SIGNATURE = '%PDF-'

export function isPdf(bytes: Uint8Array): boolean {
  if (bytes.length < PDF_SIGNATURE.length) return false
  return [...PDF_SIGNATURE].every((char, i) => bytes[i] === char.charCodeAt(0))
}

/** Base64 utan Node-API:er (fungerar i Deno och i testerna). Bitvis, så att stora filer inte spränger stacken. */
export function toBase64(bytes: Uint8Array): string {
  const CHUNK = 0x8000
  let binary = ''
  for (let i = 0; i < bytes.length; i += CHUNK) {
    binary += String.fromCharCode(...bytes.subarray(i, i + CHUNK))
  }
  return btoa(binary)
}
