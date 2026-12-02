/**
 * Studio roles and capabilities.
 *
 * The dashboard is a static page, so a role is a *UI* statement about what the
 * signed-in account may attempt. The real permission boundary is the GitHub
 * token: every write is a repository commit, and GitHub rejects it unless the
 * account can push to the branch. Keep the two in step.
 *
 * Only `admin` ships today. Adding a role means adding an entry here and a row
 * in `PERMISSION_ROLES` — no component changes, because the UI asks
 * `hasCapability()` rather than comparing role names.
 */

export type CmsCapability =
  | "content:read"
  | "content:create"
  | "content:edit"
  | "content:delete"
  | "content:publish";

export type CmsRole = "admin";

interface RoleDefinition {
  label: string;
  description: string;
  capabilities: CmsCapability[];
}

export const CMS_ROLES: Record<CmsRole, RoleDefinition> = {
  admin: {
    label: "Admin",
    description: "Create, edit, publish, unpublish and delete content.",
    capabilities: ["content:read", "content:create", "content:edit", "content:delete", "content:publish"],
  },
};

export interface GitHubPermissions {
  admin?: boolean;
  maintain?: boolean;
  push?: boolean;
  triage?: boolean;
  pull?: boolean;
}

/**
 * Repository permission → studio role. Order matters: the first match wins, so
 * narrower roles can be listed before broader ones as they are introduced.
 */
const PERMISSION_ROLES: { permission: keyof GitHubPermissions; role: CmsRole }[] = [
  { permission: "admin", role: "admin" },
  { permission: "maintain", role: "admin" },
  { permission: "push", role: "admin" },
];

export function roleFromPermissions(permissions?: GitHubPermissions | null): CmsRole | null {
  if (!permissions) return null;
  for (const entry of PERMISSION_ROLES) {
    if (permissions[entry.permission]) return entry.role;
  }
  return null;
}

export function hasCapability(role: CmsRole, capability: CmsCapability) {
  return CMS_ROLES[role].capabilities.includes(capability);
}
