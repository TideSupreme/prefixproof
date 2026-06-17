export const TIDE_TAG = 'message'

export type StoredEnvelope = {
  proofId: string
  blob: string
  createdAt: string
  kind: string
}

export type LedgerRecord = Record<string, string | number | boolean | null | undefined>

export function getOperatorId(getValueFromIdToken: (key: string) => string | undefined | null) {
  return getValueFromIdToken('vuid') || getValueFromIdToken('preferred_username') || 'demo-operator'
}

export function storageKey(kind: string, operatorId: string) {
  return `prefixproof:${kind}:${operatorId}`
}

export function readEnvelopes(kind: string, operatorId: string): StoredEnvelope[] {
  if (typeof window === 'undefined') return []
  try {
    return JSON.parse(localStorage.getItem(storageKey(kind, operatorId)) || '[]')
  } catch {
    return []
  }
}

export function appendEnvelope(kind: string, operatorId: string, envelope: StoredEnvelope) {
  if (typeof window === 'undefined') return
  const current = readEnvelopes(kind, operatorId)
  localStorage.setItem(storageKey(kind, operatorId), JSON.stringify([envelope, ...current].slice(0, 12)))
}

export function makeProofId(record: LedgerRecord) {
  const input = JSON.stringify(record)
  let hash = 0
  for (let i = 0; i < input.length; i += 1) {
    hash = (hash * 31 + input.charCodeAt(i)) | 0
  }
  return `pp-${Math.abs(hash).toString(16).padStart(8, '0')}`
}

export async function sealRecord(
  kind: string,
  operatorId: string,
  record: LedgerRecord,
  doEncrypt: (items: { data: string; tags: string[] }[]) => Promise<string[]>,
) {
  const proofId = makeProofId({ ...record, kind, operatorId })
  const createdAt = new Date().toISOString()
  const payload = JSON.stringify({ ...record, proofId, kind, operatorId, createdAt })
  const [blob] = await doEncrypt([{ data: payload, tags: [TIDE_TAG] }])
  const envelope = { proofId, blob, createdAt, kind }
  appendEnvelope(kind, operatorId, envelope)
  return { envelope, payload: JSON.parse(payload) as LedgerRecord }
}

export async function openEnvelopes(
  envelopes: StoredEnvelope[],
  doDecrypt: (items: { encrypted: string; tags: string[] }[]) => Promise<unknown[]>,
) {
  const opened: LedgerRecord[] = []
  for (const envelope of envelopes) {
    try {
      const [plain] = await doDecrypt([{ encrypted: envelope.blob, tags: [TIDE_TAG] }])
      opened.push(JSON.parse(String(plain)))
    } catch {
      opened.push({ proofId: envelope.proofId, status: 'ciphertext present; unlock unavailable' })
    }
  }
  return opened
}

export function latestByPrefix(records: LedgerRecord[], prefix: string) {
  return records.find((record) => String(record.prefix || '').trim() === prefix.trim())
}

export function isExpired(expiresAt?: string | number | boolean | null) {
  if (!expiresAt) return false
  const time = Date.parse(String(expiresAt))
  return Number.isFinite(time) && time < Date.now()
}
