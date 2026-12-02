"use client";

import { useRef, useState } from "react";
import {
  AlertTriangle,
  Check,
  ExternalLink,
  ImagePlus,
  Loader2,
  Plus,
  Save,
  Trash2,
  X,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getCollection, type CmsDraft, type FieldDef } from "@/lib/cms/collections";
import { fileUrl } from "@/lib/cms/config";
import { slugify } from "@/lib/cms/document";
import { imageMarkdown, imageSize } from "@/lib/cms/upload";
import { cn } from "@/lib/utils";

/**
 * The studio editor: one form per record, driven by the collection schema.
 *
 * MDX collections add a Markdown body; JSON collections edit the fields only and
 * rewrite their file on save. The parent owns saving, deleting and the GitHub
 * session, so this component stays free of network calls.
 */
export function StudioEditor({
  draft,
  saving,
  notice,
  branch,
  existingSlugs,
  canDelete,
  onUploadImage,
  onChange,
  onSave,
  onCancel,
  onDelete,
}: {
  draft: CmsDraft;
  saving: boolean;
  notice: { tone: "ok" | "error"; text: string } | null;
  branch: string;
  existingSlugs: string[];
  canDelete: boolean;
  /** Uploads a screenshot and returns its public path. */
  onUploadImage?: (file: File) => Promise<string>;
  onChange: (draft: CmsDraft) => void;
  onSave: () => void;
  onCancel: () => void;
  onDelete: () => void;
}) {
  const collection = getCollection(draft.collection);
  const isJson = collection.kind === "json";
  const [slugTouched, setSlugTouched] = useState(draft.mode === "edit");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const bodyRef = useRef<HTMLTextAreaElement | null>(null);

  const idField = collection.idField;
  const recordId = idField ? String(draft.data[idField] ?? "") : "";
  const labelField = collection.labelField;
  const labelValue = labelField ? String(draft.data[labelField] ?? "") : "ok";

  const identity = isJson ? recordId : draft.slug;
  const identityValid = isJson
    ? !idField || /^[a-z0-9][a-z0-9-]*$/.test(recordId)
    : /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(draft.slug);
  const identityTaken =
    Boolean(identity) && existingSlugs.includes(identity) && identity !== draft.origin;

  const canSave =
    identityValid &&
    !identityTaken &&
    !saving &&
    (isJson ? labelValue.trim().length > 0 : String(draft.data.title ?? "").trim().length > 0);

  const deletable = canDelete && (isJson ? Boolean(collection.listKey) : true);

  function patch(name: string, value: unknown) {
    onChange({ ...draft, data: { ...draft.data, [name]: value } });
  }

  function patchField(field: FieldDef, value: unknown) {
    if (field.name === "title" && !isJson) {
      const next: CmsDraft = { ...draft, data: { ...draft.data, title: value } };
      // Keep the file name in step until the editor overrides it by hand.
      if (!slugTouched) next.slug = slugify(String(value ?? ""));
      onChange(next);
      return;
    }
    const next: CmsDraft = { ...draft, data: { ...draft.data, [field.name]: value } };
    if (isJson && idField && field.name === idField) next.slug = String(value ?? "");
    onChange(next);
  }

  /** Puts the image reference at the cursor, with blank lines around it. */
  function insertMarkdown(markdown: string) {
    const textarea = bodyRef.current;
    const body = draft.body;
    if (!textarea) {
      onChange({ ...draft, body: `${body.trimEnd()}\n\n${markdown}\n` });
      return;
    }
    const start = textarea.selectionStart ?? body.length;
    const end = textarea.selectionEnd ?? start;
    const before = body.slice(0, start);
    const prefix =
      before.length === 0 ? "" : before.endsWith("\n\n") ? "" : before.endsWith("\n") ? "\n" : "\n\n";
    const insertion = `${prefix}${markdown}\n`;
    onChange({ ...draft, body: `${before}${insertion}${body.slice(end)}` });
    const caret = start + insertion.length;
    requestAnimationFrame(() => {
      textarea.focus();
      textarea.setSelectionRange(caret, caret);
    });
  }

  /**
   * An upload fills its field with the committed path. Records that also carry
   * `width` and `height` (the gallery) take both from the file, so the lightbox
   * shows the real aspect ratio instead of the 1600 × 900 default.
   */
  async function applyUpload(field: FieldDef, path: string, file: File) {
    const sized =
      collection.fields.some((entry) => entry.name === "width") &&
      collection.fields.some((entry) => entry.name === "height");
    const size = sized ? await imageSize(file) : null;
    const data: Record<string, unknown> = { ...draft.data, [field.name]: path };
    if (size) {
      data.width = size.width;
      data.height = size.height;
    }
    onChange({ ...draft, data });
  }

  const wide = collection.fields.filter((field) => !field.compact);
  const compact = collection.fields.filter((field) => field.compact);
  const active = draft.data.active !== false;
  const title =
    (isJson
      ? labelValue || recordId
      : typeof draft.data.title === "string" && draft.data.title) || "Untitled";

  return (
    <div className="rounded-md border border-border/70 bg-card/40">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border/60 p-4">
        <div className="min-w-0">
          <p className="flex items-center gap-2 font-mono text-[9px] uppercase tracking-[0.14em] text-primary">
            {draft.mode === "new" ? `New ${collection.singular.toLowerCase()}` : collection.label}
            {!isJson && <Badge variant={active ? "success" : "muted"}>{active ? "Active" : "Inactive"}</Badge>}
          </p>
          <p className="mt-1 truncate font-display text-2xl uppercase tracking-wide text-foreground">
            {title}
          </p>
          <p className="mt-0.5 font-mono text-[10px] text-muted-foreground/60">
            {isJson
              ? `${draft.path}${recordId ? ` · ${recordId}` : ""}`
              : draft.mode === "new"
                ? `${collection.path}/…`
                : draft.path}
          </p>
        </div>
        <a
          href={fileUrl(draft.path, branch)}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-[0.12em] text-muted-foreground transition-colors hover:text-primary"
        >
          View file <ExternalLink className="size-3" />
        </a>
      </div>

      <div className="space-y-5 p-4">
        {!isJson && draft.mode === "new" && (
          <div>
            <label className="block">
              <span className="mb-1.5 block font-mono text-[9px] uppercase tracking-[0.14em] text-muted-foreground">
                Slug
              </span>
              <Input
                value={draft.slug}
                onChange={(event) => {
                  setSlugTouched(true);
                  onChange({ ...draft, slug: slugify(event.target.value) });
                }}
                placeholder="constructed-by-title"
                spellCheck={false}
              />
              <span
                className={cn(
                  "mt-1 block font-mono text-[9px]",
                  identityTaken || (draft.slug && !identityValid)
                    ? "text-destructive"
                    : "text-muted-foreground/60",
                )}
              >
                {identityTaken
                  ? "That slug already exists in this collection."
                  : draft.slug && !identityValid
                    ? "Use lowercase letters, numbers and single hyphens."
                    : `${collection.path}/${draft.slug || "…"}.mdx`}
              </span>
            </label>
          </div>
        )}

        {!isJson && (
          <VisibilityToggle active={active} onToggle={() => patch("active", !active)} />
        )}

        {identityTaken && (
          <p className="flex items-center gap-2 font-mono text-[9px] uppercase tracking-[0.1em] text-destructive">
            <AlertTriangle className="size-3" /> Another entry already uses the {isJson ? "ID" : "slug"}{" "}
            “{identity}”.
          </p>
        )}

        <div className="space-y-4">
          {wide.map((field) => (
            <FieldControl
              key={field.name}
              field={field}
              value={draft.data[field.name]}
              onUploadImage={onUploadImage}
              onUpload={(path, file) => void applyUpload(field, path, file)}
              onChange={(value) => patchField(field, value)}
            />
          ))}
        </div>

        {compact.length > 0 && (
          <div className="grid gap-4 sm:grid-cols-2">
            {compact.map((field) => (
              <FieldControl
                key={field.name}
                field={field}
                value={draft.data[field.name]}
                onUploadImage={onUploadImage}
                onUpload={(path, file) => void applyUpload(field, path, file)}
                onChange={(value) => patchField(field, value)}
              />
            ))}
          </div>
        )}

        {!isJson ? (
          <div>
            <span className="mb-1.5 flex flex-wrap items-center justify-between gap-2 font-mono text-[9px] uppercase tracking-[0.14em] text-muted-foreground">
              Body
              <span className="flex items-center gap-2">
                <span className="normal-case tracking-normal text-muted-foreground/50">Markdown / MDX</span>
                {onUploadImage && (
                  <UploadButton
                    onUploadImage={onUploadImage}
                    onUploaded={(path) => insertMarkdown(imageMarkdown(path))}
                    label="Upload image"
                  />
                )}
              </span>
            </span>
            <textarea
              ref={bodyRef}
              value={draft.body}
              onChange={(event) => onChange({ ...draft, body: event.target.value })}
              rows={16}
              spellCheck={false}
              placeholder={"## Heading\n\nWrite the body in Markdown. Tables, lists and callouts all render."}
              className="w-full rounded-sm border border-input bg-background/60 px-3 py-2 font-mono text-[12px] leading-relaxed text-foreground shadow-inner transition-colors placeholder:text-muted-foreground/50 focus-visible:border-primary/60 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary/50"
            />
            <span className="mt-1 block font-mono text-[9px] leading-relaxed text-muted-foreground/50">
              PNG, JPEG, WebP, GIF or AVIF up to 5 MB. The file is committed to
              public/images/uploads and a Markdown reference is inserted at the cursor.
            </span>
          </div>
        ) : null}

        {notice && (
          <p
            role="status"
            className={cn(
              "flex items-start gap-2 rounded-sm border px-3 py-2 text-[11px] leading-relaxed",
              notice.tone === "ok"
                ? "border-success/30 bg-success/10 text-success"
                : "border-destructive/40 bg-destructive/10 text-destructive",
            )}
          >
            {notice.tone === "ok" ? (
              <Check className="mt-0.5 size-3.5 shrink-0" />
            ) : (
              <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
            )}
            {notice.text}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-2 border-t border-border/60 pt-4">
          <Button type="button" onClick={onSave} disabled={!canSave}>
            <Save className="size-3.5" />
            {saving ? "Saving…" : draft.mode === "new" ? "Create" : "Save"}
          </Button>
          <Button type="button" variant="ghost" onClick={onCancel} disabled={saving}>
            <X className="size-3.5" /> Close
          </Button>

          <div className="ml-auto flex items-center gap-2">
            {draft.mode === "edit" &&
              deletable &&
              (confirmDelete ? (
                <>
                  <Button type="button" variant="destructive" size="sm" onClick={onDelete} disabled={saving}>
                    <Trash2 className="size-3.5" /> Delete permanently
                  </Button>
                  <Button type="button" variant="ghost" size="sm" onClick={() => setConfirmDelete(false)}>
                    Keep
                  </Button>
                </>
              ) : (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setConfirmDelete(true)}
                  disabled={saving}
                >
                  <Trash2 className="size-3.5" /> Delete
                </Button>
              ))}
          </div>
        </div>

        <p className="font-mono text-[9px] leading-relaxed text-muted-foreground/50">
          {isJson
            ? `Saving rewrites ${draft.path}${collection.listKey ? " with this record updated in place" : ""}. The host rebuilds the site after the commit.`
            : `Saving commits to ${branch} and the host rebuilds the static site. The live page changes after that build, not immediately.`}
        </p>
      </div>
    </div>
  );
}

function VisibilityToggle({ active, onToggle }: { active: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      className={cn(
        "flex h-10 w-full items-center justify-between gap-2 rounded-sm border px-3 text-left text-[13px]",
        active
          ? "border-success/40 bg-success/10 text-success"
          : "border-border bg-background/60 text-muted-foreground",
      )}
    >
      {active ? "Active — visible on the site" : "Inactive — hidden everywhere"}
      <span className={cn("size-2 rounded-full", active ? "bg-success" : "bg-muted-foreground/40")} />
    </button>
  );
}

/** Shared upload control: picks a file, commits it, and hands back the public path. */
function UploadButton({
  onUploadImage,
  onUploaded,
  label = "Upload",
  className,
}: {
  onUploadImage: (file: File) => Promise<string>;
  onUploaded: (path: string, file: File) => void;
  label?: string;
  className?: string;
}) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  async function handle(file: File) {
    setUploading(true);
    setError(null);
    try {
      onUploaded(await onUploadImage(file), file);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Upload failed.");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <span className="inline-flex flex-col items-start gap-1">
      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void handle(file);
        }}
      />
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={uploading}
        className={cn(
          "inline-flex shrink-0 items-center gap-1.5 rounded-sm border border-border px-2 py-1 font-mono text-[9px] uppercase tracking-[0.12em] text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary disabled:opacity-50",
          className,
        )}
      >
        {uploading ? <Loader2 className="size-3 animate-spin" /> : <ImagePlus className="size-3" />}
        {uploading ? "Uploading…" : label}
      </button>
      {error && (
        <span className="font-mono text-[9px] leading-relaxed text-destructive">{error}</span>
      )}
    </span>
  );
}

function FieldControl({
  field,
  value,
  onChange,
  onUploadImage,
  onUpload,
}: {
  field: FieldDef;
  value: unknown;
  onChange: (value: unknown) => void;
  onUploadImage?: (file: File) => Promise<string>;
  /** Receives the committed path and the file behind it, for records that need more. */
  onUpload?: (path: string, file: File) => void;
}) {
  const label = (
    <span className="mb-1.5 block font-mono text-[9px] uppercase tracking-[0.14em] text-muted-foreground">
      {field.label}
    </span>
  );
  const hint = field.hint ? (
    <span className="mt-1 block font-mono text-[9px] leading-relaxed text-muted-foreground/50">
      {field.hint}
    </span>
  ) : null;

  if (field.type === "boolean") {
    return (
      <label className="flex h-10 items-center gap-2 rounded-sm border border-border bg-background/60 px-3">
        <input
          type="checkbox"
          checked={value === true}
          onChange={(event) => onChange(event.target.checked)}
          className="size-3.5 accent-primary"
        />
        <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
          {field.label}
        </span>
      </label>
    );
  }

  if (field.type === "select") {
    return (
      <label className="block">
        {label}
        <select
          value={typeof value === "string" ? value : ""}
          onChange={(event) => onChange(event.target.value)}
          className="h-10 w-full rounded-sm border border-input bg-background/60 px-3 text-[13px] text-foreground transition-colors focus-visible:border-primary/60 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary/50"
        >
          <option value="">—</option>
          {field.options?.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
        {hint}
      </label>
    );
  }

  if (field.type === "lines") {
    const list = Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
    return (
      <label className="block">
        {label}
        <textarea
          value={list.join("\n")}
          onChange={(event) =>
            onChange(
              event.target.value
                .split("\n")
                .map((line) => line.trim())
                .filter(Boolean),
            )
          }
          rows={4}
          className="w-full rounded-sm border border-input bg-background/60 px-3 py-2 font-mono text-[12px] leading-relaxed text-foreground shadow-inner transition-colors focus-visible:border-primary/60 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary/50"
        />
        {hint}
      </label>
    );
  }

  if (field.type === "textarea") {
    return (
      <label className="block">
        {label}
        <textarea
          value={typeof value === "string" ? value : ""}
          onChange={(event) => onChange(event.target.value)}
          rows={3}
          placeholder={field.placeholder}
          className="w-full rounded-sm border border-input bg-background/60 px-3 py-2 text-[13px] leading-relaxed text-foreground shadow-inner transition-colors placeholder:text-muted-foreground/50 focus-visible:border-primary/60 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary/50"
        />
        {hint}
      </label>
    );
  }

  if (field.type === "records") {
    return <RecordsControl field={field} value={value} onChange={onChange} />;
  }

  if (field.type === "datetime") {
    const text = typeof value === "string" ? value : "";
    const invalid = text.trim().length > 0 && Number.isNaN(Date.parse(text));
    return (
      <label className="block">
        {label}
        <Input
          value={text}
          onChange={(event) => onChange(event.target.value)}
          placeholder="2026-10-19T00:00:00Z"
          spellCheck={false}
          className={cn(invalid && "border-destructive/60 focus-visible:ring-destructive/40")}
        />
        <span
          className={cn(
            "mt-1 block font-mono text-[9px] leading-relaxed",
            invalid ? "text-destructive" : "text-muted-foreground/50",
          )}
        >
          {invalid ? "Not a valid date — use 2026-10-19T00:00:00Z." : field.hint}
        </span>
      </label>
    );
  }

  const textInput = (
    <Input
      type={field.type === "number" ? "number" : field.type === "date" ? "date" : "text"}
      value={
        field.type === "number"
          ? typeof value === "number"
            ? value
            : ""
          : typeof value === "string"
            ? value
            : ""
      }
      onChange={(event) =>
        onChange(field.type === "number" ? Number(event.target.value) : event.target.value)
      }
      placeholder={field.placeholder}
      aria-label={field.uploadImage ? field.label : undefined}
    />
  );

  if (field.uploadImage && onUploadImage) {
    return (
      <div className="block">
        {label}
        <div className="flex items-start gap-2">
          {textInput}
          <UploadButton
            onUploadImage={onUploadImage}
            onUploaded={onUpload ?? onChange}
            className="h-10"
          />
        </div>
        {hint}
      </div>
    );
  }

  return (
    <label className="block">
      {label}
      {textInput}
      {hint}
    </label>
  );
}

function RecordsControl({
  field,
  value,
  onChange,
}: {
  field: FieldDef;
  value: unknown;
  onChange: (value: unknown) => void;
}) {
  const rows = Array.isArray(value)
    ? value.filter((row): row is Record<string, unknown> => !!row && typeof row === "object" && !Array.isArray(row))
    : [];
  const subFields = field.fields ?? [];

  function updateRow(index: number, name: string, next: unknown) {
    onChange(rows.map((row, position) => (position === index ? { ...row, [name]: next } : row)));
  }

  function removeRow(index: number) {
    onChange(rows.filter((_, position) => position !== index));
  }

  function addRow() {
    onChange([...rows, Object.fromEntries(subFields.map((sub) => [sub.name, ""]))]);
  }

  return (
    <div className="rounded-sm border border-border/60 bg-background/30 p-3">
      <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-muted-foreground">
        {field.label}
      </span>
      {field.hint && (
        <span className="mt-1 block font-mono text-[9px] leading-relaxed text-muted-foreground/50">
          {field.hint}
        </span>
      )}

      <div className="mt-2 space-y-2">
        {rows.map((row, index) => (
          <div key={index} className="rounded-sm border border-border/60 bg-background/60 p-2.5">
            <div className="mb-2 flex items-center justify-between">
              <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-muted-foreground/50">
                Row {index + 1}
              </span>
              <button
                type="button"
                onClick={() => removeRow(index)}
                className="text-muted-foreground/60 transition-colors hover:text-destructive"
                aria-label={`Remove row ${index + 1}`}
              >
                <Trash2 className="size-3.5" />
              </button>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              {subFields.map((sub) => (
                <FieldControl
                  key={sub.name}
                  field={sub}
                  value={row[sub.name]}
                  onChange={(next) => updateRow(index, sub.name, next)}
                />
              ))}
            </div>
          </div>
        ))}
        {!rows.length && (
          <p className="font-mono text-[10px] text-muted-foreground/50">No rows yet.</p>
        )}
      </div>

      <Button type="button" variant="outline" size="sm" className="mt-2" onClick={addRow}>
        <Plus className="size-3.5" /> Add row
      </Button>
    </div>
  );
}

