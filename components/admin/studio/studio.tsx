"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Check,
  CircleSlash,
  Eye,
  EyeOff,
  FilePlus2,
  KeyRound,
  Loader2,
  LogOut,
  RefreshCw,
  Search,
  ShieldCheck,
  X,
} from "lucide-react";

import { StudioEditor } from "@/components/admin/studio/studio-editor";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  COLLECTIONS,
  getCollection,
  type CollectionDef,
  type CollectionId,
  type CmsDraft,
  type CmsItem,
} from "@/lib/cms/collections";
import { CMS_CONFIG, newTokenUrl } from "@/lib/cms/config";
import { isActive, parseDocument, serializeDocument, setActiveFlag } from "@/lib/cms/document";
import {
  deleteFile,
  describeError,
  fileExists,
  getRepo,
  getViewer,
  listFolder,
  readFile,
  writeBase64File,
  writeFile,
} from "@/lib/cms/github";
import {
  listRecords,
  parseJsonDocument,
  removeRecord,
  serializeJsonDocument,
  writeRecord,
} from "@/lib/cms/json";
import { CMS_ROLES, hasCapability, roleFromPermissions, type CmsRole } from "@/lib/cms/roles";
import { fileStem, fileToBase64, inspectImage, UPLOAD_FOLDER } from "@/lib/cms/upload";
import { clearToken, readToken, writeToken } from "@/lib/cms/session";
import { cn, formatDate, toIsoDate } from "@/lib/utils";

interface Session {
  login: string;
  avatarUrl: string;
  role: CmsRole;
  branch: string;
}

type Notice = { tone: "ok" | "error"; text: string } | null;

const REPO = CMS_CONFIG.repository;

/**
 * The integrated content studio.
 *
 * There is no application server behind a static export, so the studio commits
 * straight to the content files on GitHub with the editor's own token. MDX
 * collections are one file per entry; calendar, gallery, FAQ and settings are
 * JSON documents edited record by record. Either way the repository stays the
 * single source of truth and the public pages stay pre-rendered.
 */
export function Studio() {
  const [token, setToken] = useState<string | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [status, setStatus] = useState<"idle" | "connecting" | "ready">("idle");
  const [error, setError] = useState<string | null>(null);
  const [tokenInput, setTokenInput] = useState("");

  const connect = useCallback(async (candidate: string) => {
    setStatus("connecting");
    setError(null);
    try {
      const [viewer, repo] = await Promise.all([getViewer(candidate), getRepo(candidate, REPO)]);
      const role = roleFromPermissions(repo.permissions);
      if (!role) {
        throw new Error(
          `@${viewer.login} can read ${REPO} but cannot publish to it. Ask command for write access, then reconnect.`,
        );
      }
      writeToken(candidate);
      setToken(candidate);
      setSession({
        login: viewer.login,
        avatarUrl: viewer.avatarUrl,
        role,
        branch: repo.defaultBranch || CMS_CONFIG.branch,
      });
      setStatus("ready");
    } catch (connectError) {
      clearToken();
      setToken(null);
      setSession(null);
      setStatus("idle");
      setError(describeError(connectError));
    }
  }, []);

  useEffect(() => {
    const saved = readToken();
    if (saved) void connect(saved);
  }, [connect]);

  function signOut() {
    clearToken();
    setToken(null);
    setSession(null);
    setStatus("idle");
    setError(null);
    setTokenInput("");
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-border/70 bg-card/40 px-4 py-3">
        <div className="flex items-center gap-3">
          <span className="flex size-8 items-center justify-center rounded-sm border border-primary/30 bg-primary/10 text-primary">
            <ShieldCheck className="size-4" />
          </span>
          <div>
            <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-muted-foreground/60">
              Repository
            </p>
            <p className="font-mono text-[11px] text-foreground">{REPO}</p>
          </div>
        </div>

        {session ? (
          <div className="flex flex-wrap items-center gap-3">
            <span className="flex items-center gap-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={session.avatarUrl} alt="" className="size-6 rounded-full border border-border" />
              <span className="font-mono text-[10px] text-muted-foreground">@{session.login}</span>
            </span>
            <Badge variant="success">{CMS_ROLES[session.role].label}</Badge>
            <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-muted-foreground/50">
              {session.branch}
            </span>
            <Button variant="ghost" size="sm" onClick={signOut}>
              <LogOut className="size-3.5" /> Sign out
            </Button>
          </div>
        ) : (
          <Badge variant="muted">
            <CircleSlash className="size-3" /> Not connected
          </Badge>
        )}
      </div>

      {session && token ? (
        <Board token={token} session={session} />
      ) : (
        <ConnectPanel
          busy={status === "connecting"}
          error={error}
          value={tokenInput}
          onChange={setTokenInput}
          onConnect={() => void connect(tokenInput)}
        />
      )}
    </div>
  );
}

function ConnectPanel({
  busy,
  error,
  value,
  onChange,
  onConnect,
}: {
  busy: boolean;
  error: string | null;
  value: string;
  onChange: (value: string) => void;
  onConnect: () => void;
}) {
  return (
    <div className="grid gap-4 rounded-md border border-border/70 bg-card/40 p-5 lg:grid-cols-[1.1fr_0.9fr]">
      <div>
        <p className="eyebrow mb-2">Sign in</p>
        <h2 className="font-display text-2xl uppercase tracking-wide text-foreground">
          Connect with a GitHub token
        </h2>
        <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
          The studio writes to the repository directly. Generate a fine-grained token with{" "}
          <span className="text-foreground">Contents: Read and write</span> on{" "}
          <span className="font-mono text-foreground">{REPO}</span>, then paste it here. Only accounts
          with write access can publish.
        </p>

        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          <Input
            type="password"
            value={value}
            onChange={(event) => onChange(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && value.trim()) onConnect();
            }}
            placeholder="github_pat_… or ghp_…"
            autoComplete="off"
            spellCheck={false}
            aria-label="GitHub token"
          />
          <Button onClick={onConnect} disabled={busy || value.trim().length < 10}>
            {busy ? <Loader2 className="size-3.5 animate-spin" /> : <KeyRound className="size-3.5" />}
            {busy ? "Checking…" : "Connect"}
          </Button>
        </div>

        {error && (
          <p
            role="alert"
            className="mt-3 flex items-start gap-2 rounded-sm border border-destructive/40 bg-destructive/10 px-3 py-2 text-[11px] leading-relaxed text-destructive"
          >
            <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
            {error}
          </p>
        )}

        <p className="mt-3 text-[10px] leading-relaxed text-muted-foreground/60">
          The token stays in this tab&apos;s session storage and is only sent to api.github.com.
          Closing the tab signs you out. Revoke it on GitHub if it is ever exposed.
        </p>
      </div>

      <div className="rounded-md border border-border/60 bg-background/40 p-4">
        <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-primary">Setup</p>
        <ol className="mt-3 space-y-3">
          {[
            "Open GitHub → Settings → Developer settings → Fine-grained tokens.",
            `Create a token scoped to ${REPO}.`,
            "Repository permissions → Contents: Read and write.",
            "Generate, copy the token, and paste it here.",
          ].map((step, index) => (
            <li key={step} className="flex gap-2.5 text-[11px] leading-relaxed text-muted-foreground">
              <span className="mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-sm border border-primary/40 bg-primary/10 font-mono text-[9px] text-primary">
                {index + 1}
              </span>
              {step}
            </li>
          ))}
        </ol>
        <a
          href={newTokenUrl()}
          target="_blank"
          rel="noreferrer"
          className="mt-4 inline-flex items-center gap-1.5 rounded-sm border border-border px-3 py-2 font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary"
        >
          Create a token
        </a>
      </div>
    </div>
  );
}

/** Reads one collection: every MDX file, or one JSON document flattened into rows. */
async function loadCollection(
  collection: CollectionDef,
  token: string,
  branch: string,
): Promise<CmsItem[]> {
  if (collection.kind === "mdx") {
    const files = await listFolder(token, REPO, branch, collection.path);
    return Promise.all(
      files.map(async (file) => {
        const content = await readFile(token, REPO, file.path, branch);
        const parsed = parseDocument(content.text);
        return {
          collection: collection.id,
          kind: "mdx" as const,
          slug: file.name.replace(/\.mdx?$/, ""),
          path: file.path,
          sha: content.sha,
          data: parsed.data,
          body: parsed.body,
          raw: content.text,
        };
      }),
    );
  }

  const content = await readFile(token, REPO, collection.path, branch);
  const document = parseJsonDocument(content.text);

  if (!collection.listKey) {
    return [
      {
        collection: collection.id,
        kind: "json" as const,
        slug: collection.id,
        path: collection.path,
        sha: content.sha,
        data: document,
        body: "",
        raw: content.text,
      },
    ];
  }

  const idField = collection.idField ?? "id";
  return listRecords(document, collection.listKey).map((row, index) => ({
    collection: collection.id,
    kind: "json" as const,
    slug: String(row[idField] ?? `item-${index + 1}`),
    path: collection.path,
    sha: content.sha,
    data: row,
    body: "",
    raw: content.text,
  }));
}

function itemLabel(item: CmsItem) {
  const collection = getCollection(item.collection);
  if (collection.kind === "mdx") {
    return typeof item.data.title === "string" && item.data.title.trim() ? item.data.title : item.slug;
  }
  if (collection.creatable === false) return collection.label;
  const value = item.data[collection.labelField ?? "title"];
  return typeof value === "string" && value.trim() ? value : item.slug;
}

function Board({ token, session }: { token: string; session: Session }) {
  const [items, setItems] = useState<CmsItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [collectionFilter, setCollectionFilter] = useState<CollectionId | "all">("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");
  const [query, setQuery] = useState("");
  const [draft, setDraft] = useState<CmsDraft | null>(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);

  const canCreate = hasCapability(session.role, "content:create");
  const canDelete = hasCapability(session.role, "content:delete");
  const canPublish = hasCapability(session.role, "content:publish");

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const groups = await Promise.all(
        COLLECTIONS.map((collection) => loadCollection(collection, token, session.branch)),
      );
      setItems(groups.flat());
    } catch (error) {
      setLoadError(describeError(error));
    } finally {
      setLoading(false);
    }
  }, [token, session.branch]);

  useEffect(() => {
    void load();
  }, [load]);

  // Deep link from the dashboard, applied once: /admin/studio/?collection=guides&slug=hero-development
  // The guard matters — without it, closing the draft would re-run this effect and
  // reopen the same record immediately.
  const deepLinkDone = useRef(false);
  useEffect(() => {
    if (deepLinkDone.current || draft || !items.length) return;
    deepLinkDone.current = true;
    const params = new URLSearchParams(window.location.search);
    const collection = params.get("collection") as CollectionId | null;
    if (!collection) return;
    const definition = COLLECTIONS.find((entry) => entry.id === collection);
    if (!definition) return;
    const slug = params.get("slug");
    const found = slug
      ? items.find((item) => item.collection === collection && item.slug === slug)
      : definition.creatable === false
        ? items.find((item) => item.collection === collection)
        : undefined;
    if (found) setDraft(toDraft(found));
  }, [items, draft]);

  const ordered = useMemo(() => {
    const rank = new Map(COLLECTIONS.map((collection, index) => [collection.id, index]));
    return [...items].sort((a, b) => {
      const byCollection = (rank.get(a.collection) ?? 0) - (rank.get(b.collection) ?? 0);
      if (byCollection !== 0) return byCollection;
      if (a.kind === "json" || b.kind === "json") return 0;
      const orderA = typeof a.data.order === "number" ? a.data.order : 99;
      const orderB = typeof b.data.order === "number" ? b.data.order : 99;
      return orderA - orderB || a.slug.localeCompare(b.slug);
    });
  }, [items]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return ordered.filter((item) => {
      if (collectionFilter !== "all" && item.collection !== collectionFilter) return false;
      const active = isActive(item.data);
      if (statusFilter === "active" && !active) return false;
      if (statusFilter === "inactive" && active) return false;
      if (!needle) return true;
      const haystack = [
        item.data.title,
        item.data.question,
        item.slug,
        item.data.summary,
        item.data.description,
        item.data.category,
        item.data.kind,
        ...(Array.isArray(item.data.tags) ? item.data.tags : []),
      ]
        .filter((value): value is string => typeof value === "string")
        .join(" ")
        .toLowerCase();
      return haystack.includes(needle);
    });
  }, [ordered, collectionFilter, statusFilter, query]);

  async function refreshCollection(collection: CollectionDef) {
    const fresh = await loadCollection(collection, token, session.branch);
    setItems((previous) => [
      ...previous.filter((item) => item.collection !== collection.id),
      ...fresh,
    ]);
    return fresh;
  }

  async function refreshItem(path: string) {
    const content = await readFile(token, REPO, path, session.branch);
    const parsed = parseDocument(content.text);
    const collection = COLLECTIONS.find((entry) => path.startsWith(`${entry.path}/`));
    if (!collection) throw new Error(`Unknown collection for ${path}`);
    const next: CmsItem = {
      collection: collection.id,
      kind: "mdx",
      slug: path.split("/").pop()!.replace(/\.mdx?$/, ""),
      path,
      sha: content.sha,
      data: parsed.data,
      body: parsed.body,
      raw: content.text,
    };
    setItems((previous) => [...previous.filter((item) => item.path !== path), next]);
    return next;
  }

  function startNew(collectionId: CollectionId) {
    const collection = getCollection(collectionId);
    if (collection.creatable === false) return;
    const data: Record<string, unknown> = { ...collection.defaults };
    if (collection.idField) data[collection.idField] = "";
    if (collection.kind === "mdx") {
      data.updated = toIsoDate(new Date());
      data.active = true;
    }
    setNotice(null);
    setDraft({
      mode: "new",
      collection: collectionId,
      slug: "",
      path: collection.path,
      data,
      body: "",
    });
  }

  async function saveDraft() {
    if (!draft) return;
    const collection = getCollection(draft.collection);
    setSaving(true);
    setNotice(null);
    try {
      const verb = draft.mode === "new" ? "add" : "update";
      const label = draft.slug || String(draft.data[collection.idField ?? "id"] ?? collection.id);
      const message = `cms: ${verb} ${collection.id}/${label}`;

      if (collection.kind === "mdx") {
        const path = `${collection.path}/${draft.slug}.mdx`;
        const text = serializeDocument(
          { ...draft.data, active: draft.data.active !== false },
          draft.body,
        );
        await writeFile({
          token,
          repo: REPO,
          branch: session.branch,
          path,
          text,
          sha: draft.sha,
          message,
        });
        setDraft(toDraft(await refreshItem(path)));
      } else {
        // Read-modify-write against the current sha, so concurrent edits to other
        // records in the same file cannot be clobbered by a stale blob.
        const current = await readFile(token, REPO, collection.path, session.branch);
        const document = parseJsonDocument(current.text);
        const key = collection.listKey;
        const idField = collection.idField ?? "id";
        const next = key
          ? writeRecord(
              document,
              key,
              { ...draft.data },
              idField,
              draft.mode === "edit" ? draft.origin : undefined,
            )
          : { ...draft.data };

        await writeFile({
          token,
          repo: REPO,
          branch: session.branch,
          path: collection.path,
          text: serializeJsonDocument(next),
          sha: current.sha,
          message,
        });

        const fresh = await refreshCollection(collection);
        const wanted = key ? String(draft.data[idField] ?? "") : collection.id;
        const saved =
          fresh.find((item) => item.slug === wanted) ??
          fresh.find((item) => item.slug === draft.slug);
        setDraft(saved ? toDraft(saved) : null);
      }

      setNotice({
        tone: "ok",
        text: `Committed to ${session.branch}. The live site updates after the next build.`,
      });
    } catch (error) {
      setNotice({ tone: "error", text: describeError(error) });
    } finally {
      setSaving(false);
    }
  }

  /** Commits a screenshot to the media folder and returns its public path. */
  async function uploadImage(file: File): Promise<string> {
    const checked = inspectImage(file);
    if ("problem" in checked) throw new Error(checked.problem);

    const stem = fileStem(file.name);
    let path = `${UPLOAD_FOLDER}/${stem}.${checked.extension}`;
    for (let suffix = 2; await fileExists(token, REPO, path, session.branch); suffix += 1) {
      if (suffix > 20) throw new Error("Too many uploads share that name. Rename the image first.");
      path = `${UPLOAD_FOLDER}/${stem}-${suffix}.${checked.extension}`;
    }

    await writeBase64File({
      token,
      repo: REPO,
      branch: session.branch,
      path,
      base64: await fileToBase64(file),
      message: `cms: upload ${path.replace(/^public\//, "/")}`,
    });

    return `/${path.replace(/^public\//, "")}`;
  }

  async function toggleActive(item: CmsItem) {
    if (!canPublish || item.kind !== "mdx") return;
    const next = !isActive(item.data);
    setNotice(null);
    try {
      await writeFile({
        token,
        repo: REPO,
        branch: session.branch,
        path: item.path,
        text: setActiveFlag(item.raw, next),
        sha: item.sha,
        message: `cms: ${next ? "publish" : "unpublish"} ${item.collection}/${item.slug}`,
      });
      const saved = await refreshItem(item.path);
      const draftOpen = draft?.path === saved.path;
      if (draftOpen) {
        // Never replace an open draft with the refreshed file: it may hold unsaved
        // edits. Mirror only the switch and the new blob sha, so the draft still
        // saves cleanly against the commit this toggle just made.
        setDraft((current) =>
          current && current.path === saved.path
            ? { ...current, sha: saved.sha, data: { ...current.data, active: next } }
            : current,
        );
      }
      setNotice({
        tone: "ok",
        text: draftOpen
          ? `${saved.slug} is now ${next ? "active" : "inactive"}. Your open draft was kept and its visibility updated.`
          : `${saved.slug} is now ${next ? "active" : "inactive"}. Rebuild required before the public page changes.`,
      });
    } catch (error) {
      setNotice({ tone: "error", text: describeError(error) });
    }
  }

  async function deleteDraft() {
    if (!draft || draft.mode === "new") return;
    const collection = getCollection(draft.collection);
    setSaving(true);
    setNotice(null);
    try {
      if (collection.kind === "mdx") {
        if (!draft.sha) return;
        await deleteFile({
          token,
          repo: REPO,
          branch: session.branch,
          path: draft.path,
          sha: draft.sha,
          message: `cms: delete ${draft.collection}/${draft.slug}`,
        });
        setItems((previous) => previous.filter((item) => item.path !== draft.path));
      } else {
        if (!collection.listKey) return;
        const current = await readFile(token, REPO, collection.path, session.branch);
        const document = parseJsonDocument(current.text);
        const idField = collection.idField ?? "id";
        const next = removeRecord(
          document,
          collection.listKey,
          draft.origin ?? draft.slug,
          idField,
        );
        await writeFile({
          token,
          repo: REPO,
          branch: session.branch,
          path: collection.path,
          text: serializeJsonDocument(next),
          sha: current.sha,
          message: `cms: delete ${draft.collection}/${draft.slug}`,
        });
        await refreshCollection(collection);
      }

      const removed = collection.kind === "mdx" ? draft.path : `${draft.collection}/${draft.slug}`;
      setDraft(null);
      setNotice({
        tone: "ok",
        text: `Deleted ${removed}. The page disappears after the next build.`,
      });
    } catch (error) {
      setNotice({ tone: "error", text: describeError(error) });
    } finally {
      setSaving(false);
    }
  }

  const counts = useMemo(() => {
    const map = new Map<CollectionId, { total: number; active: number }>();
    for (const collection of COLLECTIONS) map.set(collection.id, { total: 0, active: 0 });
    for (const item of items) {
      const entry = map.get(item.collection);
      if (!entry) continue;
      entry.total += 1;
      if (isActive(item.data)) entry.active += 1;
    }
    return map;
  }, [items]);

  const activeCollection = collectionFilter === "all" ? null : getCollection(collectionFilter);
  const canAddHere = Boolean(activeCollection && activeCollection.creatable !== false);
  // The active/inactive switch only exists on MDX entries, so hide the filter elsewhere.
  const showStatusFilter = !activeCollection || activeCollection.kind === "mdx";

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <FilterChip
          active={collectionFilter === "all"}
          onClick={() => setCollectionFilter("all")}
          label="All"
          count={items.length}
        />
        {COLLECTIONS.map((collection) => {
          const entry = counts.get(collection.id);
          return (
            <FilterChip
              key={collection.id}
              active={collectionFilter === collection.id}
              onClick={() => {
                setCollectionFilter(collection.id);
                if (collection.kind === "json") setStatusFilter("all");
              }}
              label={collection.label}
              count={entry?.total ?? 0}
              inactive={
                collection.kind === "mdx" && entry ? entry.total - entry.active : 0
              }
            />
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[180px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground/50" />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Filter by title, slug, tag…"
            className="h-9 pl-8"
            aria-label="Filter content"
          />
        </div>
        {showStatusFilter && (
          <div className="flex items-center gap-1 rounded-sm border border-border bg-background/40 p-1">
            {(["all", "active", "inactive"] as const).map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setStatusFilter(option)}
                className={cn(
                  "rounded-sm px-2.5 py-1 font-mono text-[9px] uppercase tracking-[0.12em] transition-colors",
                  statusFilter === option
                    ? "bg-primary/15 text-primary"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {option}
              </button>
            ))}
          </div>
        )}
        <Button
          variant="outline"
          size="sm"
          onClick={() => void load()}
          disabled={loading}
          title="Reload from GitHub"
        >
          <RefreshCw className={cn("size-3.5", loading && "animate-spin")} /> Reload
        </Button>
        {canCreate && canAddHere && activeCollection && (
          <Button size="sm" onClick={() => startNew(activeCollection.id)}>
            <FilePlus2 className="size-3.5" /> New
          </Button>
        )}
      </div>

      {canCreate && collectionFilter === "all" && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-muted-foreground/50">
            New:
          </span>
          {COLLECTIONS.filter((collection) => collection.creatable !== false).map((collection) => (
            <button
              key={collection.id}
              type="button"
              onClick={() => startNew(collection.id)}
              className="rounded-sm border border-border/70 px-2 py-1 font-mono text-[9px] uppercase tracking-[0.1em] text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary"
            >
              {collection.singular}
            </button>
          ))}
        </div>
      )}

      {/* One place only: the editor shows the message whenever a draft is open. */}
      {notice && !draft && (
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
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="ml-auto shrink-0 opacity-60 transition-opacity hover:opacity-100"
            aria-label="Dismiss message"
          >
            <X className="size-3.5" />
          </button>
        </p>
      )}

      <div className="grid gap-4 lg:grid-cols-[minmax(0,400px)_minmax(0,1fr)]">
        <div className="rounded-md border border-border/70 bg-card/40">
          <div className="flex items-center justify-between border-b border-border/60 px-3 py-2">
            <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-muted-foreground/60">
              {filtered.length} of {items.length} records
            </p>
            {loading && <Loader2 className="size-3.5 animate-spin text-primary" />}
          </div>

          {loadError && (
            <p className="m-3 rounded-sm border border-destructive/40 bg-destructive/10 px-3 py-2 text-[11px] text-destructive">
              {loadError}
            </p>
          )}

          <ul className="max-h-[70vh] divide-y divide-border/40 overflow-y-auto">
            {filtered.map((item) => {
              const collection = getCollection(item.collection);
              const meta = [
                collection.singular,
                typeof item.data.category === "string" && item.data.category ? item.data.category : "",
                typeof item.data.updated === "string"
                  ? formatDate(item.data.updated)
                  : typeof item.data.start === "string"
                    ? formatDate(item.data.start)
                    : "",
              ].filter(Boolean);

              return (
                <li key={`${item.collection}:${item.slug}:${item.path}`}>
                  <div
                    className={cn(
                      "flex items-stretch gap-1 px-2 py-2 transition-colors",
                      draft?.path === item.path && draft?.collection === item.collection && draft?.origin === item.slug
                        ? "bg-primary/[0.07]"
                        : "hover:bg-secondary/40",
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setNotice(null);
                        setDraft(toDraft(item));
                      }}
                      className="min-w-0 flex-1 px-1.5 py-1 text-left"
                    >
                      <span className="flex items-center gap-2">
                        {item.kind === "mdx" ? (
                          <span
                            className={cn(
                              "size-1.5 shrink-0 rounded-full",
                              isActive(item.data) ? "bg-success" : "bg-muted-foreground/40",
                            )}
                          />
                        ) : (
                          <span className="size-1.5 shrink-0 rounded-full border border-primary/50" />
                        )}
                        <span className="truncate text-[13px] font-medium text-foreground">
                          {itemLabel(item)}
                        </span>
                      </span>
                      <span className="mt-0.5 flex items-center gap-2 truncate pl-3.5 font-mono text-[9px] uppercase tracking-[0.1em] text-muted-foreground/50">
                        {meta.join(" · ")}
                      </span>
                    </button>
                    {canPublish && item.kind === "mdx" && (
                      <button
                        type="button"
                        onClick={() => void toggleActive(item)}
                        title={isActive(item.data) ? "Deactivate" : "Activate"}
                        aria-label={isActive(item.data) ? "Deactivate" : "Activate"}
                        className="flex w-7 shrink-0 items-center justify-center rounded-sm text-muted-foreground/60 transition-colors hover:bg-secondary hover:text-primary"
                      >
                        {isActive(item.data) ? <Eye className="size-3.5" /> : <EyeOff className="size-3.5" />}
                      </button>
                    )}
                  </div>
                </li>
              );
            })}

            {!loading && !filtered.length && (
              <li className="px-4 py-8 text-center">
                <p className="text-xs text-muted-foreground">
                  {items.length ? "Nothing matches this filter." : "No content in this collection yet."}
                </p>
                {canCreate && canAddHere && activeCollection && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="mt-3"
                    onClick={() => startNew(activeCollection.id)}
                  >
                    <FilePlus2 className="size-3.5" /> Create the first one
                  </Button>
                )}
              </li>
            )}
          </ul>
        </div>

        <div>
          {draft ? (
            <StudioEditor
              key={`${draft.mode}:${draft.path}:${draft.sha ?? "new"}:${draft.origin ?? ""}`}
              draft={draft}
              saving={saving}
              notice={notice}
              branch={session.branch}
              existingSlugs={items
                .filter(
                  (item) =>
                    item.collection === draft.collection &&
                    !(item.path === draft.path && item.slug === draft.origin),
                )
                .map((item) => item.slug)}
              onChange={setDraft}
              onSave={() => void saveDraft()}
              onCancel={() => setDraft(null)}
              onDelete={() => void deleteDraft()}
              canDelete={canDelete}
              onUploadImage={uploadImage}
            />
          ) : (
            <div className="flex h-full min-h-[280px] flex-col items-center justify-center rounded-md border border-dashed border-border/70 bg-card/20 p-8 text-center">
              <FilePlus2 className="size-7 text-primary/40" />
              <p className="mt-3 font-display text-xl uppercase tracking-wide text-foreground">
                Select a record
              </p>
              <p className="mt-1 max-w-xs text-xs leading-relaxed text-muted-foreground">
                Every collection is here: events, guides, strategies, notes, calendar entries, gallery
                images, FAQ answers and alliance settings. Unpublishing keeps the file and hides the
                page.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function FilterChip({
  active,
  label,
  count,
  inactive = 0,
  onClick,
}: {
  active: boolean;
  label: string;
  count: number;
  inactive?: number;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "inline-flex items-center gap-2 rounded-sm border px-2.5 py-1.5 font-mono text-[9px] uppercase tracking-[0.12em] transition-colors",
        active
          ? "border-primary/45 bg-primary/10 text-primary"
          : "border-border/70 text-muted-foreground hover:border-primary/30 hover:text-foreground",
      )}
    >
      {label}
      <span className="text-muted-foreground/50">{count}</span>
      {inactive > 0 && <span className="text-warning/80">{inactive} off</span>}
    </button>
  );
}

function toDraft(item: CmsItem): CmsDraft {
  return {
    mode: "edit",
    collection: item.collection,
    slug: item.slug,
    origin: item.slug,
    path: item.path,
    sha: item.sha,
    data: { ...item.data },
    body: item.body,
  };
}
