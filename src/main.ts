#!/usr/bin/env node
import { runApp } from "tui"

import { createPomar } from "./app.ts"
import { defaultDataPath, readGarden } from "./data.ts"

if (process.argv.includes("--version") || process.argv.includes("-v")) {
  console.log("pomar 0.1.0")
  process.exit(0)
}

const path = defaultDataPath()

runApp(
  createPomar({
    load: () => readGarden(path, Date.now()),
    refreshMs: 15_000,
  }),
)
