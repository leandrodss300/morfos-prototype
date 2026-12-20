# Relatório do ajuste visual dos Morfos

## Escopo e estado dos arquivos

Arquivos de código alterados no ajuste:

- `src/ui/spriteAtlas.ts`
- `src/ui/boardView.ts`

`src/main.ts` e `src/engine/` permaneceram intactos, conforme verificação de diff.

O estado do Git também mostrava estes arquivos não rastreados, já presentes antes do ajuste:

- `public/assets/sprites/morfos-modular-sheet.png`
- `tmp/atlas-debug.png`

## Validação

### `npx vitest run`

```text
Test Files  2 passed (2)
Tests       8 passed (8)
Duration    226ms
```

### `npm run build`

```text
> tsc && vite build
✓ 17 modules transformed.
dist/index.html                  0.46 kB │ gzip:  0.30 kB
dist/assets/index-CsUDhMuy.css   4.10 kB │ gzip:  1.46 kB
dist/assets/index-B3RB-kmm.js   31.35 kB │ gzip: 10.76 kB
✓ built in 71ms
```

## Âncoras e coordenadas

As âncoras `(x, y)` de `MORFO_SOCKETS` em `src/ui/spriteAtlas.ts`, na ordem olhos, boca, horn, back e tail:

| Morfo | Olhos | Boca | Horn | Back | Tail |
|---|---|---|---|---|---|
| Aqua | (.50, .40) | (.50, .62) | (.48, .10) | (.26, .25) | (.12, .78) |
| Flora | (.50, .37) | (.50, .58) | (.52, .16) | (.08, .22) | (.36, .72) |
| Umbra | (.50, .40) | (.50, .62) | (.50, .08) | (.28, .36) | (.31, .82) |
| Igneo | (.50, .40) | (.50, .62) | (.50, .16) | (.18, .53) | (.32, .75) |
| Noctis | (.50, .38) | (.50, .58) | (.50, .10) | (.14, .67) | (.12, .76) |
| Maris | (.50, .40) | (.50, .62) | (.50, .04) | (.30, .34) | (.20, .74) |

## Escalas

Escalas gerais: `tail: 0.90`, `back: 0.82`, `eyes: 1.00`, `mouth: 1.15`, `horn: 0.82`.

Overrides de escala uniforme:

- Aqua: `back: 0.72`, `horn: 0.72`
- Flora: `back: 0.42`, `horn: 0.80`, `tail: 0.78`
- Umbra: `mouth: 1.45`, `tail: 0.64`
- Igneo: `back: 0.60`, `horn: 0.72`, `tail: 0.62`
- Noctis: `horn: 0.46`, `back: 0.50`, `tail: 0.72`
- Maris: sem override; usa as escalas gerais

Overrides horizontais adicionais:

- Aqua: `horn: 0.78`
- Igneo: `back: 0.58`, `horn: 0.65`, `tail: 0.62`
- Noctis: `horn: 0.50`

Os overrides horizontais substituem apenas a escala em X; a escala uniforme continua sendo usada em Y.

## Ordem e mapeamento das camadas

A ordem de desenho é padronizada para todos: `tail → back → body → eyes → mouth → horn`.

Mapeamento de colunas do atlas por camada:

| Camada | Aqua | Flora | Umbra | Igneo | Noctis | Maris |
|---|---:|---:|---:|---:|---:|---:|
| Body, eyes, mouth | 0 | 1 | 2 | 3 | 4 | 5 |
| Horn | 1 | 1 | 5 | 2 | 4 | 3 |
| Back | 0 | 1 | 5 | 2 | 5 | 4 |
| Tail | 0 | 1 | 3 | 2 | 5 | 4 |

## Clipping

Em `src/ui/boardView.ts`, o wrapper do sprite tem:

```css
display: flex;
justify-content: center;
overflow: hidden;
width: 100%;
height: 144px;
```

Em `src/ui/spriteAtlas.ts`, o contêiner interno também usa `overflow: hidden` e mede `144 × 144px`.

## Offsets e console

O código não define um offset padrão compartilhado: as âncoras são declaradas por parte e por identidade para os seis Morfos. Assim, não há uma lista objetiva de diferenças em relação a um padrão comum inexistente.

Após recarregar a página e observar o console por três segundos, não foram capturados erros nem avisos. As mensagens registradas foram apenas os logs `debug` do Vite: conexão iniciada e estabelecida.

## Atualização do audit do atlas

Nesta etapa, somente `src/ui/spriteAtlas.ts` foi alterado; `src/ui/boardView.ts` permaneceu intacto. As âncoras de Flora, Umbra e Noctis, a escala de Flora e a ordem de camadas foram atualizadas na tabela acima.

As seleções de coluna secundária fora da coluna-base são intencionais; seus motivos foram registrados junto ao mapeamento em `src/ui/spriteAtlas.ts`: Aqua usa cachos marrons em `horn`; Umbra usa espinhos/fumaça escuros; Igneo usa armadura rochosa e chama; Noctis usa asa/cauda escura; Maris usa chifres de coral, barbatana e cauda ciano. Não foi mantida exceção de ordem para Aqua ou Igneo.

O box de 144px foi conferido contra os pixels não transparentes do atlas: com os anchors novos, `horn` de Umbra fica aproximadamente entre y=13 e y=74px, e `tail` de Noctis entre y=73 e y=112px.

Validação desta etapa:

```text
npx vitest run
Test Files  2 passed (2)
Tests       8 passed (8)
Duration    248ms

npm run build
> tsc && vite build
✓ 17 modules transformed.
dist/index.html                  0.46 kB │ gzip:  0.29 kB
dist/assets/index-CsUDhMuy.css   4.10 kB │ gzip:  1.46 kB
dist/assets/index-DK83irww.js   31.27 kB │ gzip: 10.73 kB
✓ built in 64ms
```

## Etapa A/B (20/12/2026)
- Recorte limpo por celula: moldura de 2px, alpha < 24 removido, ilhas coladas na borda (< 35% da peca principal) e ruido removidos (cleanCellCanvas).
- Sockets de back/tail agora ficam na borda traseira do body (x ~0.0-0.24) para aparecerem fora do corpo; horn centrado acima da coroa. BODY_TARGET_AREA 8800 -> 7800 para dar margem no slot.
- Mudancas de coluna: Aqua horn -> coluna 0 (broto, como no alvo); Umbra tail -> coluna 5 (fumaca).
- Escalas: olhos do Aqua 0.85 e Flora 0.8; back do Aqua 0.9 e do Igneo 0.75; horn do Flora 0.92, Noctis 0.62, Umbra 0.95.
- Validacao: vitest 8/8, build limpo, engine e main.ts intactos.

## Etapa C (20/12/2026)
- Ordem de camadas: tail -> body -> back -> eyes -> mouth -> horn (back agora na frente do body e atras dos chifres).
- Olhos (0.66-0.78) e boca (0.72-1.1) menores e recentralizados (eyes y 0.46-0.5, mouth y 0.65-0.68).
- Chifres mais baixos na coroa (Flora y 0.26, Umbra 0.15, Maris 0.14); caudas encaixadas em x 0.08; back sobre o ombro traseiro.

## Etapa D (20/12/2026)
- BODY_TARGET_AREA 8400; escalas de horn/back/tail aumentadas (ex.: Flora horn 1.08, Igneo back/tail 0.85, Noctis horn 0.88, Maris tail 1.05).
- Maris horn y 0.04 e escala 0.88 (coral nao cobre mais o olho); Aqua tail x -0.02 (respingo visivel fora do corpo).

## Fase 1: ancoragem pela silhueta (20/12/2026)
- measureBodyProfile mede, no recorte ja limpo do body, a coroa (linha onde a cupula atinge 35% da largura, ignorando brotos/orelhas/espinhos) e a borda traseira por linha.
- horn/back: socket.y agora e deslocamento a partir da coroa; tail: socket.x e deslocamento a partir da borda traseira na linha socket.y. eyes/mouth continuam absolutos.
- Sombra de contato (blur 3, alpha 0.4) em back e horn para dar profundidade e disfarcar a emenda.
- Pendente: asa de morcego do Noctis (nao existe na folha).
