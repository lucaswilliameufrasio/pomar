# pomar

Jardim ambiente: cada repositório vira uma planta conforme a sujeira e o tempo
parado. Sujo demais vira mato; sem commit há meses, seca; limpo, flor.

```
pomar · jardim dos repos      há 2m    120 plantas · 3 secas · 5 mato · 12 ervas · 100 flores
✿ flor  ♧ erva  ♣ mato  ♠ seca
▸♠ seca   ░░░░░░   ♠  seca   █░░░░░   ♠  seca   ██░░░░   ♠  seca   ███░░░
 api…               web…               infra…             game…
```

## Como funciona

Lê o retrato do `varre` (`~/.local/state/varre/snapshot.json`) e classifica
cada repo:

| planta | quando |
|---|---|
| `♠ seca` | último commit há mais de 90 dias, ou sem commit |
| `♣ mato` | mais de 10 arquivos com mudança |
| `♧ erva` | alguma mudança |
| `✿ flor` | limpo e recente |

A barra é a saúde: sujeira e seca tiram metade cada. Não altera nada; é só
leitura (e um motivo para abrir o `varre`).

## Requisitos

Requer Node 26 — `mise install` respeita o `mise.toml`.

## Uso

```sh
npm install
npm run build
ln -sfn "$PWD/bin/pomar" ~/.local/bin/pomar
pomar
```

Teclas: `↑↓←→` movem, `enter` detalha, `esc` volta, `ctrl+r` relê, `ctrl+c`
sai. `pgup/pgdn` pulam páginas.

## Popup no Herdr

```toml
[[keys.command]]
key = "prefix+m"
type = "popup"
command = "pomar"
description = "pomar: jardim dos repos"
width = "92%"
height = "85%"
```

## Variáveis

- `POMAR_DATA` — outro retrato (padrão: o do `varre`).

Se o retrato estiver velho, o cabeçalho mostra a idade; rode `varre` para
replantar.
