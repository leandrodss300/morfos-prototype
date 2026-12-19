import type { CardEffect, Element, ShieldLayer } from './types.ts'

export interface EnemyAiCombatant {
  id: string
  hp: number
  maxHp: number
  element: Element
  attack?: number
  shieldLayers?: readonly ShieldLayer[]
  poisonStacks?: number
}

export interface EnemyAiState {
  allied: readonly EnemyAiCombatant[]
  enemies: readonly EnemyAiCombatant[]
}

export interface EnemyTurnAction {
  effect: Extract<CardEffect, 'damage' | 'shield' | 'poison'>
  value: number
}

export interface EnemyTurnPlan {
  actorId: string
  targetId: string
  actions: EnemyTurnAction[]
  reason: string
}

function chooseIndex(length: number, rng?: () => number): number {
  if (!rng) return 0
  const sample = rng()
  if (!Number.isFinite(sample)) return 0
  const normalized = Math.min(Math.max(sample, 0), 0.999999999)
  return Math.floor(normalized * length)
}

function selectActor(enemies: readonly EnemyAiCombatant[]): EnemyAiCombatant {
  return enemies.reduce((strongest, candidate) =>
    (candidate.attack ?? 0) > (strongest.attack ?? 0) ? candidate : strongest,
  )
}

function selectTarget(allies: readonly EnemyAiCombatant[]): EnemyAiCombatant {
  return allies.reduce((mostVulnerable, candidate) => {
    const candidateRatio = candidate.maxHp > 0 ? candidate.hp / candidate.maxHp : 0
    const currentRatio = mostVulnerable.maxHp > 0
      ? mostVulnerable.hp / mostVulnerable.maxHp
      : 0
    return candidateRatio < currentRatio ? candidate : mostVulnerable
  })
}

export function planEnemyTurn(
  state: EnemyAiState,
  rng?: () => number,
): EnemyTurnPlan | null {
  const livingEnemies = state.enemies.filter((enemy) => enemy.hp > 0)
  const livingAllies = state.allied.filter((ally) => ally.hp > 0)
  if (livingEnemies.length === 0 || livingAllies.length === 0) return null

  const actor = rng
    ? livingEnemies[chooseIndex(livingEnemies.length, rng)]
    : selectActor(livingEnemies)
  const target = rng
    ? livingAllies[chooseIndex(livingAllies.length, rng)]
    : selectTarget(livingAllies)
  const attackValue = Math.max(1, actor.attack ?? 10)
  const healthRatio = actor.maxHp > 0 ? actor.hp / actor.maxHp : 0
  const actions: EnemyTurnAction[] = [{ effect: 'damage', value: attackValue }]
  let reason = 'focus-lowest-health'

  if (healthRatio <= 0.4) {
    actions.push({ effect: 'shield', value: 15 })
    reason = 'defend-low-health'
  } else if ((target.poisonStacks ?? 0) === 0) {
    actions.push({ effect: 'poison', value: 5 })
    reason = 'damage-and-poison'
  }

  return {
    actorId: actor.id,
    targetId: target.id,
    actions,
    reason,
  }
}
