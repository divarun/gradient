"use client"

import { useState, useEffect } from "react"

const ROLE_KEY = "ascent_guest_role"
const DIFF_KEY = "ascent_filter_difficulty"

export function useContentFilters<T extends { roles: string[]; difficulty: string }>(items: T[]) {
  const [role, setRole] = useState("ALL")
  const [difficulty, setDifficulty] = useState("ALL")
  const [mounted, setMounted] = useState(false)

  const showRoleFilter = ["PM", "EM", "IC"].some(r => items.some(item => !item.roles.includes(r)))

  useEffect(() => {
    setMounted(true)
    const savedRole = localStorage.getItem(ROLE_KEY)
    if (savedRole) setRole(savedRole)
    const savedDiff = localStorage.getItem(DIFF_KEY)
    if (savedDiff) setDifficulty(savedDiff)
  }, [])

  function selectRole(r: string) {
    const next = role === r && r !== "ALL" ? "ALL" : r
    setRole(next)
    if (next !== "ALL") localStorage.setItem(ROLE_KEY, next)
    else localStorage.removeItem(ROLE_KEY)
  }

  function selectDifficulty(d: string) {
    const next = difficulty === d && d !== "ALL" ? "ALL" : d
    setDifficulty(next)
    if (next !== "ALL") localStorage.setItem(DIFF_KEY, next)
    else localStorage.removeItem(DIFF_KEY)
  }

  function resetAll() {
    setRole("ALL")
    setDifficulty("ALL")
    localStorage.removeItem(ROLE_KEY)
    localStorage.removeItem(DIFF_KEY)
  }

  const visible = items.filter(item =>
    (role === "ALL" || item.roles.includes(role)) &&
    (difficulty === "ALL" || item.difficulty === difficulty)
  )

  return { role, selectRole, difficulty, selectDifficulty, resetAll, visible, showRoleFilter, mounted }
}
