import { PrismaClient } from "@prisma/client"
import { sampleModules } from "../src/data/modules"

const db = new PrismaClient()

async function main() {
  const slugs = [...new Set(process.argv.slice(2))]
  if (slugs.length === 0) throw new Error("Usage: npm run db:publish-lessons -- <module-slug> [<module-slug> ...]")

  const lessons = slugs.map(slug => {
    const lesson = sampleModules.find(module => module.slug === slug)
    if (!lesson) throw new Error(`Unknown module: ${slug}`)
    return lesson
  })

  await db.$transaction(async tx => {
    const existing = new Set((await tx.module.findMany({
      where: { slug: { in: slugs } },
      select: { slug: true },
    })).map(lesson => lesson.slug))
    const missing = slugs.filter(slug => !existing.has(slug))
    if (missing.length) throw new Error(`Modules missing from target database: ${missing.join(", ")}`)

    for (const lesson of lessons) {
      await tx.module.update({
        where: { slug: lesson.slug },
        data: { content: lesson.content, summary: lesson.summary, quiz: lesson.quiz ?? [] },
      })
    }
  })

  console.log(`Published ${slugs.length} lesson(s): ${slugs.join(", ")}`)
}

main().catch(error => {
  console.error(error instanceof Error ? error.message : error)
  process.exitCode = 1
}).finally(() => db.$disconnect())
