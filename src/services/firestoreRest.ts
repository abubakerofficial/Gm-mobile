import firebaseConfig from '../../firebase-applet-config.json';

export interface FirestoreRestValue {
  stringValue?: string;
  integerValue?: string;
  doubleValue?: number;
  booleanValue?: boolean;
  timestampValue?: string;
  nullValue?: null;
}

export interface FirestoreRestDocument {
  name?: string;
  fields?: Record<string, FirestoreRestValue>;
}

const DOCS_ROOT = `projects/${firebaseConfig.projectId}/databases/${firebaseConfig.firestoreDatabaseId}/documents`;
const REST_BASE = `https://firestore.googleapis.com/v1/${DOCS_ROOT}`;

export function decodeFirestoreFields(
  fields?: Record<string, FirestoreRestValue>
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  if (!fields) return out;

  for (const [key, val] of Object.entries(fields)) {
    if (!val || typeof val !== 'object') continue;
    if (typeof val.stringValue === 'string') {
      out[key] = val.stringValue;
    } else if (typeof val.booleanValue === 'boolean') {
      out[key] = val.booleanValue;
    } else if (typeof val.integerValue === 'string') {
      const n = Number(val.integerValue);
      if (Number.isFinite(n)) out[key] = n;
    } else if (typeof val.doubleValue === 'number') {
      if (Number.isFinite(val.doubleValue)) out[key] = val.doubleValue;
    } else if (typeof val.timestampValue === 'string') {
      out[key] = val.timestampValue;
    } else if ('nullValue' in val) {
      out[key] = null;
    }
  }
  return out;
}

export function extractDocId(fullName: string): string {
  const parts = fullName.split('/');
  return parts[parts.length - 1] || '';
}

async function fetchJsonWithTimeout(
  url: string,
  body: unknown,
  timeoutMs: number
): Promise<unknown> {
  const controller = new AbortController();
  const timer = globalThis.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      cache: 'no-store',
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    if (!res.ok) return null;
    return await res.json();
  } finally {
    globalThis.clearTimeout(timer);
  }
}

/**
 * Fetches a single public document via Firestore REST batchGet.
 * Uses HTTP 200 even when the document does not yet exist (returns "missing"),
 * avoiding both HTTP 404 console errors and stateful WebChannel/Listen streams.
 */
export async function restBatchGetDoc(
  collectionPath: string,
  docId: string,
  timeoutMs = 6000
): Promise<Record<string, unknown> | null> {
  const payload = await fetchJsonWithTimeout(
    `${REST_BASE}:batchGet`,
    { documents: [`${DOCS_ROOT}/${collectionPath}/${docId}`] },
    timeoutMs
  );
  if (!Array.isArray(payload) || payload.length === 0) return null;
  const entry = payload[0] as { found?: FirestoreRestDocument; missing?: string };
  if (!entry || entry.missing || !entry.found?.fields) return null;
  return decodeFirestoreFields(entry.found.fields);
}

/**
 * Queries public non-hidden products via Firestore REST runQuery.
 * Returns empty array cleanly when no overrides exist, without opening a Listen stream.
 */
export async function restQueryVisibleProducts(
  limitCount = 250,
  timeoutMs = 6000
): Promise<Array<{ id: string; data: Record<string, unknown> }>> {
  const payload = await fetchJsonWithTimeout(
    `${REST_BASE}:runQuery`,
    {
      structuredQuery: {
        from: [{ collectionId: 'products' }],
        where: {
          fieldFilter: {
            field: { fieldPath: 'hidden' },
            op: 'EQUAL',
            value: { booleanValue: false },
          },
        },
        limit: limitCount,
      },
    },
    timeoutMs
  );
  if (!Array.isArray(payload)) return [];

  const results: Array<{ id: string; data: Record<string, unknown> }> = [];
  for (const row of payload) {
    const docEntry = (row as { document?: FirestoreRestDocument })?.document;
    if (!docEntry?.name || !docEntry.fields) continue;
    const id = extractDocId(docEntry.name);
    if (!id) continue;
    results.push({ id, data: decodeFirestoreFields(docEntry.fields) });
  }
  return results;
}
