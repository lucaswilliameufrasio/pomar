/** TUI do jardim: cada repo é uma planta. */
import {
  type AppOptions,
  type Frame,
  type Key,
  matchesShortcut,
  paint,
  type Rect,
  type StyleInput,
  text,
} from "tui"

import type { GardenData } from "./data.ts"
import {
  ageLabel,
  colorOf,
  gardenCounts,
  glyph,
  healthBar,
  kindLabel,
  type Plant,
} from "./model.ts"

export interface PomarOptions {
  load: () => GardenData
  refreshMs?: number
  now?: () => number
  onQuit?: () => void
}

type Mode = "garden" | "detail"

const CELL_WIDTH = 22
const CELL_HEIGHT = 2

function clip(value: string, size: number): string {
  return value.length <= size ? value : `${value.slice(0, Math.max(0, size - 1))}…`
}

function ago(at: number, now: number): string {
  if (at <= 0) return "—"
  const minutes = Math.floor((now - at) / 60_000)
  if (minutes < 1) return "agora"
  if (minutes < 60) return `há ${minutes}m`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `há ${hours}h`
  return `há ${Math.round(hours / 24)}d`
}

export function createPomar(options: PomarOptions): AppOptions {
  const refreshMs = options.refreshMs ?? 15_000
  const now = options.now ?? (() => Date.now())
  const onQuit = options.onQuit ?? (() => process.exit(0))

  let data: GardenData = { plants: [], generatedAt: 0, path: "", error: "" }
  let loadedAt = 0
  let mode: Mode = "garden"
  let cursor = 0
  let columns = 1

  function reload(): void {
    data = options.load()
    loadedAt = now()
  }

  function ensureLoad(): void {
    if (now() - loadedAt >= refreshMs) reload()
  }

  function move(delta: number): void {
    const count = data.plants.length
    if (count === 0) return
    cursor = Math.max(0, Math.min(count - 1, cursor + delta))
  }

  function layout(frame: Frame): { cols: number; visibleRows: number; perPage: number; page: number; start: number } {
    const cols = Math.max(1, Math.floor((frame.rect.columns - 2) / CELL_WIDTH))
    const visibleRows = Math.max(1, Math.floor((frame.rect.rows - 3) / CELL_HEIGHT))
    const perPage = cols * visibleRows
    const page = Math.floor(cursor / perPage)
    return { cols, visibleRows, perPage, page, start: page * perPage }
  }

  function drawHeader(frame: Frame): void {
    const right = frame.rect.columns - 2
    let x = text(frame, 1, 0, "pomar", frame.theme.heading, frame.rect)
    x = text(frame, x, 0, " · jardim dos repos", frame.theme.muted, frame.rect)

    if (data.error !== "" || data.plants.length === 0) return

    const counts = gardenCounts(data.plants)
    const segments: Array<{ text: string; style: StyleInput }> = [
      { text: ago(data.generatedAt, now()), style: frame.theme.muted },
      {
        text: `${counts.total} plantas · ${counts.seca} secas · ${counts.mato} mato · ${counts.erva} ervas · ${counts.flor} flores`,
        style: counts.seca > 0 ? frame.theme.destructive : frame.theme.muted,
      },
    ]
    let cursorX = right
    for (let index = segments.length - 1; index >= 0; index--) {
      const segment = segments[index]
      if (!segment) continue
      const at = cursorX - segment.text.length
      if (at <= x + 1) break
      text(frame, at, 0, segment.text, segment.style, frame.rect)
      cursorX = at - 3
    }
  }

  function drawGarden(frame: Frame, plants: Plant[]): void {
    const { cols, perPage, page, start } = layout(frame)
    columns = cols

    text(frame, 1, 1, "✿ flor  ♧ erva  ♣ mato  ♠ seca", frame.theme.muted, frame.rect)

    for (let index = 0; index < perPage; index++) {
      const plant = plants[start + index]
      if (plant === undefined) break
      const column = index % cols
      const row = Math.floor(index / cols)
      const x = 1 + column * CELL_WIDTH
      const y = 2 + row * CELL_HEIGHT
      const selected = start + index === cursor

      if (selected) {
        paint(frame, { x, y, columns: CELL_WIDTH - 1, rows: CELL_HEIGHT }, frame.theme.selected)
        text(frame, x, y, "▸", frame.theme.primary)
      }

      const tone: StyleInput = { fg: colorOf(plant.kind) }
      text(frame, x + (selected ? 1 : 0), y, glyph(plant.kind), tone)
      text(frame, x + 3, y, kindLabel(plant.kind), tone)
      text(frame, x + 10, y, healthBar(plant.health, 6), tone)
      text(frame, x, y + 1, clip(plant.name, CELL_WIDTH - 2), frame.theme.muted)
    }

    const pages = Math.max(1, Math.ceil(plants.length / perPage))
    text(frame, 1, frame.rect.rows - 1, "↑↓←→ mover · enter detalhe · ctrl+r reler · ctrl+c sair", frame.theme.muted, frame.rect)
    const count = `${plants.length} plantas · página ${page + 1}/${pages}`
    text(frame, frame.rect.columns - count.length - 1, frame.rect.rows - 1, count, frame.theme.muted)
  }

  function drawDetail(frame: Frame, plant: Plant, rect: Rect): void {
    const widths = 12
    let y = rect.y
    const field = (name: string, value: string): void => {
      text(frame, rect.x, y, name.padEnd(widths), frame.theme.muted, rect)
      text(frame, rect.x + widths, y, value, undefined, rect)
      y++
    }

    text(frame, rect.x, y, `${glyph(plant.kind)} ${plant.name}`, frame.theme.heading, rect)
    y++
    text(frame, rect.x, y, "─".repeat(Math.max(0, rect.columns)), frame.theme.muted, rect)
    y += 2

    field("tipo", `${kindLabel(plant.kind)} · saúde ${healthBar(plant.health, 10)}`)
    field("caminho", plant.path)
    field("branch", plant.branch ?? "—")
    field("sujeira", `${plant.dirty} arquivos`)
    field("atrás", plant.behind === 0 ? "em dia" : `${plant.behind} commits`)
    field("parado", plant.ageDays === null ? "sem commit" : ageLabel(plant))
    field("checkout", plant.worktree ? "worktree" : "principal")
  }

  return {
    fps: 2,
    view: (frame) => {
      ensureLoad()
      drawHeader(frame)

      if (data.error !== "") {
        text(frame, 1, 2, data.error, frame.theme.destructive, frame.rect)
      } else if (data.plants.length === 0) {
        text(frame, 1, 2, "Jardim vazio. Rode o varre para plantar.", frame.theme.muted, frame.rect)
      } else if (mode === "detail") {
        const plant = data.plants[Math.min(cursor, data.plants.length - 1)]
        if (plant === undefined) mode = "garden"
        else {
          drawDetail(frame, plant, { x: 1, y: 2, columns: frame.rect.columns - 2, rows: frame.rect.rows - 3 })
          text(frame, 1, frame.rect.rows - 1, "esc voltar · ctrl+r reler · ctrl+c sair", frame.theme.muted, frame.rect)
        }
      } else {
        drawGarden(frame, data.plants)
      }

    },

    keys: (key) => {
      if (matchesShortcut(key, "ctrl+c")) {
        onQuit()
        return true
      }
      if (mode === "detail") {
        if (matchesShortcut(key, "escape") || matchesShortcut(key, "enter")) {
          mode = "garden"
          return true
        }
        if (matchesShortcut(key, "ctrl+r")) {
          reload()
          return true
        }
        return false
      }
      if (matchesShortcut(key, "enter")) {
        mode = "detail"
        return true
      }
      if (matchesShortcut(key, "left")) {
        move(-1)
        return true
      }
      if (matchesShortcut(key, "right")) {
        move(1)
        return true
      }
      if (matchesShortcut(key, "up")) {
        move(-columns)
        return true
      }
      if (matchesShortcut(key, "down")) {
        move(columns)
        return true
      }
      if (matchesShortcut(key, "pageup")) {
        move(-columns * 5)
        return true
      }
      if (matchesShortcut(key, "pagedown")) {
        move(columns * 5)
        return true
      }
      if (matchesShortcut(key, "ctrl+r")) {
        reload()
        return true
      }
      return false
    },
  }
}
