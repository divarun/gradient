"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { ArrowRight, Check, Search } from "lucide-react"

type Module = {
  slug: string
  title: string
  summary: string
  difficulty: string
  completed: boolean
  reviewed?: string
}

const difficultyLabels: Record<string, string> = { BEGINNER: "Beginner", INTERMEDIATE: "Intermediate", ADVANCED: "Advanced" }

export function ModuleList({ modules, isGuest }: { modules: Module[]; isGuest: boolean }) {
  const [query, setQuery] = useState("")
  const [difficulty, setDifficulty] = useState("")
  const [localCompleted, setLocalCompleted] = useState<string[]>([])

  useEffect(() => {
    if (!isGuest) return
    try {
      const value = JSON.parse(localStorage.getItem("ascent_completed_modules") ?? "[]")
      if (Array.isArray(value)) setLocalCompleted(value)
    } catch {}
  }, [isGuest])

  const search = query.trim().toLowerCase()
  const visible = modules.filter(module =>
    (!difficulty || module.difficulty === difficulty) &&
    (!search || `${module.title} ${module.summary}`.toLowerCase().includes(search))
  )

  return (
    <>
      <div className="catalog-filters library-filters">
        <label className="catalog-search"><Search size={17} aria-hidden="true" /><input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Search lessons" aria-label="Search lessons" /></label>
        <select aria-label="Level" value={difficulty} onChange={event => setDifficulty(event.target.value)}>
          <option value="">All levels</option>
          {Object.entries(difficultyLabels).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
        </select>
      </div>
      <div className="catalog-summary">
        <p role="status">{visible.length} {visible.length === 1 ? "lesson" : "lessons"}</p>
        {(query || difficulty) && <button type="button" onClick={() => { setQuery(""); setDifficulty("") }}>Clear filters</button>}
      </div>
      {visible.length === 0 ? <div className="catalog-empty"><h3>No matching lessons</h3><p>Try a different search or clear the filters.</p></div> : (
        <div className="library-list">
          {visible.map(module => (
            <Link key={module.slug} href={`/learn/${module.slug}`}>
              <div>
                <div className="library-meta">
                  <span>{difficultyLabels[module.difficulty] ?? module.difficulty}</span>
                  {module.reviewed && <span>Reviewed {module.reviewed}</span>}
                  {(module.completed || (isGuest && localCompleted.includes(module.slug))) && <span><Check size={14} aria-hidden="true" /> Completed</span>}
                </div>
                <h3>{module.title}</h3>
                <p>{module.summary}</p>
              </div>
              <ArrowRight size={18} className="shrink-0" aria-hidden="true" />
            </Link>
          ))}
        </div>
      )}
    </>
  )
}
