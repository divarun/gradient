import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { db } from "@/lib/db"
import { AppShell } from "@/components/layout/AppShell"
import { sampleModules } from "@/data/modules"
import { ModuleList } from "@/components/ModuleList"
import { getLearningPaths } from "@/lib/learning-paths"
import { LearningSteps } from "@/components/LearningSteps"

export default async function LearnPage() {
  const session = await getServerSession(authOptions)
  const userId = session?.user?.id
  const [modules, paths, progress] = await Promise.all([
    db.module.findMany({ select: { id: true, slug: true, title: true, summary: true, content: true, difficulty: true, enabled: true, published: true }, orderBy: { order: "asc" } }),
    getLearningPaths(),
    userId ? db.progress.findUnique({ where: { userId }, select: { completedModules: true } }) : null,
  ])
  const available = modules.length
    ? modules.filter(module => module.published && module.enabled)
    : sampleModules.filter(module => module.enabled).map(module => ({ ...module, id: module.slug }))
  const lessons = available.map(({ id, slug, title, summary, difficulty, content }) => ({
    slug, title, summary, difficulty,
    completed: progress?.completedModules.includes(id) ?? false,
    reviewed: /^\*\*Last reviewed:\*\*\s*([^\r\n.]+)/m.exec(content)?.[1].trim(),
  }))

  return (
    <AppShell>
      <section className="ascent-section-head">
        <p className="ascent-eyebrow"><span /> Library</p>
        <h1>Learn what you need, when you need it.</h1>
        <p>Follow a path for your role or search for a short lesson.</p>
      </section>

      {paths.length > 0 && (
        <section id="learning-paths" aria-labelledby="learning-paths-title" className="library-section scroll-mt-20">
          <h2 id="learning-paths-title">Learning paths</h2>
          <div className="grid gap-4 lg:grid-cols-3">
            {paths.map(path => (
              <article key={path.role} className="library-path">
                <p>{path.role}</p>
                <h3>{path.title}</h3>
                <LearningSteps steps={path.steps} isGuest={!userId} />
              </article>
            ))}
          </div>
        </section>
      )}

      <section id="lesson-library" aria-labelledby="lesson-library-title" className="library-section scroll-mt-20">
        <h2 id="lesson-library-title">All lessons</h2>
        <ModuleList modules={lessons} isGuest={!userId} />
      </section>
    </AppShell>
  )
}
