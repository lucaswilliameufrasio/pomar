/** O jardim: cada repo vira uma planta conforme sujeira e tempo parado. */

export interface GardenRepo {
  path: string
  name: string
  branch: string | null
  ahead: number
  behind: number
  staged: number
  modified: number
  untracked: number
  conflicts: number
  lastCommitAt: number | null
  worktree: boolean
}

export type PlantKind = "seca" | "mato" | "erva" | "flor"

export interface Plant {
  path: string
  name: string
  branch: string | null
  kind: PlantKind
  dirty: number
  behind: number
  ageDays: number | null
  health: number
  worktree: boolean
}

export const DRY_DAYS = 90
const DAY = 24 * 60 * 60 * 1000
const WEEDY_FILES = 10

export function dirtyOf(repo: GardenRepo): number {
  return repo.staged + repo.modified + repo.untracked + repo.conflicts
}

export function plantOf(repo: GardenRepo, now: number): Plant {
  const dirty = dirtyOf(repo)
  const ageDays =
    repo.lastCommitAt === null ? null : Math.max(0, Math.floor((now - repo.lastCommitAt) / DAY))

  let kind: PlantKind
  if (ageDays === null || ageDays > DRY_DAYS) kind = "seca"
  else if (dirty > WEEDY_FILES) kind = "mato"
  else if (dirty > 0) kind = "erva"
  else kind = "flor"

  const dryness = ageDays === null ? 1 : Math.min(1, ageDays / (DRY_DAYS * 2))
  const weeds = Math.min(1, dirty / (WEEDY_FILES * 2))
  const health = Math.max(0, Math.min(1, 1 - weeds * 0.5 - dryness * 0.5))

  return {
    path: repo.path,
    name: repo.name,
    branch: repo.branch,
    kind,
    dirty,
    behind: repo.behind,
    ageDays,
    health,
    worktree: repo.worktree,
  }
}

const RANK: Record<PlantKind, number> = { seca: 0, mato: 1, erva: 2, flor: 3 }

export function gardenOf(repos: readonly GardenRepo[], now: number): Plant[] {
  return repos
    .map((repo) => plantOf(repo, now))
    .sort((left, right) => {
      const byKind = RANK[left.kind] - RANK[right.kind]
      if (byKind !== 0) return byKind
      if (left.dirty !== right.dirty) return right.dirty - left.dirty
      const leftAge = left.ageDays ?? 99999
      const rightAge = right.ageDays ?? 99999
      if (leftAge !== rightAge) return rightAge - leftAge
      return left.name < right.name ? -1 : left.name > right.name ? 1 : 0
    })
}

export function gardenCounts(plants: readonly Plant[]): {
  total: number
  seca: number
  mato: number
  erva: number
  flor: number
} {
  const counts = { total: 0, seca: 0, mato: 0, erva: 0, flor: 0 }
  for (const plant of plants) {
    counts.total++
    counts[plant.kind]++
  }
  return counts
}

export function glyph(kind: PlantKind): string {
  if (kind === "flor") return "✿"
  if (kind === "erva") return "♧"
  if (kind === "mato") return "♣"
  return "♠"
}

export function kindLabel(kind: PlantKind): string {
  if (kind === "flor") return "flor"
  if (kind === "erva") return "erva"
  if (kind === "mato") return "mato"
  return "seca"
}

export function colorOf(kind: PlantKind): `#${string}` {
  if (kind === "flor") return "#b8bb26"
  if (kind === "erva") return "#8ec07c"
  if (kind === "mato") return "#fabd2f"
  return "#fb4934"
}

export function healthBar(health: number, size = 8): string {
  const filled = Math.max(0, Math.min(size, Math.round(health * size)))
  return "█".repeat(filled) + "░".repeat(size - filled)
}

export function ageLabel(plant: Plant): string {
  if (plant.ageDays === null) return "sem commit"
  if (plant.ageDays === 0) return "hoje"
  if (plant.ageDays < 30) return `${plant.ageDays}d`
  if (plant.ageDays < 365) return `${Math.round(plant.ageDays / 30)}m`
  return `${Math.round(plant.ageDays / 365)}a`
}
