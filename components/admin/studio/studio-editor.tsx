"use client";

import { useState } from "react";
import Link from "next/link";
import { AlertTriangle, Check, ExternalLink, Save, Trash2, X } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getCollection, type CmsDraft, type FieldDef } from "@/lib/cms/collections";
import { fileUrl } from "@/lib/cms/config";
import { slugify } from "@/lib/cms/document";
import { cn } from "@/lib/utils";

/**
 * The studio editor: one form per document, driven by the collection schema.
 * It edits `{ data, body }` in memory; the parent owns saving, deleting and the
 * GitHub session, so this component stays free of network calls.
 */
export function StudioEditor({
  draft,
  saving,
  notice,
  branch,
  existingSlugs,
  canDelete,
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
  onChange: (draft: CmsDraft) => void;
  onSave: () => void;
  onCancel: () => void;
  onDelete: () => void;
}) {
  const collection = getCollection(draft.collection);
  const [slugTouched, setSlugTouched] = useState(draft.mode === "edit");
  const [confirmDelete, setConfirmDelete] = useState(false);

  const title = typeof draft.data.title === "string" ? draft.data.title : "";
  const slug = draft.slug;
  const slugValid = /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug);
  const slugTaken = draft.mode === "new" && existingSlugs.includes(slug);
  const canSave = title.trim().length > 0 && slugValid && !slugTaken && !saving;

  function patch(name: string, value: unknown) {
    onChange({ ...draft, data: { ...draft.data, [name]: value } });
  }

  function patchTitle(value: string) {
    const next: CmsDraft = { ...draft, data: { ...draft.data, title: value } };
    // Keep the slug in step until the editor overrides it by hand.
    if (!slugTouched) next.slug = slugify(value);
    onChange(next);
  }

  const wide = collection.fields.filter((field) => !field.compact);
  const compact = collection.fields.filter((field) => field.compact);
  const active = draft.data.active !== false;

  return (
    <div className="rounded-md border border-border/70 bg-card/40">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border/60 p-4">
        <div className="min-w-0">
          <p className="flex items-center gap-2 font-mono text-[9px] uppercase tracking-[0.14em] text-primary">
            {draft.mode === "new" ? `New ${collection.singular.toLowerCase()}` : collection.label}
            <Badge variant={active ? "success" : "muted"}>{active ? "Active" : "Inactive"}</Badge>
          </p>
          <p className="mt-1 truncate font-display text-2xl uppercase tracking-wide text-foreground">
            {title || "Untitled"}
          </p>
          <p className="mt-0.5 font-mono text-[10px] text-muted-foreground/60">
            {draft.mode === "new" ? `${collection.folder}/…` : draft.path}
          </p>
        </div>
        {draft.mode === "edit" && (
          <a
            href={fileUrl(draft.path, branch)}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-[0.12em] text-muted-foreground transition-colors hover:text-primary"
          >
            View file <ExternalLink className="size-3" />
          </a>
        )}
      </div>

      <div className="space-y-5 p-4">
        {draft.mode === "new" && (
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1.5 block font-mono text-[9px] uppercase tracking-[0.14em] text-muted-foreground">
                Slug
              </span>
              <Input
                value={slug}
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
                  slugTaken || (slug && !slugValid) ? "text-destructive" : "text-muted-foreground/60",
                )}
              >
                {slugTaken
                  ? "That slug already exists in this collection."
                  : slug && !slugValid
                    ? "Use lowercase letters, numbers and single hyphens."
                    : `${collection.folder}/${slug || "…"}.mdx`}
              </span>
            </label>

            <label className="block">
              <span className="mb-1.5 block font-mono text-[9px] uppercase tracking-[0.14em] text-muted-foreground">
                Visibility
              </span>
              <button
                type="button"
                onClick={() => patch("active", !active)}
                className={cn(
                  "flex h-10 w-full items-center justify-between gap-2 rounded-sm border px-3 text-left text-[13px] transition-colors",
                  active
                    ? "border-success/40 bg-success/10 text-success"
                    : "border-border bg-background/60 text-muted-foreground",
                )}
              >
                {active ? "Active — visible on the site" : "Inactive — hidden everywhere"}
                <span
                  className={cn(
                    "size-2 rounded-full",
                    active ? "bg-success" : "bg-muted-foreground/40",
                  )}
                />
              </button>
            </label>
          </div>
        )}

        <div className="space-y-4">
          {wide.map((field) => (
            <FieldControl
              key={field.name}
              field={field}
              value={draft.data[field.name]}
              onChange={(value) =>
                field.name === "title" ? patchTitle(String(value ?? "")) : patch(field.name, value)
              }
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
                onChange={(value) => patch(field.name, value)}
              />
            ))}
          </div>
        )}

        {draft.mode === "edit" && (
          <button
            type="button"
            onClick={() => patch("active", !active)}
            className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground transition-colors hover:text-primary"
          >
            <span
              className={cn(
                "flex size-4 items-center justify-center rounded-sm border",
                active ? "border-success/60 bg-success/20 text-success" : "border-border",
              )}
            >
              {active && <Check className="size-3" />}
            </span>
            Active — visible on the site
          </button>
        )}

        <label className="block">
          <span className="mb-1.5 flex items-center justify-between gap-2 font-mono text-[9px] uppercase tracking-[0.14em] text-muted-foreground">
            Body
            <span className="normal-case tracking-normal text-muted-foreground/50">
              Markdown / MDX · components such as &lt;Callout&gt; and &lt;Screenshot&gt; work here
            </span>
          </span>
          <textarea
            value={draft.body}
            onChange={(event) => onChange({ ...draft, body: event.target.value })}
            rows={16}
            spellCheck={false}
            placeholder={"## Heading\n\nWrite the body in Markdown. Tables, lists and callouts all render."}
            className="w-full rounded-sm border border-input bg-background/60 px-3 py-2 font-mono text-[12px] leading-relaxed text-foreground shadow-inner transition-colors placeholder:text-muted-foreground/50 focus-visible:border-primary/60 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary/50"
          />
        </label>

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
              canDelete &&
              (confirmDelete ? (
                <>
                  <Button type="button" variant="destructive" size="sm" onClick={onDelete} disabled={saving}>
                    <Trash2 className="size-3.5" /> Delete permanently
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setConfirmDelete(false)}
                  >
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
          Saving commits to <span className="text-muted-foreground">{branch}</span> and the host rebuilds the
          static site. The live page changes after that build, not immediately.
        </p>
      </div>
    </div>
  );
}

function FieldControl({
  field,
  value,
  onChange,
}: {
  field: FieldDef;
  value: unknown;
  onChange: (value: unknown) => void;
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

  return (
    <label className="block">
      {label}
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
      />
      {hint}
    </label>
  );
}
