import "server-only"

import { Auth0Client } from "@auth0/nextjs-auth0/server"
import { notFound, redirect } from "next/navigation"
import { connection } from "next/server"

import { authEnabled, siteUrl } from "@/lib/config"
import { getStore } from "@/lib/db"
import { permissionsFor, type Permission } from "@/lib/permissions"

// Auth0 only sends roles when a post-login Action adds them to the ID token:
//   exports.onExecutePostLogin = async (event, api) => {
//     api.idToken.setCustomClaim("https://puzzlekingdom.co.uk/roles", event.authorization?.roles ?? [])
//   }
// Roles are assigned under User Management > Roles. lib/permissions.ts says what
// each one can do.
const ROLES_CLAIM = "https://puzzlekingdom.co.uk/roles"

const globals = globalThis as typeof globalThis & { auth0?: Auth0Client }

export function auth0() {
  globals.auth0 ??= new Auth0Client({
    appBaseUrl: new URL(siteUrl("/")).origin,
    // So components/account-link.tsx can tell logged out (204) from accounts
    // being turned off (404)
    noContentProfileResponseWhenUnauthenticated: true,
    async beforeSessionSaved(session) {
      const { sub, name, email, email_verified, picture } = session.user
      const roles = session.user[ROLES_CLAIM]
      return {
        ...session,
        user: {
          sub,
          name,
          email,
          email_verified,
          picture,
          [ROLES_CLAIM]: Array.isArray(roles) ? roles : [],
        },
      }
    },
  })
  return globals.auth0
}

export type SessionUser = {
  sub: string
  name: string | null
  email: string | null
  emailVerified: boolean
  permissions: Permission[]
}

export async function getSessionUser(): Promise<SessionUser | null> {
  await connection()
  if (!authEnabled()) return null
  const session = await auth0().getSession()
  if (!session) return null
  const { user } = session
  return {
    sub: user.sub,
    name: user.name ?? null,
    email: user.email ?? null,
    emailVerified: user.email_verified === true,
    permissions: permissionsFor(
      (user[ROLES_CLAIM] as string[] | undefined) ?? []
    ),
  }
}

function loginUrl(returnTo: string) {
  return `/auth/login?returnTo=${encodeURIComponent(returnTo)}`
}

/** For pages: sends visitors to log in, and records the login. */
export async function requireAccount(returnTo: string) {
  await connection()
  if (!authEnabled()) notFound()
  const sessionUser = await getSessionUser()
  if (!sessionUser) redirect(loginUrl(returnTo))
  const user = await getStore().syncUser(sessionUser)
  return { sessionUser, user }
}

/** For pages: hides them from anyone without the permission. */
export async function requirePermission(
  permission: Permission,
  returnTo: string
) {
  await connection()
  if (!authEnabled()) notFound()
  const sessionUser = await getSessionUser()
  if (!sessionUser) redirect(loginUrl(returnTo))
  if (!sessionUser.permissions.includes(permission)) notFound()
  return sessionUser
}
