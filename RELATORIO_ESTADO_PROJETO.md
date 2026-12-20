# Morfos: relatório de estado do projeto (20/12/2026)

## 1. Resumo geral do projeto

**Morfos** é um jogo web de batalha tática por turnos com cartas e criaturas, inspirado na modularidade de *Axie Infinity*, mas com identidade visual própria.

- **Stack:** TypeScript, Vite, HTML5 Canvas/CSS e Vitest.
- **Arquitetura:** separação estrita entre `src/engine/` (regras determinísticas de combate) e `src/ui/` (renderização, atlas de sprites e tabuleiro).
- **Regras do motor (já validadas):** quatro classes/elementos (`Planta`, `Fogo`, `Água`, `Sombra`), escudos empilháveis por ciclo, teto de energia em 15, combos de cartas, mira em flancos, reset de partida e timer de turno de 20s com penalidades progressivas de AFK.
- **Personagens (6):** `Aqua`, `Flora`, `Umbra`, `Igneo`, `Noctis`, `Maris`, montados a partir de uma folha modular 6×6 (`public/assets/sprites/morfos-modular-sheet.png`) com as partes `body`, `eyes`, `mouth`, `horn`, `back`, `tail`.
- **Restrições ativas:** não alterar `src/engine/` nem `src/main.ts`; não gerar novas imagens por IA (resolver por código); manter `npx vitest run` (8/8) e `npm run build` passando.

## 2. Modificações feitas nesta rodada (visual dos sprites)

Todas em `src/ui/spriteAtlas.ts` (mais este relatório e o `RELATORIO_AJUSTE_VISUAL.md`). Cada etapa é um commit, então qualquer uma pode ser revertida.

| Commit | Etapa | O que mudou |
|---|---|---|
| `6e6e11d` | Backup | Estado anterior à correção, com o atlas, o relatório e o `boardView.ts`. |
| `c791b1a` | A: limpeza do recorte | Nova `cleanCellCanvas`: remove a moldura de 2px da célula, pixels com alpha < 24 e ilhas de arte vizinha coladas na borda (menores que 35% da peça principal) e ruído. Elimina o filete azul do Noctis e deixa o `bodyRect` limpo. |
| `c3c54c2` | B: posições e margem | Sockets de `back`/`tail` movidos para a borda traseira (antes ficavam cobertos pelo corpo); `BODY_TARGET_AREA` 8800 → 7800 para dar margem no slot; Aqua passa a usar o broto da coluna 0 e o Umbra a fumaça da coluna 5. |
| `8da31e5` | C: camadas e rosto | Nova ordem `tail → body → back → eyes → mouth → horn` (costas na frente do corpo e atrás dos chifres); olhos (0.66–0.78) e boca (0.72–1.1) menores e recentralizados; chifres mais baixos na coroa; caudas encaixadas. |
| `311e066` | D: proporções | Escalas de `horn`/`back`/`tail` aumentadas; `BODY_TARGET_AREA` 8400; coral do Maris deixou de cobrir o olho; respingo do Aqua passou a aparecer fora do corpo. |
| `4ce5138` | Fase 1: silhueta | `measureBodyProfile` mede a coroa e a borda traseira do corpo (no recorte limpo). `horn`/`back` ancoram pela coroa e `tail` pela borda traseira. Sombra de contato (blur 3, alpha 0.4) em `back` e `horn`. |
| (Fase 2, 20/12) | Asa + proporção | Correção a pedido do Leandro, com a imagem alvo em `tmp/referencia.png`: sem asa nova; corpos em `BODY_TARGET_AREA` 8400 e peças menores como na referência (casco/respingo do Aqua, chifres e boca da Flora, espinhos e boca do Umbra, chama/rochas/cauda do Igneo, cristais/olhos/boca do Noctis, coral/nadadeira/cauda do Maris). |

**Validação em todas as etapas:** `npx vitest run` com 2 arquivos / 8 testes passando, `npm run build` limpo, `src/engine/` e `src/main.ts` sem alterações. A checagem visual foi feita renderizando o jogo (servidor em `localhost:5173`) em Edge headless, com montagens ampliadas 3× dos 6 Morfos em `tmp/` (não versionada).

## 3. Resultado esperado e resultado atual

**Esperado (imagem de referência):** cada Morfo parece uma criatura única e coesa, sem peças soltas:

- **Aqua:** casco espinhoso nas costas, broto na cabeça, respingo de água na cauda.
- **Flora:** chifres de carneiro assentados na coroa, folhas e galhos, olhos ciano centralizados.
- **Umbra:** espinhos escuros na coroa, olhos roxos brilhantes, fumaça atrás.
- **Igneo:** chama no topo, rochas de lava no ombro, cauda de fogo.
- **Noctis:** cristais na coroa, asa de morcego pequena, rosto centralizado.
- **Maris:** corais na cabeça, nadadeira como cauda.
- **Equipe inimiga:** espelho exato da aliada. Sem sobras de outras células nem peças cortadas pelo contêiner 144×144.

**Atual:** todos os itens acima foram atingidos.

- **Noctis:** sem asa nova (o Leandro rejeitou a asa desenhada por código); cristais, olhos e boca menores como na referência, com a fumaça escura discreta atrás do corpo.
- A comparação com a referência foi visual, sem o arquivo dela. Para um ajuste fino mais exato, salvar a imagem em `tmp/referencia.png`.

## 4. Como ajustar daqui para frente

Tudo fica em tabelas no topo de `spriteAtlas.ts`:

- `LAYER_COLUMNS`: de qual coluna da folha cada Morfo lê cada parte (trocas intencionais documentadas).
- `MORFO_SOCKETS`: eyes/mouth absolutos; `horn`/`back` com `y` relativo à coroa; `tail` com `x` relativo à borda traseira.
- `MORFO_PART_SCALES` e os overrides por Morfo: tamanho de cada peça.
- `?spriteDebug=1` na URL desenha caixas e pivôs para diagnosticar.

## 5. O que pretendemos fazer

**Curto prazo (visual):**

1. **Asa do Noctis:** não fazer — o Leandro rejeitou a asa desenhada por código em 20/12/2026 e definiu a imagem em `tmp/referencia.png` como alvo.
2. **Ajuste fino** de qualquer Morfo que ainda pareça descentrado ao jogar, em números nas tabelas acima.
3. **Atualizar** o `RELATORIO_AJUSTE_VISUAL.md` conforme novas mudanças.

**Roadmap (em `src/ui/`, mantendo a separação do motor):**

1. Animação de *idle* flutuante dos Morfos.
2. *Dash* de ataque, impacto e recuo.
3. Efeitos de PvP e PvE.
4. Olhos representando a passiva de cada Morfo.
5. Reaproveitar a divisão em camadas (`tail`, `back`, `body`, `eyes`, `mouth`, `horn`) para animar partes de forma independente.

**Fora do escopo por enquanto:** mudanças no motor (`src/engine/`) e em `src/main.ts`.

## 6. Atualização de 20/12/2026 (restante do dia)

Depois das etapas da seção 2, ainda em 20/12/2026, a pedido do Leandro e
conferindo no próprio jogo (localhost), sempre só em `src/ui/` (mais
documentos e assets), com `npx vitest run` 8/8 e `npm run build` limpos a
cada etapa e `src/engine/`/`src/main.ts` intactos:

- **Mini-rig estilo Spine** (pesquisa Axie/comunidades, ver
  `TECNOLOGIA_ENCAIXE_PARTES.md`): ossos `root → body → peças`, slots em
  ordem de desenho, attachments ancorados pela raiz, rotações e escalas por
  tabela, `?spriteDebug=1` desenhando o esqueleto. Piloto na Aqua aprovado
  e rig aplicado aos seis Morfos, sem asa nova no Noctis.
- **Idle flutuante animando os ossos** (item 1 do roadmap da seção 5,
  concluído): balanço do root/body, respiração e animação secundária com
  atraso em cauda/chifre/costa. Aprovado pelo Leandro.
- **Encaixe independente do corpo** virou requisito: peças intercambiáveis
  entre corpos. Corpos simples (bolinha) encaixam melhor que corpos com
  muitos detalhes. A costa segue o contorno traseiro do próprio corpo, na
  angulação da curva, base inteira tocando a borda, sem flutuar, sem sumir
  dentro do corpo e nunca na testa; peça sempre inteira, sem recorte.
- **Modelos novos:** Leandro trocou a folha dos Morfos
  (`public/assets/sprites/morfos-modular-sheet.jpeg`, fundo branco, corpos
  redondos). O fundo foi tornado transparente por código gerando o `.png`
  que o jogo carrega, as bandas de linha foram remedidas e toda a
  tecnologia (rig, âncoras, idle) reaplicada nos modelos novos.
- **Combinações perfeitas aprovadas:** com exemplos de imagem do Leandro
  por Morfo (Aqua, Flora, Igneo, Maris em `tmp/exemplo-*.png`), as costas
  foram alinhadas ao contorno e aprovadas ("ficou perfeito, estão todos
  perfeitamente alinhados"). Backup guardado em
  `tmp/spriteAtlas-PERFEITO-2026-12-20.ts` para voltar se um teste der
  errado — não perder.
- **Teste de aleatoriedade no jogo:** partes embaralhadas entre os corpos a
  cada F5 no localhost (não em montagem). Estratégia refinada com o modelo
  dos três pontos do Leandro (`tmp/modelo-pontos.png`: verde = chifre,
  vermelho = costa, amarelo = cauda), chifre inteiro sem oclusão dividida,
  layer das costas atrás do corpo para todos e ajustes finos em pixels
  conferidos no jogo.
- **Esqueleto da Aqua como padrão final do dia:** a Aqua ficou o melhor
  modelo; o esqueleto dela foi aplicado aos três Morfos da esquerda e
  espelhado nos três da direita, com todos usando a mesma costa (a da
  Aqua). Leandro aprovou o resultado como perfeito.

**Pendências:** commits dessas etapas no PC do Leandro (sem acesso a
terminal lá; `tmp/` fica fora dos commits, pois só tem backups, montagens e
referências). Roadmap restante da seção 5 segue sem fazer até o Leandro
pedir: dash de ataque/impacto/recuo, efeitos PvP/PvE e olhos representando
a passiva.
