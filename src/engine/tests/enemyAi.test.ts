import { describe, expect, it } from 'vitest'
import { planEnemyTurn, type EnemyAiState } from '../enemyAi.ts'

const state: EnemyAiState = {
  allied: [
    { id: 'ally-full', hp: 100, maxHp: 100, element: 'water' },
    { id: 'ally-wounded', hp: 30, maxHp: 100, element: 'plant' },
  ],
  enemies: [
    { id: 'enemy-dead', hp: 0, maxHp: 100, element: 'fire', attack: 100 },
    { id: 'enemy-weak', hp: 100, maxHp: 100, element: 'shadow', attack: 12 },
    { id: 'enemy-strong', hp: 100, maxHp: 100, element: 'fire', attack: 20 },
  ],
}

describe('planEnemyTurn', () => {
  it('deterministically chooses a living enemy and a living allied target', () => {
    const firstPlan = planEnemyTurn(state)
    const secondPlan = planEnemyTurn(state)

    expect(firstPlan).not.toBeNull()
    expect(firstPlan).toEqual(secondPlan)
    expect(firstPlan?.actorId).toBe('enemy-strong')
    expect(firstPlan?.targetId).toBe('ally-wounded')
  })

  it('does not prioritize self-shield above 40% HP and adds shield at or below 40%', () => {
    const livingAlly = [{ id: 'ally', hp: 100, maxHp: 100, element: 'water' as const }]
    const healthyEnemy = [{
      id: 'enemy',
      hp: 41,
      maxHp: 100,
      element: 'fire' as const,
      attack: 20,
    }]
    const lowHealthEnemy = [{ ...healthyEnemy[0], hp: 40 }]

    const healthyPlan = planEnemyTurn({ allied: livingAlly, enemies: healthyEnemy })
    const lowHealthPlan = planEnemyTurn({ allied: livingAlly, enemies: lowHealthEnemy })

    expect(healthyPlan?.actions.some((action) => action.effect === 'shield')).toBe(false)
    expect(lowHealthPlan?.actions).toContainEqual({ effect: 'shield', value: 15 })
  })
})
