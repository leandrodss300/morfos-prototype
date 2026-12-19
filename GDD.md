# GDD v1.1 — Morfos (Projeto de Estudo / Protótipo)

## 1. Visão Geral
- **Nome das criaturas:** Morfos (pixel art, variação modular por classe/partes).
- **Foco:** Protótipo jogável sem monetização/Web3, com PvE para progressão/farm e PvP ilimitado como foco competitivo futuro.
- **Formato de batalha:** 3v3 por turnos, baseado em cartas originadas das partes do corpo.

## 2. Classes, Status Base e Vantagem Elemental
- **Classes:** Água, Planta, Sombra, Fogo.
- **Ordem de prioridade (Speed / desempate):** Água -> Planta -> Sombra -> Fogo.
- **Speed Final:** `Speed Base do Corpo + Speed das Partes (Cauda como alavanca)`. Em empate exato, respeita a ordem de prioridade.
- **Defesa:** existe apenas no status base do corpo (não nas partes).
- **Partes:** Costas, Cauda, Boca, Chifre (geram cartas/bônus) e Olhos (apenas passiva, sem stats e fora do deck).
- **Vantagem elemental:** +10% (Planta > Água > Fogo > Planta; Sombra neutro no MVP).

## 3. Economia, Deck e Timer
- **Energia:** 3 inicial, +2 por turno, teto 15.
- **Deck e mão:** deck compartilhado (3 cópias/parte); mão máx. 10 (Skip bloqueado em 10/10; Skip normal compra +1 se < 10).
- **Timer de 20s / AFK:**
  - 1ª a 3ª vez: encerra a vez, +1 carta (se < 10) e +1 energia.
  - 4ª a 9ª vez: encerra a vez sem compra e sem energia.
  - 10ª vez: derrota por abandono.

## 4. Escudos, Stun e Combate
- **Ciclos vs. Turnos:** Escudo conta em ciclos (retorno ao turno do dono); Veneno conta em turnos individuais (fila FIFO, 3 turnos por stack, sem reset ao empilhar, ignora escudo e defesa base).
- **Duração do escudo:** padrão 2 ciclos; carta de armadilha de Stun da Planta = escudo + proteção de 1 ciclo.
- **Soma e consumo:** soma simples na HUD; cada camada mantém seu ciclo sem puxar saldo de outra.
- **Stun reativo:** só dispara na quebra TOTAL (escudo -> 0) enquanto a camada de 1 ciclo estiver ativa; interrompe o combo na hora e descarta as cartas restantes (energia já paga).
- **Fim de turno:** 1) Cura/Cleanse (área: 1 stack; alvo único: até 2 FIFO; desespero próprio: custo altíssimo e limpa tudo) -> 2) Tique de Veneno -> 3) Expiração de stacks/ciclos.

## 5. HUD
- Ícones compactos acima do Morfo (buffs, debuffs, armadilha armada, escudo total, stacks) e sequência do combo com indicação de corte por Stun.