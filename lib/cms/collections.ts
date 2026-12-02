import { eventCategories, guideCategories, strategyCategories } from "@/lib/navigation";

/**
 * Studio collection definitions.
 *
 * The field list drives both the editor form and the defaults for a new file.
 * Frontmatter keys that are not listed here are preserved on save, so a
 * template-specific block (walkthrough steps, rewards, metrics) is never lost
 * just because the studio does not render a widget for it.
 */

export type CollectionId = "events" | "guides" | "strategies" | "notes";

export type FieldType =
  | "text"
  | "textarea"
  | "lines"
  | "number"
  | "boolean"
  | "select"
  | "date";

export interface FieldDef {
  name: string;
  label: string;
  type: FieldType;
  options?: readonly string[];
  hint?: string;
  placeholder?: string;
  /** Short metadata fields share a two-column row. */
  compact?: boolean;
}

export interface CollectionDef {
  id: CollectionId;
  label: string;
  singular: string;
  folder: string;
  route: string;
  description: string;
  fields: FieldDef[];
  defaults: Record<string, unknown>;
}

export const NOTE_KINDS = ["Article", "Tip", "Announcement"] as const;
const DIFFICULTIES = ["Beginner", "Intermediate", "Advanced"] as const;
const EVENT_STATUSES = ["verified", "community", "template"] as const;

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
  { name: "tags", label: "Tags", type: "lines", hint: "One per line." },
];

export const COLLECTIONS: CollectionDef[] = [
  {
    id: "events",
    label: "Event files",
    singular: "Event",
    folder: "content/events",
    route: "/events/",
    description: "Objectives, phases, rewards and checklists for a recurring event.",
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
    label: "Field guides",
    singular: "Guide",
    folder: "content/guides",
    route: "/guides/",
    description: "Progression, economy and combat manuals with priorities and steps.",
    fields: [
      ...baseFields,
      { name: "category", label: "Category", type: "select", options: guideCategories, compact: true },
      { name: "difficulty", label: "Difficulty", type: "select", options: DIFFICULTIES, compact: true },
      { name: "readingTime", label: "Reading time", type: "text", compact: true, placeholder: "8 min" },
      { name: "overview", label: "Overview", type: "textarea", hint: "The paragraph under the title on the guide page." },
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
    label: "Strategy briefs",
    singular: "Strategy",
    folder: "content/strategies",
    route: "/strategies/",
    description: "Objectives, actions, metrics and failure modes for alliance play.",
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
    label: "Field notes",
    singular: "Note",
    folder: "content/notes",
    route: "/notes/",
    description: "Short dated entries: tips, corrections, patch notes and announcements.",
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
];

export function getCollection(id: CollectionId): CollectionDef {
  const found = COLLECTIONS.find((collection) => collection.id === id);
  if (!found) throw new Error(`Unknown collection: ${id}`);
  return found;
}

/** A file as loaded from GitHub. */
export interface CmsItem {
  collection: CollectionId;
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
  slug: string;
  path: string;
  sha?: string;
  data: Record<string, unknown>;
  body: string;
}
