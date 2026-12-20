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

## Fase 2: asa do Noctis, proporção e encaixe fino (20/12/2026)

Somente `src/ui/spriteAtlas.ts` foi alterado (`src/engine/`, `src/main.ts` e `src/ui/boardView.ts` intactos). Não havia PNG novo da asa em `public/assets/sprites/` (só a folha modular) nem `tmp/referencia.png`, então a asa foi resolvida por código, sem imagem gerada.

- **Asa do Noctis (por código):** pixel art desenhada em canvas a partir de um mapa de pixels (`NOCTIS_WING_PIXELS`, pixel de 2px, paleta azul-noite/roxo `#14102e`/`#453578`/`#7763b8`/`#9a86d6`), atrás de `tail`/`body`/`back`, com raiz dobrada para dentro do corpo e sombra de contato. Âncora pela silhueta como o `tail`: `NOCTIS_WING_SOCKET = { x: -0.02, y: 0.27 }` (x a partir da borda traseira), `NOCTIS_WING_PIVOT = { x: 0.75, y: 0.45 }`, `NOCTIS_WING_SCALE = 2.3`. A asa acompanha a peça `back` nas `sourceParts` e espelha junto no flip da equipe inimiga. A fumaça do `back` foi reduzida (escala 0.5 → 0.32) e movida para o ombro (`x 0.06 → 0.16`, `y 0.35 → 0.42`) para não cobrir a asa.
- **Proporção:** `BODY_TARGET_AREA` 8400 → **9000**. Testado 8400–9400 medindo as caixas de todas as peças no slot 144×144: 9000 é o maior sem corte (9200 corta o respingo do Aqua em ~1px e encosta a asa do Noctis na borda; 9400 também corta a fumaça do Umbra e a asa). Em 9000, as caixas mais justas são: respingo do Aqua x≈0, fumaça do Umbra x≈0, asa do Noctis x≈1, chama do Igneo y≈2.
- **Encaixe fino:** Igneo — rochas do ombro traseiro mais baixas e tocando o corpo (`back` x 0.24 → 0.22, y -0.03 → 0.03) e chama um pouco mais baixa para não cortar no topo com o corpo maior (`horn` y -0.07 → -0.04). Maris — coral um pouco acima (`horn` y -0.06 → -0.07); conferido que o coral direito não cobre o olho direito. Aqua — respingo da cauda visível fora do corpo e sem sobrepor o rosto, sem cortar na borda (`tail` x -0.06 → -0.01). Umbra — chifres mais volumosos (escala do `horn` 1.1 → 1.18).
- **Estados conferidos:** equipe inimiga espelhada (asa, rochas e nadadeira espelham junto, sem corte), carta selecionada/realce amarelo (outline fora do contêiner do sprite, não corta peça) e Morfo com 0 de vida (sprite inalterado, só a barra de vida zera — nenhum estado quebra o visual; nenhum ajuste em `boardView.ts` foi necessário).
- **Validação:** montagem 3×2 dos 6 Morfos renderizada e conferida peça a peça (`tmp/montage-f.png`, não versionada); `npx vitest run` 2 arquivos / 8 testes passando; `npm run build` limpo; diff restrito a `src/ui/spriteAtlas.ts` (+ estes relatórios).
- **Pendente de ajuste fino (opcional):** se a asa parecer clara demais no jogo, escurecer a membrana `m: '#453578'` → `'#3a2d68'`; se quiser corpos ainda maiores, 9200 exige `tail` do Aqua x -0.01 → 0.02 e asa do Noctis com `NOCTIS_WING_PIVOT.x` 0.75 → 0.72.

## Correção da Fase 2 (20/12/2026, a pedido do Leandro)

O Leandro rejeitou a asa desenhada por código e enviou a imagem alvo (`tmp/referencia.png`). Correções, só em `src/ui/spriteAtlas.ts`:

- **Asa removida por completo** (mapa de pixels, paleta e desenho apagados; backup da versão com asa em `tmp/spriteAtlas-com-asa-2026-12-20.ts`).
- **Corpos de volta ao tamanho da referência:** `BODY_TARGET_AREA` 9000 → 8400.
- **Peças menores, como na referência:** Aqua casco 0.82 → 0.68 e respingo 0.85 → 0.65; Flora chifres 1.08 → 0.88 e boca 0.8 → 0.55; Umbra espinhos 1.18 → 0.95, boca 1.1 → 0.65 e fumaça mais discreta; Igneo chama 0.85 → 0.72, rochas 0.85 → 0.68 (de volta ao ombro alto) e cauda 0.85 → 0.65; Noctis cristais 0.88 → 0.78, olhos 0.76 → 0.68, boca 0.8 → 0.55 e fumaça discreta atrás do corpo; Maris coral 0.88 → 0.8, nadadeira 0.85 → 0.75 e cauda 1.05 → 0.9.
- **Validação:** montagem 3×2 conferida contra a referência (`tmp/montage-f.png`); `npx vitest run` 8/8; `npm run build` limpo; `src/engine/` e `src/main.ts` sem alterações.

## Piloto Aqua: âncora por raiz, rotação, recorte e camadas por Morfo (20/12/2026)

Refatoração em `src/ui/spriteAtlas.ts` (os outros cinco Morfos mantêm o comportamento anterior):

- Novas tabelas opcionais por Morfo: `MORFO_PART_ANCHORS` (raiz da peça que encosta no corpo, em vez do centro de massa), `MORFO_PART_ROTATIONS` (graus em torno da raiz), `MORFO_PART_CROPS` (recorte da célula) e `MORFO_LAYER_ORDERS` (ordem de camadas própria).
- Aqua: ordem `tail → body → back → horn → eyes → mouth` (respingo atrás; casco na frente cobrindo o bico da gota da folha, que a referência não tem; broto sobre o casco). Âncoras: casco `{0.62, 0.8}`, broto `{0.5, 0.92}` (base do caule), respingo `{0.86, 0.8}`. Rotações: casco -12°, broto -6°, respingo -4°.
- Recorte do horn do Aqua `{x: 0.27, y: 0.02, width: 0.34, height: 0.96}`: a célula traz três brotos e a referência usa só o central.
- Sockets/escalas do Aqua reajustados contra `tmp/referencia.png` (casco 0.66, broto 0.55×0.95, respingo 0.45, boca 0.6).
- Validação: comparação lado a lado com a referência, montagem 3×2 (`tmp/montage-f.png`), `npx vitest run` 8/8, `npm run build` limpo, `src/engine/` e `src/main.ts` intactos. Próximo passo, se aprovado: aplicar o mesmo método aos outros cinco, um por vez.
- Ajuste fino do piloto (a pedido do Leandro): nova tabela `MORFO_BODY_SCALES` achata o corpo do Aqua (`x 1.06, y 0.94`) para ficar redondo como na referência; casco maior e mais inclinado (0.74, -16°) cobrindo o lado esquerdo, broto menor e mais ereto (0.48×0.85, +10°), respingo menor (0.4), olhos maiores (0.78) e boca menor (0.5). Vitest 8/8 e build limpo.

## Mini-rig estilo Spine (20/12/2026)

Pesquisa a pedido do Leandro sobre como Axie Infinity e as comunidades encaixam partes (detalhes e fontes em `TECNOLOGIA_ENCAIXE_PARTES.md`): esqueleto Spine 2D com ossos, slots em ordem de desenho e attachments/skins autorados na pose de montagem. Trouxemos a tecnologia como um mini-rig sem dependência nova em `src/ui/spriteAtlas.ts`: `MorfoRigBone` (`root → body → um osso por peça`, na raiz da peça, com rotação), `MorfoRigSlot` (ordem de desenho) e attachment = recorte da folha preso ao slot. `?spriteDebug=1` desenha o esqueleto. Visual inalterado (montagem idêntica à anterior), vitest 8/8, build limpo. Isso prepara idle/dash/impacto animando ossos, sem redesenhar peças.

## Rig aplicado aos seis Morfos (20/12/2026)

Flora, Umbra, Igneo, Noctis e Maris ganharam âncoras por raiz, rotações, ordem de camadas própria e escala de corpo, conferidos contra `tmp/referencia.png` na montagem 3×2 (`tmp/montage-f.png`, inimigos espelhados como no jogo):

- **Flora:** corpo largo (1.08×0.9), samambaia atrás do corpo, chifres ancorados pela base sobre a cabeça, folha-cauda pelo cabinho.
- **Umbra:** espinhos ancorados pela base, fumaça das costas e da cauda atrás do corpo e menor, olhos menores.
- **Igneo:** chama ancorada pela base atrás das rochas do ombro (rochas inclinadas -10°), cauda de chama menor.
- **Noctis:** cristais assentados na cabeça (base ancorada), fumaça discreta atrás do corpo, sem asa.
- **Maris:** corais ancorados pela base, nadadeira dorsal atrás do corpo inclinada, cauda encaixada sem cortar no slot.

Validação: `npx vitest run` 8/8, `npm run build` limpo, `src/engine/` e `src/main.ts` intactos.

## Correção de encaixe com técnicas da comunidade (20/12/2026)

Aplicadas as técnicas restantes do Spine/Axie ao rig, a pedido do Leandro:

- **Offset de attachment** (`MORFO_PART_OFFSETS`): deslocamento em px da peça em relação ao osso, sem mover o osso (cauda da Flora/Umbra, costas do Umbra, cristais do Noctis, nadadeira do Maris).
- **Oclusão dividida / split slot** (`MORFO_PART_SPLITS`): a peça é desenhada em duas metades, raiz atrás do corpo e ponta na frente — chifres da Flora, espinhos do Umbra, base das rochas do Igneo, cristais do Noctis e corais do Maris agora nascem de dentro do corpo. (No casco do Aqua o split expôs o bico da gota e foi revertido.)
- **Recortes de célula** nas bocas do Umbra (só o miolo em ^) e do Noctis.
- Ajuste fino de sockets contra a referência: caudas e fumaças encostadas no corpo, cristais assentados.

Validação: montagem 3×2 conferida (`tmp/montage-f.png`), `npx vitest run` 8/8, `npm run build` limpo, engine/`main.ts` intactos.

## Idle flutuante animando os ossos (20/12/2026)

`drawMorfoSprite` aceita o tempo e anima o rig: osso root sobe/desce (±2,5px, ciclo de 2,4s), body respira (escala ±1,5% ancorada na base), ossos filhos herdam e tail/horn/back balançam com atraso (animação secundária). Fase diferente por Morfo para não flutuarem em sincronia. Loop via `requestAnimationFrame`, pausa com a aba oculta e respeita `prefers-reduced-motion`. Prévia em `tmp/idle-preview.gif`. Vitest 8/8 e build limpo.

## Segunda rodada de correções (20/12/2026, por voz)

Leandro: Igneo perfeito. Corrigido: corais do Maris desceram mais (sem flutuar); broto do Aqua foi mais para a direita, longe da concha; concha do Aqua desceu até a parte inferior encostar no corpo; olhos e boca de Aqua, Flora e Umbra um pouco mais para a direita; olhos e boca do Noctis um pouco mais para a esquerda na tela, com a boca centralizada entre os dois olhos. Vitest 8/8, build limpo, montagem e GIF atualizados.

## Correções pedidas pelo Leandro (20/12/2026)

Idle aprovado ("animação ficou perfeita"). Correções de encaixe: casco do Aqua desceu e entrou no corpo (e corpo um pouco mais estreito para não cortar o lado direito); corais do Maris desceram para a cabeça; rochas do Igneo desceram para o ombro; cauda do Maris subiu e perdeu a pontinha sobrando (recorte); cauda de fumaça do Umbra saiu de trás do corpo (maior, mais para fora e mais inclinada); olhos e boca dos seis deslocados para o lado oposto às costas (frente do Morfo). Vitest 8/8, build limpo, montagem e GIF atualizados.

