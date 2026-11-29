// Innehållskontroll: bucketen litar på filtypen som webbläsaren anger, så här läses filens början.
const PDF_SIGNATURE = '%PDF-'

export function isPdf(bytes: Uint8Array): boolean {
  if (bytes.length < PDF_SIGNATURE.length) return false
  return [...PDF_SIGNATURE].every((char, i) => bytes[i] === char.charCodeAt(0))
}

/** Avkodar base64 utan Node-API:er; null om strängen inte är giltig base64. */
export function fromBase64(value: string): Uint8Array | null {
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(value) || value.length % 4 !== 0) return null
  try {
    const binary = atob(value)
    const bytes = new Uint8Array(binary.length)
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
    return bytes
  } catch {
    return null
  }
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
