import matter from "gray-matter";

/**
 * MDX document helpers shared by the studio.
 *
 * Files stay the source of truth: every save is a commit to `content/**`. These
 * helpers only translate between a `.mdx` file and the `{ data, body }` shape
 * the editor manipulates. Unknown frontmatter keys are preserved, so a field the
 * studio does not expose (walkthrough steps, rewards, metrics) survives an edit.
 *
 * Serialising uses gray-matter's own YAML engine rather than a second parser:
 * dates and version-like strings come back quoted, which is what `lib/content.ts`
 * expects (`updated` must parse as a string, not a timestamp).
 */

export interface ParsedDocument {
  data: Record<string, unknown>;
  body: string;
}

function normalize(raw: string) {
  return raw.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n");
}

/** Gray-matter resolves unquoted dates to `Date`; keep frontmatter string-shaped. */
function normalizeValue(value: unknown): unknown {
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? "" : value.toISOString().slice(0, 10);
  }
  if (Array.isArray(value)) return value.map(normalizeValue);
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).map(([key, entry]) => [key, normalizeValue(entry)]),
    );
  }
  return value;
}

export function parseDocument(raw: string): ParsedDocument {
  const text = normalize(raw);
  try {
    const file = matter(text);
    const data = normalizeValue(file.data) as Record<string, unknown>;
    return {
      data: data && typeof data === "object" && !Array.isArray(data) ? data : {},
      body: file.content.trim(),
    };
  } catch (error) {
    throw new Error(`Frontmatter is not valid YAML: ${(error as Error).message}`);
  }
}

/** The YAML dumper rejects `undefined`; drop empty keys instead of writing `null`. */
function clean(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(clean).filter((entry) => entry !== undefined);
  if (value && typeof value === "object" && !(value instanceof Date)) {
    const out: Record<string, unknown> = {};
    for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
      const next = clean(entry);
      if (next !== undefined) out[key] = next;
    }
    return out;
  }
  return value;
}

export function serializeDocument(data: Record<string, unknown>, body: string): string {
  const trimmed = body.trim();
  const frontmatter = clean(data) as Record<string, unknown>;
  // A leading newline tells gray-matter to keep the blank line after `---`.
  const content = trimmed ? `\n${trimmed}\n` : "\n";
  return matter.stringify(content, frontmatter);
}

/** Unset means published; only an explicit `active: false` hides an entry. */
export function isActive(data: Record<string, unknown>) {
  return data.active !== false;
}

/**
 * Flips the publish switch without re-serialising the file, so unpublishing an
 * entry produces a one-line diff instead of a reformatted frontmatter block.
 */
export function setActiveFlag(raw: string, active: boolean): string {
  const text = normalize(raw);
  const match = /^---\n([\s\S]*?)\n---[ \t]*\n?/.exec(text);
  if (!match) throw new Error("This file has no frontmatter to update.");

  const frontmatter = match[1];
  const rest = text.slice(match[0].length);
  const line = `active: ${active ? "true" : "false"}`;
  const existing = /^active:.*$/m;
  const next = existing.test(frontmatter)
    ? frontmatter.replace(existing, line)
    : `${frontmatter.replace(/\s*$/, "")}\n${line}`;

  return `---\n${next}\n---\n\n${rest.trim()}\n`;
}

export function slugify(value: string) {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 64);
}
