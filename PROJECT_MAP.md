# PROJECT_MAP.md — Morfos Prototype

- `GDD.md` — Regras oficiais v1.1.
- `PROJECT_MAP.md` — Este índice.
- `src/engine/types.ts` — Tipos centrais (ShieldLayer, PoisonStack, DebuffEntry, CardExecutionSpec, ComboQueueState, TurnTimerState).
- `src/engine/stats.ts` — Status base, bônus das partes, afinidade, vantagem elemental e desempate.
- `src/engine/shield.ts` — Pool de escudos, ciclos, expiração e Stun na quebra total.
- `src/engine/statusQueue.ts` — Fila FIFO de Veneno/debuffs e Cleanse.
- `src/engine/comboRunner.ts` — Execução de combos, corte por Stun e condições de Sombra.
- `src/engine/timer.ts` — Timer de 20s e escalada de AFK (1-3, 4-9, 10).
- `src/engine/turnResolver.ts` — Resolução de fim de turno.
- `src/data/classesBase.ts` — Tabelas base das 4 classes.
- `src/data/starterCards.ts` — As 16 cartas iniciais do MVP.
- `src/ui/` — `boardView.ts`, `battleHud.ts`, `turnTimerView.ts`.
- `src/engine/tests/combatRules.test.ts` — Testes obrigatórios das regras.
- Etapas 1–5 concluídas.
- `src/main.ts` e `src/ui/` já possuem seleção de Morfo/alvo, fila e execução de combo, encerramento de turno, teto de energia 15 e reset.