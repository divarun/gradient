import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { db } from "@/lib/db"
import { AppShell } from "@/components/layout/AppShell"
import { sampleModules } from "@/data/modules"
import { ModuleList } from "@/components/ModuleList"
import { DIFFICULTY_ORDER } from "@/lib/utils"
import { getLearningPaths } from "@/lib/learning-paths"
import { LearningSteps } from "@/components/LearningSteps"

export const revalidate = 60

export default async function LearnPage() {
  const session = await getServerSession(authOptions)

  const [modules, paths] = await Promise.all([
    db.module.findMany({ where: { published: true, enabled: true }, orderBy: { order: "asc" } }),
    getLearningPaths(),
  ])

  let completedIds: string[] = []

  if (session?.user?.id) {
    const progress = await db.progress.findUnique({ where: { userId: session.user.id } })
    completedIds = progress?.completedModules ?? []
  }

  const displayModules = (modules.length > 0
    ? modules.map((m) => ({
        id: m.id,
        slug: m.slug,
        title: m.title,
        summary: m.summary,
        difficulty: m.difficulty,
        roles: m.roles as string[],
        completed: completedIds.includes(m.id),
        relevant: true,
      }))
    : sampleModules.filter((m) => m.enabled).map((m) => ({
        id: m.slug,
        slug: m.slug,
        title: m.title,
        summary: m.summary,
        difficulty: m.difficulty,
        roles: [...m.roles] as string[],
        completed: completedIds.includes(m.slug),
        relevant: true,
      }))).sort((a, b) => DIFFICULTY_ORDER[a.difficulty] - DIFFICULTY_ORDER[b.difficulty])

  return (
    <AppShell>
      <div className="mb-9 pb-9 border-b border-border">
        <div style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 11, letterSpacing: "0.14em", color: "#65605A", display: "flex", alignItems: "center", gap: 10, marginBottom: 18 }}>
          <span style={{ width: 16, height: 1, background: "#65605A", display: "inline-block" }} />
          Foundation
        </div>
        <h1
          className="m-0 font-normal"
          style={{ fontFamily: '"Instrument Serif", serif', fontSize: 56, lineHeight: 1.08, letterSpacing: "-0.02em", color: "#1A1814" }}
        >
          The modules.
        </h1>
        <p className="mt-6 mb-0 max-w-2xl" style={{ fontSize: 16, lineHeight: 1.6, color: "#65605A" }}>
          Text-first. Read what&apos;s relevant; skip what isn&apos;t. Modules don&apos;t gate each other. New content lands on a release schedule.
        </p>
      </div>

      {paths.length > 0 && (
        <section id="learning-paths" aria-labelledby="learning-paths-title" className="mb-10 scroll-mt-6">
          <h2 id="learning-paths-title" className="mb-4 text-2xl font-medium">Learning paths</h2>
          <div className="grid gap-6 lg:grid-cols-3">
            {paths.map(path => (
              <article key={path.role}>
                <p className="mb-1 text-sm text-muted-foreground">{path.role}</p>
                <h3 className="mb-3 text-lg font-medium">{path.title}</h3>
                <LearningSteps steps={path.steps} isGuest={!session} />
              </article>
            ))}
          </div>
        </section>
      )}

      <ModuleList modules={displayModules} isGuest={!session} />
    </AppShell>
  )
}
