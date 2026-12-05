import { getDb } from './mock-db'

/** Generates an anonymous case reference such as DMT-4821. Never derived from personal data. */
export function generateCaseCode(): string {
  const taken = new Set(getDb().cases.map((c) => c.code))
  let code = ''
  do {
    const n = crypto.getRandomValues(new Uint16Array(1))[0] % 9000
    code = `DMT-${1000 + n}`
  } while (taken.has(code))
  return code
}
