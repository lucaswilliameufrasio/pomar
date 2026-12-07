import assert from "node:assert/strict"
import { test } from "node:test"

import { createTestApp } from "tui"

import { createPomar } from "../src/app.ts"
import type { GardenData } from "../src/data.ts"
import { gardenOf, type GardenRepo } from "../src/model.ts"

const NOW = new Date(2026, 11, 6, 12, 0, 0).getTime()
const DAY = 24 * 60 * 60 * 1000

function repo(overrides: Partial<GardenRepo> = {}): GardenRepo {
  return {
    path: "/home/u/projects/app",
    name: "app",
    branch: "main",
    ahead: 0,
    behind: 0,
    staged: 0,
    modified: 0,
    untracked: 0,
    conflicts: 0,
    lastCommitAt: NOW - DAY,
    worktree: false,
    ...overrides,
  }
}

function data(): GardenData {
  return {
    plants: gardenOf(
      [
        repo({ name: "flor" }),
        repo({ name: "erva", modified: 2 }),
        repo({ name: "mato", modified: 20 }),
        repo({ name: "seca", lastCommitAt: NOW - 200 * DAY }),
      ],
      NOW,
    ),
    generatedAt: NOW,
    path: "/x",
    error: "",
  }
}

function appWith(load: () => GardenData) {
  return createTestApp({
    ...createPomar({ load, now: () => NOW, refreshMs: 60_000, onQuit: () => {} }),
    columns: 110,
    rows: 24,
  })
}

test("desenha o jardim com as plantas", () => {
  const app = appWith(data)
  app.settle()
  const screen = app.screen().join("\n")
  assert.match(screen, /pomar/)
  assert.match(screen, /4 plantas · 1 secas · 1 mato · 1 ervas · 1 flores/)
  assert.match(screen, /seca/)
  assert.match(screen, /flor/)
})

test("enter abre o detalhe da planta escolhida", () => {
  const app = appWith(data)
  app.settle()
  app.press("right")
  app.settle()
  app.press("enter")
  app.settle()
  const screen = app.screen().join("\n")
  assert.match(screen, /tipo/)
  assert.match(screen, /saúde/)
  assert.match(screen, /mato/)
})

test("sem dados, explica o caminho", () => {
  const app = appWith(() => ({ plants: [], generatedAt: 0, path: "/x", error: "sem dados em /x; rode varre" }))
  app.settle()
  assert.match(app.screen().join("\n"), /rode varre/)
})
