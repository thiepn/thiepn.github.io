export const DOC_DRAFTS_STORAGE_KEY = 'thiepn_hub_v1_doc_drafts';
export const NEW_DOC_DRAFT_ID = '__new_document__';

export interface DocumentDraft {
  docId: string;
  title: string;
  content: string;
  workspaceId: string;
  associatedAppId: string;
  updatedAt: string;
}

export type DocumentDraftMap = Record<string, DocumentDraft>;

function isValidDraftRecord(raw: unknown): raw is DocumentDraft {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return false;
  const r = raw as Record<string, unknown>;
  return (
    typeof r.docId === 'string' &&
    r.docId.length > 0 &&
    typeof r.title === 'string' &&
    typeof r.content === 'string' &&
    typeof r.workspaceId === 'string' &&
    typeof r.associatedAppId === 'string' &&
    typeof r.updatedAt === 'string'
  );
}

export function loadDocumentDrafts(storage?: Pick<Storage, 'getItem'>): DocumentDraftMap {
  if (!storage) return {};
  try {
    const raw = storage.getItem(DOC_DRAFTS_STORAGE_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const out: DocumentDraftMap = {};
    for (const [key, val] of Object.entries(parsed as Record<string, unknown>)) {
      if (isValidDraftRecord(val)) {
        out[key] = val;
      }
    }
    return out;
  } catch {
    return {};
  }
}

export function getDocumentDraft(
  docId: string,
  storage?: Pick<Storage, 'getItem'>
): DocumentDraft | null {
  const map = loadDocumentDrafts(storage);
  return map[docId] ?? null;
}

export function saveDocumentDraft(
  draft: Omit<DocumentDraft, 'updatedAt'> & { updatedAt?: string },
  storage?: Pick<Storage, 'getItem' | 'setItem'>
): boolean {
  if (!storage) return false;
  try {
    const current = loadDocumentDrafts(storage);
    current[draft.docId] = {
      ...draft,
      updatedAt: draft.updatedAt ?? new Date().toISOString(),
    };
    storage.setItem(DOC_DRAFTS_STORAGE_KEY, JSON.stringify(current));
    return true;
  } catch {
    return false;
  }
}

export function clearDocumentDraft(
  docId: string,
  storage?: Pick<Storage, 'getItem' | 'setItem'>
): boolean {
  if (!storage) return false;
  try {
    const current = loadDocumentDrafts(storage);
    if (!(docId in current)) return true;
    delete current[docId];
    storage.setItem(DOC_DRAFTS_STORAGE_KEY, JSON.stringify(current));
    return true;
  } catch {
    return false;
  }
}
