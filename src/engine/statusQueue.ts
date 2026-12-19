import {
  POISON_TURNS_PER_STACK,
  type CleanseMode,
  type DebuffEntry,
  type PoisonStack,
  type PoisonQueueState,
} from './types.ts'

export interface PoisonTickResult {
  damage: number
  queue: PoisonQueueState
}

export function addPoisonStack(
  queue: PoisonQueueState,
  damagePerTurn: number,
): PoisonQueueState {
  if (damagePerTurn <= 0) return { fifo: [...queue.fifo] }
  return {
    fifo: [
      ...queue.fifo,
      { damagePerTurn, turnsRemaining: POISON_TURNS_PER_STACK },
    ],
  }
}

export function pushPoisonStack(
  queue: readonly PoisonStack[],
  damagePerTurn: number,
): PoisonStack[] {
  if (damagePerTurn <= 0) return [...queue]
  return [...queue, { damagePerTurn, turnsRemaining: POISON_TURNS_PER_STACK }]
}

export function tickPoison(queue: PoisonQueueState): PoisonTickResult {
  let damage = 0
  const fifo: PoisonStack[] = []

  for (const stack of queue.fifo) {
    const turnsRemaining = stack.turnsRemaining - 1
    damage += stack.damagePerTurn
    if (turnsRemaining > 0) fifo.push({ ...stack, turnsRemaining })
  }

  return { damage, queue: { fifo } }
}

export function cleanseDebuffs(
  queue: readonly DebuffEntry[],
  mode: CleanseMode,
): DebuffEntry[] {
  if (mode === 'SELF_ALL') return []
  const removeCount = mode === 'AREA_1' ? 1 : 2
  return queue.slice(removeCount)
}

export function tickDebuffs(queue: readonly DebuffEntry[]): DebuffEntry[] {
  return queue
    .map((entry) => ({ ...entry, turnsRemaining: entry.turnsRemaining - 1 }))
    .filter((entry) => entry.turnsRemaining > 0)
}
