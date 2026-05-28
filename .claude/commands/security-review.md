Run a full security review of all pending changes on the current branch, focused on Ascent's threat model.

## High-risk files — review with extra care

- `src/middleware.ts` — controls all admin route access and guest gating; a bypass here is a full admin takeover
- `src/lib/auth.ts` — NextAuth config; session forgery or credential leak originates here
- `src/app/api/auth/` — signup, forgot-password, reset-password; timing attacks, token leaks, bcrypt misuse
- `src/config/access.ts` — guest access rules; a change here can silently expose locked content to unauthenticated users
- `prisma/schema.prisma` and `prisma/migrations/` — schema changes can break RLS assumptions or expose fields

## Checklist

**Input validation**
- All POST/PATCH/PUT bodies validated with Zod before any data access
- No raw user input passed to Prisma queries (Prisma parameterises, but check `$queryRaw` usage)
- File size / string length limits on all text fields

**Auth**
- Every protected API route calls `getServerSession(authOptions)` — never trust client-supplied user IDs
- `passwordHash` never returned in any API response
- Password reset tokens are single-use and expire; check token comparison uses `constantTimeEqual`
- Admin routes protected by middleware Basic Auth, not secondary route-level checks that could drift

**Cookies**
- Admin session cookie must be `httpOnly: true`, `sameSite: "strict"`, `secure: true` in production
- No sensitive values in non-httpOnly cookies

**Secrets**
- No env var values logged anywhere (not in error messages, not in console.log)
- `NEXTAUTH_SECRET` not exposed in client bundles

**Rate limiting**
- Auth endpoints (login, signup, reset) rate-limited
- AI feedback endpoint has the tighter 3 req/min limit
- Admin routes rate-limited with `constantTimeEqual` for credential comparison

**Content access**
- `isMissionFree()` / `isScenarioFree()` called before returning content to unauthenticated users
- Static fallback doesn't bypass access control
