import { eventCategories, guideCategories, strategyCategories } from "@/lib/navigation";

/**
 * Studio collection definitions.
 *
 * Two families share one editor:
 *
 * - `mdx` — one file per entry in a folder, frontmatter plus a Markdown body.
 * - `json` — one file holding an array of records (`listKey`), or a single
 *   settings document when `listKey` is omitted.
 *
 * The field list drives the form and the defaults for a new entry. Keys the
 * schema does not list are preserved on save, so a template-specific block
 * (walkthrough steps, rewards, metrics) is never lost because the studio has no
 * widget for it.
 */

export type CollectionId =
  | "events"
  | "guides"
  | "strategies"
  | "notes"
  | "faq"
  | "calendar"
  | "gallery"
  | "settings";

export type CollectionKind = "mdx" | "json";

export type FieldType =
  | "text"
  | "textarea"
  | "lines"
  | "number"
  | "boolean"
  | "select"
  | "date"
  | "datetime"
  | "records";

export interface FieldDef {
  name: string;
  label: string;
  type: FieldType;
  options?: readonly string[];
  hint?: string;
  placeholder?: string;
  /** Short metadata fields share a two-column row. */
  compact?: boolean;
  /** Renders an upload button that fills the field with the committed image path. */
  uploadImage?: boolean;
  /** Sub-fields for a `records` field. */
  fields?: FieldDef[];
}

export interface CollectionDef {
  id: CollectionId;
  kind: CollectionKind;
  label: string;
  singular: string;
  /** Folder for MDX collections, file path for JSON collections. */
  path: string;
  fields: FieldDef[];
  defaults: Record<string, unknown>;
  /** JSON: the key holding the record array. Omit for a single document. */
  listKey?: string;
  /** JSON: field holding the stable id (anchors, overlap links). */
  idField?: string;
  /** JSON: field shown as the row label. */
  labelField?: string;
  /** `false` for single-document collections that can only be edited. */
  creatable?: boolean;
}

export const NOTE_KINDS = ["Article", "Tip", "Announcement"] as const;
const DIFFICULTIES = ["Beginner", "Intermediate", "Advanced"] as const;
const EVENT_STATUSES = ["verified", "community", "template"] as const;

export const CALENDAR_CATEGORIES = [
  "Alliance Events",
  "Survival Battle",
  "Alliance vs Alliance",
  "State Events",
  "Resource Events",
  "Hero Events",
  "Plague Events",
] as const;

export const CALENDAR_SOURCES = [
  "Alliance leadership",
  "In-game screen",
  "Community guide",
  "Planning template",
] as const;

export const GALLERY_CATEGORIES = [
  "Events",
  "Heroes",
  "Troops",
  "Buildings",
  "Research",
  "Alliance Activities",
  "Strategies",
  "Battle Reports",
] as const;

export const FAQ_CATEGORIES = [
  "General Questions",
  "Events",
  "Alliance vs Alliance",
  "Survival Battle",
  "Heroes",
  "Resources",
  "Research",
  "Battle Strategy",
] as const;

const slugHint = "Lowercase words separated by hyphens. Used in links, so it must stay stable.";
const tagField: FieldDef = { name: "tags", label: "Tags", type: "lines", hint: "One per line." };

const baseFields: FieldDef[] = [
  { name: "title", label: "Title", type: "text", placeholder: "Short, specific title" },
  {
    name: "summary",
    label: "Summary",
    type: "textarea",
    hint: "One or two sentences. Used on cards, in search results and as the meta description.",
  },
  {
    name: "updated",
    label: "Last updated",
    type: "date",
    compact: true,
    hint: "The day the content was checked, not the day it was written.",
  },
  { name: "order", label: "Sort order", type: "number", compact: true, hint: "Lower sorts first." },
  { name: "featured", label: "Featured", type: "boolean", compact: true },
  tagField,
];

export const COLLECTIONS: CollectionDef[] = [
  {
    id: "events",
    kind: "mdx",
    label: "Event files",
    singular: "Event",
    path: "content/events",
    fields: [
      ...baseFields,
      { name: "category", label: "Category", type: "select", options: eventCategories, compact: true },
      { name: "difficulty", label: "Difficulty", type: "select", options: DIFFICULTIES, compact: true },
      { name: "cadence", label: "Cadence", type: "text", hint: "Example: Daily · 6 rounds · 4 hours each" },
      { name: "duration", label: "Duration", type: "text", compact: true },
      { name: "status", label: "Verification", type: "select", options: EVENT_STATUSES, compact: true },
      { name: "objective", label: "Objective", type: "textarea" },
      { name: "requirements", label: "Participation requirements", type: "lines" },
      { name: "preparation", label: "Preparation", type: "lines" },
      { name: "bestPractices", label: "Best practices", type: "lines" },
      { name: "mistakes", label: "Common mistakes", type: "lines" },
      { name: "advancedTips", label: "Advanced tips", type: "lines" },
      { name: "checklist", label: "Checklist", type: "lines" },
    ],
    defaults: {
      category: "State Events",
      difficulty: "Intermediate",
      cadence: "Verify in-game",
      duration: "TBC",
      status: "community",
      featured: false,
      order: 99,
      tags: [],
      requirements: [],
      preparation: [],
      bestPractices: [],
      mistakes: [],
      advancedTips: [],
      checklist: [],
    },
  },
  {
    id: "guides",
    kind: "mdx",
    label: "Field guides",
    singular: "Guide",
    path: "content/guides",
    fields: [
      ...baseFields,
      { name: "category", label: "Category", type: "select", options: guideCategories, compact: true },
      { name: "difficulty", label: "Difficulty", type: "select", options: DIFFICULTIES, compact: true },
      { name: "readingTime", label: "Reading time", type: "text", compact: true, placeholder: "8 min" },
      {
        name: "overview",
        label: "Overview",
        type: "textarea",
        hint: "The paragraph under the title on the guide page.",
      },
      { name: "priorities", label: "Priorities", type: "lines" },
      { name: "actions", label: "Recommended actions", type: "lines" },
      { name: "tips", label: "Tips", type: "lines" },
      { name: "mistakes", label: "Common mistakes", type: "lines" },
      { name: "related", label: "Related slugs", type: "lines", hint: "One page slug per line." },
    ],
    defaults: {
      category: "Core Systems",
      difficulty: "Intermediate",
      readingTime: "8 min",
      featured: false,
      order: 99,
      tags: [],
      priorities: [],
      actions: [],
      tips: [],
      mistakes: [],
      related: [],
    },
  },
  {
    id: "strategies",
    kind: "mdx",
    label: "Strategy briefs",
    singular: "Strategy",
    path: "content/strategies",
    fields: [
      ...baseFields,
      { name: "category", label: "Category", type: "select", options: strategyCategories, compact: true },
      { name: "difficulty", label: "Difficulty", type: "select", options: DIFFICULTIES, compact: true },
      { name: "readingTime", label: "Reading time", type: "text", compact: true, placeholder: "10 min" },
      { name: "objective", label: "Objective", type: "textarea" },
      { name: "actions", label: "Recommended actions", type: "lines" },
      { name: "requirements", label: "Requirements", type: "lines" },
      { name: "optimisation", label: "Optimisation", type: "lines" },
      { name: "tips", label: "Tips", type: "lines" },
      { name: "mistakes", label: "Common mistakes", type: "lines" },
      { name: "related", label: "Related slugs", type: "lines" },
    ],
    defaults: {
      category: "Alliance Play",
      difficulty: "Intermediate",
      readingTime: "10 min",
      featured: false,
      order: 99,
      tags: [],
      actions: [],
      requirements: [],
      optimisation: [],
      tips: [],
      mistakes: [],
      related: [],
    },
  },
  {
    id: "notes",
    kind: "mdx",
    label: "Field notes",
    singular: "Note",
    path: "content/notes",
    fields: [
      ...baseFields,
      { name: "kind", label: "Kind", type: "select", options: NOTE_KINDS, compact: true },
      { name: "category", label: "Category", type: "text", compact: true, placeholder: "Field note" },
      { name: "author", label: "Author", type: "text", compact: true, placeholder: "Command" },
    ],
    defaults: {
      kind: "Tip",
      category: "Field note",
      author: "Command",
      featured: false,
      order: 99,
      tags: [],
    },
  },
  {
    id: "faq",
    kind: "json",
    label: "FAQ archive",
    singular: "Answer",
    path: "content/faq/faq.json",
    listKey: "items",
    idField: "id",
    labelField: "question",
    fields: [
      { name: "question", label: "Question", type: "text" },
      {
        name: "answer",
        label: "Answer",
        type: "textarea",
        hint: "Plain text. Two or three sentences is usually enough.",
      },
      { name: "id", label: "ID", type: "text", compact: true, hint: `${slugHint} Also the /faq/#anchor.` },
      { name: "category", label: "Category", type: "select", options: FAQ_CATEGORIES, compact: true },
      tagField,
    ],
    defaults: { category: "General Questions", tags: [] },
  },
  {
    id: "calendar",
    kind: "json",
    label: "Event calendar",
    singular: "Entry",
    path: "data/calendar-events.json",
    listKey: "events",
    idField: "id",
    labelField: "title",
    fields: [
      { name: "title", label: "Title", type: "text" },
      {
        name: "start",
        label: "Start",
        type: "datetime",
        hint: "A UTC instant such as 2026-10-19T00:00:00Z. The site re-labels it for each visitor.",
      },
      { name: "end", label: "End (optional)", type: "datetime" },
      { name: "description", label: "Description", type: "textarea" },
      { name: "id", label: "ID", type: "text", compact: true, hint: `${slugHint} Example: ava-2026-10-19.` },
      { name: "category", label: "Category", type: "select", options: CALENDAR_CATEGORIES, compact: true },
      { name: "source", label: "Source", type: "select", options: CALENDAR_SOURCES, compact: true },
      { name: "phase", label: "Phase label", type: "text", compact: true },
      {
        name: "overlapWith",
        label: "Overlaps with IDs",
        type: "lines",
        hint: "One calendar entry ID per line.",
      },
      { name: "href", label: "Detail page", type: "text", placeholder: "/events/survival-battle/" },
    ],
    defaults: { category: "Alliance Events", source: "Community guide", overlapWith: [] },
  },
  {
    id: "gallery",
    kind: "json",
    label: "Image library",
    singular: "Image",
    path: "data/gallery.json",
    listKey: "images",
    idField: "id",
    labelField: "title",
    fields: [
      { name: "title", label: "Title", type: "text" },
      {
        name: "src",
        label: "Image path",
        type: "text",
        placeholder: "/images/gallery/example.webp",
        uploadImage: true,
        hint: "Pick a screenshot to commit it to public/images/uploads, which fills this path and sets Width and Height from the file. Or type the path of a file already in /public, and set the size by hand.",
      },
      { name: "category", label: "Category", type: "select", options: GALLERY_CATEGORIES, compact: true },
      { name: "id", label: "ID", type: "text", compact: true, hint: slugHint },
      { name: "width", label: "Width", type: "number", compact: true },
      { name: "height", label: "Height", type: "number", compact: true },
      { name: "description", label: "Description", type: "textarea" },
      tagField,
      { name: "credit", label: "Credit", type: "text", hint: "Who captured the screenshot." },
    ],
    defaults: { category: "Events", width: 1600, height: 900, tags: [] },
  },
  {
    id: "settings",
    kind: "json",
    label: "Alliance identity",
    singular: "Settings",
    path: "data/site.json",
    creatable: false,
    fields: [
      { name: "allianceName", label: "Alliance name", type: "text" },
      { name: "callsign", label: "Callsign", type: "text", compact: true, hint: "Short form in the header and manifest." },
      { name: "server", label: "Server label", type: "text", compact: true },
      { name: "serverLaunch", label: "Server launch", type: "date", compact: true },
      { name: "updated", label: "Last updated", type: "date", compact: true },
      { name: "tagline", label: "Tagline", type: "text" },
      { name: "description", label: "Description", type: "textarea" },
      { name: "discordUrl", label: "Discord URL", type: "text", compact: true },
      { name: "contactEmail", label: "Contact email", type: "text", compact: true },
      {
        name: "stats",
        label: "Hero stats",
        type: "records",
        fields: [
          { name: "label", label: "Label", type: "text" },
          { name: "value", label: "Value", type: "text" },
        ],
      },
      { name: "disclaimer", label: "Disclaimer", type: "textarea" },
    ],
    defaults: {},
  },
];

export function getCollection(id: CollectionId): CollectionDef {
  const found = COLLECTIONS.find((collection) => collection.id === id);
  if (!found) throw new Error(`Unknown collection: ${id}`);
  return found;
}

/** A file (MDX entry or JSON record) as loaded from GitHub. */
export interface CmsItem {
  collection: CollectionId;
  kind: CollectionKind;
  /** MDX: file name without extension. JSON: the record id. Settings: `settings`. */
  slug: string;
  path: string;
  sha: string;
  data: Record<string, unknown>;
  body: string;
  raw: string;
}

/** The editor's working copy of an item. */
export interface CmsDraft {
  mode: "new" | "edit";
  collection: CollectionId;
  /** Current identity: file name for MDX, record id for JSON. */
  slug: string;
  /** Identity when the draft was opened, used to find the record on save. */
  origin?: string;
  path: string;
  sha?: string;
  data: Record<string, unknown>;
  body: string;
}
