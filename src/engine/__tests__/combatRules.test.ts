import { describe, expect, it } from 'vitest'
import { applyShieldDamage } from '../shield.ts'
import { runCombo, runShadowAction } from '../comboRunner.ts'
import { cleanseDebuffs } from '../statusQueue.ts'
import { resolveAfkTurn, resolveAfk } from '../timer.ts'
import { resolveEndOfTurn } from '../turnResolver.ts'
import type {
  ComboQueueState,
  DebuffEntry,
  PoisonQueueState,
  ShieldLayer,
} from '../types.ts'

describe('regras oficiais de combate', () => {
  it('consome escudo 70+30 em camadas e só ativa Stun na quebra total', () => {
    const layers: ShieldLayer[] = [
      { amount: 70, cyclesRemaining: 2, grantsStunOnTotalBreak: false },
      { amount: 30, cyclesRemaining: 1, grantsStunOnTotalBreak: true },
    ]

    const damage20 = applyShieldDamage(layers, 20)
    expect(damage20.totalShield).toBe(80)
    expect(damage20.remainingDamage).toBe(0)
    expect(damage20.totalBreakTriggeredStun).toBe(false)

    const damage100 = applyShieldDamage(layers, 100)
    expect(damage100.totalShield).toBe(0)
    expect(damage100.remainingDamage).toBe(0)
    expect(damage100.totalBreakTriggeredStun).toBe(true)

    const damage120 = applyShieldDamage(layers, 120)
    expect(damage120.totalShield).toBe(0)
    expect(damage120.remainingDamage).toBe(20)
    expect(damage120.totalBreakTriggeredStun).toBe(true)
  })

  it('corta o combo por Stun, descarta cartas restantes e mantém energia paga', () => {
    const state: ComboQueueState = {
      cardIds: ['executada', 'cortada-1', 'cortada-2'],
      active: true,
      cutByStun: false,
      spentEnergy: 8,
    }
    const executed: string[] = []

    const result = runCombo(
      state,
      (cardId) => executed.push(cardId),
      { totalBreakTriggeredStun: true } as never,
    )

    expect(executed).toEqual([])
    expect(result.executedCardIds).toEqual([])
    expect(result.discardedCardIds).toEqual(['executada', 'cortada-1', 'cortada-2'])
    expect(result.cutByStun).toBe(true)
    expect(result.remainingEnergy).toBe(8)
  })

  it('exige debuff para ações de Sombra e descarta no Morfo atacado', () => {
    const noDebuff = runShadowAction({
      element: 'shadow',
      action: 'discard',
      targetDebuffs: [],
      targetMorfoId: 'atacado',
      actingMorfoId: 'atacante',
      targetHand: ['carta-a', 'carta-b'],
    })
    expect(noDebuff.allowed).toBe(false)
    expect(noDebuff.targetHand).toEqual(['carta-a', 'carta-b'])

    const sameMorfo = runShadowAction({
      element: 'shadow',
      action: 'discard',
      targetDebuffs: [{ name: 'Veneno' }],
      targetMorfoId: 'atacante',
      actingMorfoId: 'atacante',
      targetHand: ['carta-a'],
    })
    expect(sameMorfo.allowed).toBe(false)

    const discarded = runShadowAction({
      element: 'shadow',
      action: 'discard',
      targetDebuffs: [{ name: 'Veneno' }],
      targetMorfoId: 'atacado',
      actingMorfoId: 'atacante',
      targetHand: ['carta-a', 'carta-b'],
    })
    expect(discarded.allowed).toBe(true)
    expect(discarded.targetMorfoId).toBe('atacado')
    expect(discarded.removedCardId).toBe('carta-b')
    expect(discarded.targetHand).toEqual(['carta-a'])
  })

  it('rouba energia até o disponível e respeita o teto 15 do atacante', () => {
    const normal = runShadowAction({
      element: 'shadow',
      action: 'steal',
      targetDebuffs: [{ name: 'Veneno' }],
      targetMorfoId: 'atacado',
      actingMorfoId: 'atacante',
      targetEnergy: 8,
      actingEnergy: 12,
      stealAmount: 5,
    })
    expect(normal.allowed).toBe(true)
    expect(normal.energyStolen).toBe(3)
    expect(normal.targetEnergy).toBe(5)
    expect(normal.actingEnergy).toBe(15)

    const unavailable = runShadowAction({
      element: 'shadow',
      action: 'steal',
      targetDebuffs: [{ name: 'Veneno' }],
      targetMorfoId: 'atacado',
      actingMorfoId: 'atacante',
      targetEnergy: 0,
      actingEnergy: 14,
      stealAmount: 5,
    })
    expect(unavailable.allowed).toBe(false)
    expect(unavailable.energyStolen).toBe(0)
  })

  it('aplica Cleanse FIFO antes do tique de Veneno', () => {
    const debuffs: DebuffEntry[] = [
      { id: '1', name: 'A', turnsRemaining: 3 },
      { id: '2', name: 'B', turnsRemaining: 3 },
      { id: '3', name: 'C', turnsRemaining: 3 },
    ]

    expect(cleanseDebuffs(debuffs, 'AREA_1').map((entry) => entry.name)).toEqual(['B', 'C'])
    expect(cleanseDebuffs(debuffs, 'SINGLE_FIFO_2').map((entry) => entry.name)).toEqual(['C'])
    expect(cleanseDebuffs(debuffs, 'SELF_ALL')).toEqual([])

    const poison: PoisonQueueState = {
      fifo: [{ damagePerTurn: 10, turnsRemaining: 3 }],
    }
    const resolved = resolveEndOfTurn({
      hp: 100,
      maxHp: 100,
      energy: 10,
      poison,
      debuffs,
      shields: [],
      healOrCleanse: { cleanseMode: 'SINGLE_FIFO_2' },
    })

    expect(resolved.hp).toBe(90)
    expect(resolved.debuffs.map((entry) => entry.name)).toEqual(['C'])
    expect(resolved.poisonDamage).toBe(10)
  })

  it('desconta as classes AFK corretamente nas faixas 1-3, 4-9 e 10', () => {
    expect(resolveAfkTurn(1, 9)).toMatchObject({
      energyDelta: 1,
      cardsDrawn: 1,
      forfeited: false,
    })
    expect(resolveAfkTurn(3, 9)).toMatchObject({
      energyDelta: 1,
      cardsDrawn: 1,
      forfeited: false,
    })
    expect(resolveAfkTurn(3, 10)).toMatchObject({
      energyDelta: 1,
      cardsDrawn: 0,
      forfeited: false,
    })

    expect(resolveAfkTurn(4, 3)).toMatchObject({
      energyDelta: 0,
      cardsDrawn: 0,
      forfeited: false,
    })
    expect(resolveAfkTurn(9, 3)).toMatchObject({
      energyDelta: 0,
      cardsDrawn: 0,
      forfeited: false,
    })

    expect(resolveAfk(10).outcome).toBe('forfeit')
    expect(resolveAfkTurn(10, 3)).toMatchObject({
      energyDelta: 0,
      cardsDrawn: 0,
      forfeited: true,
    })
  })
})
