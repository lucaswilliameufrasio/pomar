#!/usr/bin/env node
import { runApp } from "tui"

import { createPomar } from "./app.ts"
import { defaultDataPath, readGarden } from "./data.ts"

import { VERSION } from "./version.ts"

const HELP = `pomar — jardim ambiente dos repositórios

uso:
  pomar                 abre a TUI
  pomar --version       mostra a versão
  pomar --help          mostra esta ajuda`

if (process.argv.includes("--help") || process.argv.includes("-h")) {
  console.log(HELP)
  process.exit(0)
}

if (process.argv.includes("--version") || process.argv.includes("-v")) {
  console.log(`pomar ${VERSION}`)
  process.exit(0)
}

const path = defaultDataPath()

runApp(
  createPomar({
    load: () => readGarden(path, Date.now()),
    refreshMs: 15_000,
  }),
)
