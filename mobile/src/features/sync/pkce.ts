import * as Crypto from 'expo-crypto'

/** bytes → base64url without padding */
export function b64url(bytes: Uint8Array) {
  let bin = ''
  for (const b of bytes) bin += String.fromCharCode(b)
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

export const randomString = (bytes = 32) => b64url(Crypto.getRandomBytes(bytes))

/** RFC 7636 S256 challenge */
export async function challengeFor(verifier: string) {
  const b64 = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, verifier, { encoding: Crypto.CryptoEncoding.BASE64 })
  return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}
