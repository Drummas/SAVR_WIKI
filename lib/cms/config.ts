/**
 * Studio connection settings.
 *
 * Overridable per fork/deployment through public env vars; the defaults match
 * `public/admin/cms/config.yml` so both editors point at the same branch.
 */
export const CMS_CONFIG = {
  repository: process.env.NEXT_PUBLIC_CMS_REPOSITORY || "Drummas/SAVR_WIKI",
  branch: process.env.NEXT_PUBLIC_CMS_BRANCH || "main",
} as const;

export function fileUrl(path: string, branch: string) {
  return `https://github.com/${CMS_CONFIG.repository}/blob/${branch}/${path}`;
}

export function newTokenUrl() {
  return `https://github.com/settings/personal-access-tokens/new?name=${encodeURIComponent(
    "Goth content studio",
  )}&description=${encodeURIComponent(
    "Content studio for the Goth field manual: reads and commits content/**",
  )}`;
}
