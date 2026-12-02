/**
 * JSON collection helpers.
 *
 * Calendar, gallery, FAQ and site settings are single files holding an array of
 * records (or one object). Edits are read-modify-write: read the current file,
 * change the one record, write the whole file back with a stable 2-space layout.
 * That keeps the commit a normal readable diff and avoids a second storage format.
 */

export function parseJsonDocument(raw: string): Record<string, unknown> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (error) {
    throw new Error(`This file is not valid JSON: ${(error as Error).message}`);
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("This file should contain a JSON object.");
  }
  return parsed as Record<string, unknown>;
}

export function serializeJsonDocument(data: Record<string, unknown>): string {
  return `${JSON.stringify(data, null, 2)}\n`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

export function listRecords(document: Record<string, unknown>, key: string): Record<string, unknown>[] {
  const value = document[key];
  return Array.isArray(value) ? value.filter(isRecord) : [];
}

/** Replaces the record whose id matches `originalId`, or appends it for a new entry. */
export function writeRecord(
  document: Record<string, unknown>,
  key: string,
  record: Record<string, unknown>,
  idField: string,
  originalId?: string,
): Record<string, unknown> {
  const rows = listRecords(document, key).map((row) => ({ ...row }));
  if (originalId) {
    const index = rows.findIndex((row) => String(row[idField]) === originalId);
    if (index === -1) {
      throw new Error(
        `That entry is no longer in ${key} (id "${originalId}"). Reload the collection and try again.`,
      );
    }
    rows[index] = record;
  } else {
    rows.push(record);
  }
  return { ...document, [key]: rows };
}

export function removeRecord(
  document: Record<string, unknown>,
  key: string,
  id: string,
  idField: string,
): Record<string, unknown> {
  const rows = listRecords(document, key);
  const next = rows.filter((row) => String(row[idField]) !== id);
  if (next.length === rows.length) {
    throw new Error(`That entry is no longer in ${key} (id "${id}"). Reload the collection.`);
  }
  return { ...document, [key]: next };
}
