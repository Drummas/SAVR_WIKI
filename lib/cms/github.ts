/**
 * GitHub Contents API client for the content studio.
 *
 * The site is a static export, so the studio has no server of its own: it reads
 * and writes `content/**` through GitHub with the editor's own token, and the
 * host rebuilds on the resulting commit. Nothing is cached by the site, and the
 * token never leaves the browser except in requests to api.github.com.
 */

const API = "https://api.github.com";

export class GitHubError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "GitHubError";
    this.status = status;
  }
}

interface GitHubFileEntry {
  name: string;
  path: string;
  sha: string;
  type: string;
}

interface GitHubContentFile {
  content: string;
  encoding: string;
  sha: string;
}

async function request<T>(token: string, path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API}${path}`, {
    ...init,
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${token}`,
      "X-GitHub-Api-Version": "2022-11-28",
      ...(init.body ? { "Content-Type": "application/json" } : {}),
    },
  });

  if (!response.ok) {
    const payload = (await response.json().catch(() => null)) as { message?: string } | null;
    throw new GitHubError(payload?.message ?? response.statusText, response.status);
  }

  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

function encode(text: string) {
  const bytes = new TextEncoder().encode(text);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

function decode(value: string) {
  const binary = atob(value.replace(/\s/g, ""));
  const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

export async function getViewer(token: string) {
  const user = await request<{ login: string; avatar_url: string }>(token, "/user");
  return { login: user.login, avatarUrl: user.avatar_url };
}

export async function getRepo(token: string, repo: string) {
  const data = await request<{
    full_name: string;
    default_branch: string;
    html_url: string;
    permissions?: { admin?: boolean; maintain?: boolean; push?: boolean };
  }>(token, `/repos/${repo}`);

  return {
    fullName: data.full_name,
    defaultBranch: data.default_branch,
    htmlUrl: data.html_url,
    permissions: data.permissions ?? null,
  };
}

/** Every `.mdx` file in a collection folder; a missing folder is empty, not an error. */
export async function listFolder(token: string, repo: string, branch: string, folder: string) {
  try {
    const entries = await request<GitHubFileEntry[]>(
      token,
      `/repos/${repo}/contents/${folder}?ref=${encodeURIComponent(branch)}`,
    );
    return entries
      .filter((entry) => entry.type === "file" && /\.mdx?$/.test(entry.name))
      .sort((a, b) => a.name.localeCompare(b.name));
  } catch (error) {
    if (error instanceof GitHubError && error.status === 404) return [];
    throw error;
  }
}

export async function readFile(token: string, repo: string, path: string, branch: string) {
  const file = await request<GitHubContentFile>(
    token,
    `/repos/${repo}/contents/${path}?ref=${encodeURIComponent(branch)}`,
  );
  return { text: decode(file.content), sha: file.sha };
}

export async function writeFile(options: {
  token: string;
  repo: string;
  branch: string;
  path: string;
  text: string;
  sha?: string;
  message: string;
}) {
  const { token, repo, branch, path, text, sha, message } = options;
  const body: Record<string, unknown> = { message, content: encode(text), branch };
  if (sha) body.sha = sha;

  await request(token, `/repos/${repo}/contents/${path}`, {
    method: "PUT",
    body: JSON.stringify(body),
  });
}

export async function fileExists(token: string, repo: string, path: string, branch: string) {
  try {
    await request(token, `/repos/${repo}/contents/${path}?ref=${encodeURIComponent(branch)}`);
    return true;
  } catch (error) {
    if (error instanceof GitHubError && error.status === 404) return false;
    throw error;
  }
}

/**
 * Commits a new binary file (already base64-encoded). No `sha` is sent, so GitHub
 * rejects the call if the path already exists — check with `fileExists` first.
 */
export async function writeBase64File(options: {
  token: string;
  repo: string;
  branch: string;
  path: string;
  base64: string;
  message: string;
}) {
  const { token, repo, branch, path, base64, message } = options;
  await request(token, `/repos/${repo}/contents/${path}`, {
    method: "PUT",
    body: JSON.stringify({ message, content: base64, branch }),
  });
}

export async function deleteFile(options: {
  token: string;
  repo: string;
  branch: string;
  path: string;
  sha: string;
  message: string;
}) {
  const { token, repo, branch, path, sha, message } = options;
  await request(token, `/repos/${repo}/contents/${path}`, {
    method: "DELETE",
    body: JSON.stringify({ message, sha, branch }),
  });
}

/** Human-readable message for anything the studio can show a user. */
export function describeError(error: unknown): string {
  if (error instanceof GitHubError) {
    if (error.status === 401) {
      return "GitHub rejected the token. It may be expired or revoked — create a new one and reconnect.";
    }
    if (error.status === 403) {
      return "GitHub refused the write. The token needs Contents: Read and write on this repository.";
    }
    if (error.status === 404) {
      return "GitHub could not find that file or repository. Check the token's repository access.";
    }
    if (error.status === 409) {
      return "Someone else changed this file first. Reload the item and reapply your edit.";
    }
    return error.message;
  }
  if (error instanceof Error) return error.message;
  return "Something went wrong talking to GitHub.";
}
