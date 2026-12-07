import { readFileSync } from "node:fs"
import { join } from "node:path"

import { gardenOf, type GardenRepo, type Plant } from "./model.ts"

export interface GardenData {
  plants: Plant[]
  generatedAt: number
  path: string
  error: string
}

export function defaultDataPath(): string {
  const base = process.env.XDG_STATE_HOME ?? join(process.env.HOME ?? "", ".local", "state")
  return process.env.POMAR_DATA ?? process.env.VARRE_CACHE ?? join(base, "varre", "snapshot.json")
}

interface VarreSnapshot {
  generatedAt?: number
  repos?: GardenRepo[]
}

export function readGarden(path: string, now: number): GardenData {
  let raw: string
  try {
    raw = readFileSync(path, "utf8")
  } catch (error) {
    if ((error as { code?: string }).code === "ENOENT") {
      return { plants: [], generatedAt: 0, path, error: `sem dados em ${path}; rode varre` }
    }
    return { plants: [], generatedAt: 0, path, error: `não consegui ler ${path}: ${(error as Error).message}` }
  }
  try {
    const snapshot = JSON.parse(raw) as VarreSnapshot
    const repos = Array.isArray(snapshot.repos) ? snapshot.repos : []
    return {
      plants: gardenOf(repos, now),
      generatedAt: typeof snapshot.generatedAt === "number" ? snapshot.generatedAt : 0,
      path,
      error: "",
    }
  } catch (error) {
    return { plants: [], generatedAt: 0, path, error: `${path} não é JSON: ${(error as Error).message}` }
  }
}
