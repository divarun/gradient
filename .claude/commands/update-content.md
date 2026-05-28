Update documentation and markdown files to reflect the current state of the codebase. Run this after adding content, changing the stack, or modifying the project structure.

## Steps

**1. Count actual content**

```bash
# Count enabled content in each registry
grep -c "enabled: true" src/data/modules.ts
grep -c "enabled: true" src/data/missions.ts
grep -c "enabled: true" src/data/scenarios.ts
```

**2. Update README.md if counts changed**

The intro paragraph and the "What's inside" table both state module/scenario/mission counts. Update both if the actual counts differ.

Fields to check:
- `**N modules**`, `**N decision simulations**`, `**N real-work exercises**` in the intro
- The Count column in the What's inside table

**3. Check detailed.md**

- Project structure tree: add or remove any new routes, lib files, or data directories added since last update
- Environment variables table: add any new vars introduced in `.env` / `.env.local`
- AI feedback section: verify provider list and default models match `src/lib/ai.ts`
- Adding content schemas: verify the TypeScript shapes shown match the actual data file exports

**4. Check CONTRIBUTING.md**

- Getting started commands still correct
- Content checklists still reflect what good submissions look like
- Code change rules still match the current conventions in CLAUDE.md

**5. Check CLAUDE.md**

- Directory structure section matches the actual `src/` tree
- Tech stack table matches `package.json` and `prisma/schema.prisma`
- Any new lib files or config files are documented

**6. Verify no broken internal links**

Check that all `[text](file.md)` links in each doc point to files that still exist.

## What NOT to change

- Don't rewrite prose that is still accurate — only update what has actually changed
- Don't update content counts in `detailed.md` comments (those were removed intentionally)
- Don't add new sections without a concrete reason — keep docs lean
