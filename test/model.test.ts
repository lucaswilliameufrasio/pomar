import assert from "node:assert/strict"
import { test } from "node:test"

import {
  ageLabel,
  colorOf,
  dirtyOf,
  gardenCounts,
  gardenOf,
  glyph,
  healthBar,
  kindLabel,
  type GardenRepo,
  plantOf,
} from "../src/model.ts"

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

test("classifica flor, erva, mato e seca", () => {
  assert.equal(plantOf(repo(), NOW).kind, "flor")
  assert.equal(plantOf(repo({ modified: 2 }), NOW).kind, "erva")
  assert.equal(plantOf(repo({ modified: 12 }), NOW).kind, "mato")
  assert.equal(plantOf(repo({ lastCommitAt: NOW - 120 * DAY }), NOW).kind, "seca")
  assert.equal(plantOf(repo({ lastCommitAt: null }), NOW).kind, "seca")
})

test("sujeira e saúde", () => {
  assert.equal(dirtyOf(repo({ staged: 1, modified: 2, untracked: 3 })), 6)
  const saudavel = plantOf(repo({ lastCommitAt: NOW }), NOW)
  const seco = plantOf(repo({ lastCommitAt: NOW - 200 * DAY }), NOW)
  assert.equal(saudavel.health, 1)
  assert.ok(seco.health < saudavel.health)
})

test("o jardim põe sede e mato primeiro", () => {
  const plants = gardenOf(
    [
      repo({ name: "flor" }),
      repo({ name: "seca", lastCommitAt: NOW - 200 * DAY }),
      repo({ name: "mato", modified: 20 }),
      repo({ name: "erva", modified: 2 }),
    ],
    NOW,
  )
  assert.deepEqual(plants.map((plant) => plant.name), ["seca", "mato", "erva", "flor"])
  assert.deepEqual(gardenCounts(plants), { total: 4, seca: 1, mato: 1, erva: 1, flor: 1 })
})

test("glifos, cores e barra", () => {
  assert.equal(glyph("flor"), "✿")
  assert.equal(kindLabel("seca"), "seca")
  assert.match(colorOf("mato"), /^#/)
  assert.equal(healthBar(1, 4), "████")
  assert.equal(healthBar(0, 4), "░░░░")
  assert.equal(ageLabel(plantOf(repo({ lastCommitAt: NOW - 3 * DAY }), NOW)), "3d")
})
