Review the current branch diff (or a specific PR if a number is passed) for correctness, consistency, and adherence to Ascent's patterns.

## What to check

**Content files** (`src/data/modules/`, `src/data/missions/`, `src/data/scenarios/`)
- `slug` matches the filename exactly
- `difficulty` is uppercase: `"BEGINNER"`, `"INTERMEDIATE"`, `"ADVANCED"`
- `roles` is a non-empty array with `as const`
- `staticFeedback` is written to be genuinely useful, not a placeholder
- Module quiz has 3 options per question; `correct` is 0-indexed
- Mission `checklist` items are concrete and testable, not vague

**API routes**
- Inputs validated with Zod before any DB access
- `getServerSession(authOptions)` called on any route requiring auth
- Errors return `NextResponse.json({ error: "..." }, { status: 4xx })` — never unhandled throws
- `db` imported from `src/lib/db.ts` — no direct `PrismaClient`
- Independent async operations use `Promise.all`, not sequential awaits

**Frontend**
- No direct DB or fetch calls inside components — data flows via props
- `"use client"` added only when genuinely required
- Brand colors use `C` / `T` objects, not hardcoded hex
- New pages follow the existing `AppShell` + `useSession` pattern

**Registry**
- New content files are registered in `modules.ts`, `missions.ts`, or `scenarios.ts`
- `enabled` flag is set correctly (`false` for queued content, `true` for live)

**Security**
- If any of the high-risk files changed, flag for `/security-review`
