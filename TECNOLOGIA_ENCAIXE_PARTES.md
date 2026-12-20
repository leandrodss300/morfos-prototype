# Tecnologia de encaixe de partes (pesquisa 20/12/2026)

## O que as comunidades e o Axie Infinity fazem

O Axie Infinity não cola imagens soltas por posição chutada. O pacote oficial
`@axieinfinity/mixer` gera, a partir dos genes, um **esqueleto Spine 2D**
(`getAxieSpineFromGenes`), com dados em JSON (genes, amostras, variantes e
animações) e acessórios também em Spine, encaixados em slots nomeados do
corpo (ex.: `body-air`, `body-ground`, `body-cheek`). A versão 3D
(`unity-axie-mixer3d`) faz o mesmo: para cada parte, cria o objeto filho
**parentado ao ponto de encaixe (attach point) correspondente**.

A tecnologia por trás é o **Spine 2D** (animação esquelética 2D), padrão da
indústria e das comunidades de game dev:

- **Bones (ossos):** hierarquia de transformações (posição, rotação, escala).
  Mover um osso move todos os filhos — é assim que idle, ataque e recuo
  funcionam sem redesenhar nada.
- **Slots:** pontos de encaixe ligados a um osso, numa **ordem de desenho**
  fixa. O slot desacopla o osso da ordem: duas peças no mesmo osso podem
  ficar uma atrás e outra na frente de uma terceira.
- **Attachments:** a imagem presa ao slot, com offset/rotação/escala próprios
  em relação ao osso. A arte de cada parte já nasce desenhada na **pose de
  montagem (setup pose)**, no mesmo espaço de coordenadas do esqueleto.
- **Skins:** conjuntos de attachments que montam personagens inteiros a
  partir de peças; trocar a skin troca as peças sem tocar no esqueleto nem
  nas animações. É o equivalente aos genes do Axie: cada parte é uma skin.

O segredo do encaixe, portanto, não é um algoritmo de colagem: é a arte ser
autorada já encaixada num esqueleto comum, com raiz/pivô de cada peça no
ponto onde ela nasce do corpo.

## O que trouxemos para o Morfos

Um **mini-rig estilo Spine** dentro de `src/ui/spriteAtlas.ts`, sem
dependência nova (o Spine oficial é pago e pesado para o protótipo):

- `MorfoRigBone`: `root → body → um osso por peça`, cada osso na raiz da
  peça, com posição e rotação próprias (setup pose).
- `MorfoRigSlot`: ordem de desenho por Morfo (`MORFO_LAYER_ORDERS`).
- Attachment = recorte da folha (`MORFO_PART_CROPS`) preso ao slot, ancorado
  pela raiz (`MORFO_PART_ANCHORS`), girando com o osso
  (`MORFO_PART_ROTATIONS`).
- `?spriteDebug=1` agora desenha o esqueleto (linhas pai→filho e um ponto
  em cada osso), além das caixas das peças.

Isso prepara o roadmap: idle flutuante = animar o osso `body`; dash/impacto
= animar `root`/`body`; cauda e broto balançando = animar os ossos `tail` e
`horn`. Nenhuma animação foi ligada ainda.

## Próximos passos para encaixar como o modelo ideal

1. Aplicar âncoras/rotação/camadas/recorte aos outros cinco Morfos, um por
   vez, contra `tmp/referencia.png`.
2. Autorar as peças futuras já na pose de montagem: cada parte nova desenhada
   no lugar certo de um gabarito 144×144, com a raiz marcada — em vez de
   peças soltas numa folha que precisam ser adivinhadas depois.
3. Se um dia o projeto crescer, avaliar o Spine oficial (editor + runtime
   web) ou o Rive; o mini-rig atual já usa os mesmos conceitos, então a
   migração seria de dados, não de ideia.

## Fontes

- Pacote oficial do mixer do Axie (Spine a partir dos genes, slots de
  acessório): https://socket.dev/npm/package/@axieinfinity/mixer/overview/1.4.6
- Spine User Guide — Skins (montar personagens de peças):
  https://esotericsoftware.com/spine-skins
- Spine User Guide — Basic Concepts (ossos, slots, ordem de desenho):
  https://ar.esotericsoftware.com/spine-basic-concepts
- Unity Axie Mixer 3D (partes parentadas a attach points):
  https://axieinfinity.memos.pub/unity-axie-mixer3d/Packages/com.skymavis.axiemixer3d/README

## Padrão de referência: Flora e Igneo (20/12/2026)

Leandro definiu Flora e Igneo como os Morfos melhor encaixados e pediu o mesmo
padrão nos outros quatro (Aqua, Umbra, Noctis, Maris), para a peça encaixar
independente do corpo. O que faz Flora/Igneo funcionarem, aplicado aos demais:

1. Raiz enterrada: o socket fica fundo o bastante para a base da peça sumir
   dentro da silhueta do corpo, nunca pousada sobre a borda.
2. Oclusão dividida no horn: raiz atrás do corpo, ponta na frente.
3. Costas atrás do corpo ou com split, encostando no ombro/coroa.
4. Rosto na frente, oposto às costas, boca alinhada entre os olhos.

## Evolução em 20/12/2026 (depois do padrão Flora/Igneo)

O padrão acima foi o ponto de partida; o trabalho do dia refinou e, em
alguns pontos, corrigiu essas regras. Vale o que está nesta seção:

1. **Rig aplicado aos seis + idle flutuante.** Âncoras pela raiz, rotações,
   camadas e escalas foram aplicadas a todos os Morfos. O idle flutuante
   anima os ossos (root/body balançando ±2,5px em ciclo de 2,4s, respiração
   do body, cauda/chifre/costa com atraso, fases distintas por Morfo,
   respeitando `prefers-reduced-motion`). Leandro aprovou: "a animação
   ficou perfeita, gostei da balançadinha".
2. **Peças intercambiáveis.** Requisito do Leandro: cada parte (olho, boca,
   chifre, cauda, costa) tem que encaixar independente do corpo em que
   estiver, estilo Axie. A asa faz parte das costas (ex.: asa da Umbra,
   vulcão do Igneo, barbatana da Maris ficam nas costas).
3. **Corpos simples.** Corpos com muitos detalhes atrapalham o encaixe;
   corpo em bolinha simples, cor bonita e sem detalhes encaixa melhor.
4. **Costa no contorno traseiro do próprio corpo.** A costa segue o
   contorno de trás do corpo, na angulação da curva, com a base inteira
   tocando a borda: sem flutuar (nem a ponta inferior separada), sem ficar
   dentro/atrás do corpo a ponto de sumir, e nunca na testa/frente.
   Demarcações do Leandro (`tmp/demarcacao.png`, exemplos
   `tmp/exemplo-*.png`) são referência exata de posição e angulação.
5. **Peça inteira, sem recorte.** Não recortar/apagar metade de uma peça
   para fazê-la caber (ex.: asa da Umbra aparece inteira, só movida até as
   costas). O chifre também aparece inteiro: a oclusão dividida (split) do
   horn foi removida porque cortava a base do chifre.
6. **Modelos novos (folha nova).** Leandro trocou o modelo dos Morfos:
   `morfos-modular-sheet.jpeg` (fundo branco) foi convertida por código
   para PNG transparente, recortada pelas novas bandas de linha e toda a
   tecnologia (rig, âncoras, idle) reaplicada, sem os remendos da folha
   antiga (corpos recoloridos, trocas de coluna). Sem asa nova no Noctis.
7. **Combinações perfeitas aprovadas e backup.** Com exemplos do Leandro
   por Morfo, as costas foram alinhadas ao contorno e aprovadas: "ficou
   perfeito, estão todos perfeitamente alinhados, você acertou". Backup
   desse código em `tmp/spriteAtlas-PERFEITO-2026-12-20.ts` (não perder;
   restaurar se um teste der errado).
8. **Teste de aleatoriedade no jogo.** Olhos, boca, chifre, costa e cauda
   embaralhados entre os corpos a cada carregamento/F5 no localhost
   (`RANDOM_PART_TEST`), para ver no próprio jogo, não em montagem. A
   primeira versão não ficou boa e a estratégia mudou:
9. **Modelo dos três pontos** (`tmp/modelo-pontos.png`): ponto verde no
   topo da cabeça = chifre, ponto vermelho na lateral traseira = costa,
   ponto amarelo na traseira inferior = cauda. Sockets uniformes para
   todos a partir desses pontos, com ajustes finos em pixels pedidos pelo
   Leandro conferindo no jogo (chifre descendo/subindo até assentar inteiro
   na borda; costas movidas 30px para dentro).
10. **Layer das costas atrás do corpo** para todos: o corpo sobrepõe as
    costas e só a parte de fora aparece (`tail → back → body → horn →
    eyes → mouth`).
11. **Esqueleto da Aqua como padrão.** A Aqua ficou o melhor modelo: todo
    o esqueleto dela (pontos, angulação da costa, tamanhos, layers) foi
    aplicado igual aos três Morfos da esquerda e **espelhado** nos três da
    direita. Por fim, **todos com a mesma costa** (a da Aqua, fora do
    embaralhamento; olhos, boca, chifre e cauda seguem aleatórios no F5).
    Resultado aprovado pelo Leandro como perfeito.

Lição prática registrada: ao editar as tabelas por regex, conferir as
linhas afetadas — `MORFO_SOCKETS` e `MORFO_PART_ANCHORS` têm o mesmo
formato (`horn: { x, y }`) e uma edição descuidada já sobrescreveu as
âncoras, fazendo o chifre ancorar pelo topo e "não sair do lugar".
