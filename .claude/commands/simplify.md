Review the current diff for reuse, quality, and efficiency issues — then apply fixes.

## Ascent-specific focus areas

- **Content files** (`src/data/modules/`, `src/data/missions/`, `src/data/scenarios/`): flag duplicate wording, inconsistent field shapes, or checklist items that don't match the instructions
- **API routes** (`src/app/api/`): check for waterfall awaits that could be `Promise.all`, unhandled error paths, and missing Zod validation
- **Shared lib** (`src/lib/utils.ts`, `src/config/access.ts`, `src/config/scoring.ts`): these are imported everywhere — regressions spread far, review carefully
- **Hooks** (`src/hooks/useContentFilters.ts`): check for redundant state or missing memoisation
- **Components**: flag any that do direct DB or fetch calls — all data must flow in via props

## Rules to enforce

- No `any` unless genuinely unavoidable — use `unknown` and narrow
- No `PrismaClient` instantiated outside `src/lib/db.ts`
- No hardcoded hex colors — use the `T` / `C` theme objects
- No comments explaining what the code does — only WHY when non-obvious
- No error handling for impossible scenarios
