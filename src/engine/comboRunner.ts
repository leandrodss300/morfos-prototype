import type { ComboQueueState, Element } from './types.ts'
import type { ShieldDamageResult } from './shield.ts'

export interface ComboExecutionResult {
  state: ComboQueueState
  executedCardIds: string[]
  discardedCardIds: string[]
  cutByStun: boolean
  remainingEnergy: number
  shadowEffects: ShadowActionResult[]
  energyStolen: number
}

export interface ShadowActionContext {
  element: Element
  action: 'discard' | 'steal'
  targetDebuffs: readonly unknown[]
  targetMorfoId: string
  actingMorfoId: string
  targetHand?: readonly string[]
  targetEnergy?: number
  actingEnergy?: number
  stealAmount?: number
}

export interface ShadowActionResult {
  allowed: boolean
  targetMorfoId: string
  removedCardId?: string
  targetHand: string[]
  targetEnergy: number
  actingEnergy: number
  energyStolen: number
}

export function canUseShadowAction(context: ShadowActionContext): boolean {
  if (context.element !== 'shadow') return false
  if (context.action !== 'discard' && context.action !== 'steal') return false
  if (context.targetDebuffs.length === 0) return false
  if (context.action === 'discard' && context.targetMorfoId === context.actingMorfoId) {
    return false
  }
  return true
}

export function runShadowAction(context: ShadowActionContext): ShadowActionResult {
  const allowed = canUseShadowAction(context)
  const targetHand = [...(context.targetHand ?? [])]
  const targetEnergy = Math.max(0, context.targetEnergy ?? 0)
  const actingEnergy = Math.max(0, context.actingEnergy ?? 0)

  if (!allowed) {
    return {
      allowed,
      targetMorfoId: context.targetMorfoId,
      targetHand,
      targetEnergy,
      actingEnergy,
      energyStolen: 0,
    }
  }

  if (context.action === 'discard') {
    if (targetHand.length === 0) {
      return {
        allowed: false,
        targetMorfoId: context.targetMorfoId,
        targetHand,
        targetEnergy,
        actingEnergy,
        energyStolen: 0,
      }
    }
    const removedCardId = targetHand.pop()
    return {
      allowed: true,
      targetMorfoId: context.targetMorfoId,
      removedCardId,
      targetHand,
      targetEnergy,
      actingEnergy,
      energyStolen: 0,
    }
  }

  const requestedAmount = Math.max(0, context.stealAmount ?? 1)
  const availableTargetEnergy = targetEnergy
  const availableAttackerCapacity = Math.max(0, 15 - actingEnergy)
  const energyStolen = Math.min(requestedAmount, availableTargetEnergy, availableAttackerCapacity)

  return {
    allowed: energyStolen > 0,
    targetMorfoId: context.targetMorfoId,
    targetHand,
    targetEnergy: targetEnergy - energyStolen,
    actingEnergy: actingEnergy + energyStolen,
    energyStolen,
  }
}

export function runCombo(
  state: ComboQueueState,
  executeCard: (cardId: string, index: number) => void,
  shieldResult?: ShieldDamageResult | (() => boolean) | boolean,
  shadowEffects: readonly ShadowActionResult[] = [],
): ComboExecutionResult {
  const executedCardIds: string[] = []
  let cutByStun = false
  let firstRemainingIndex = state.cardIds.length

  if (!state.active) {
    const shadowDiscardedCardIds = shadowEffects
      .filter((effect) => effect.removedCardId !== undefined)
      .map((effect) => effect.removedCardId!)
    const inactiveDiscardedCardIds = [...shadowDiscardedCardIds]
    return {
      state: { ...state, cutByStun: false },
      executedCardIds,
      discardedCardIds: inactiveDiscardedCardIds,
      cutByStun: false,
      remainingEnergy: state.spentEnergy,
      shadowEffects: [...shadowEffects],
      energyStolen: shadowEffects.reduce((total, effect) => total + effect.energyStolen, 0),
    }
  }

  for (let index = 0; index < state.cardIds.length; index += 1) {
    const stunTriggered =
      typeof shieldResult === 'function'
        ? shieldResult()
        : typeof shieldResult === 'boolean'
          ? shieldResult
          : Boolean(shieldResult?.totalBreakTriggeredStun)

    if (stunTriggered) {
      cutByStun = true
      firstRemainingIndex = index
      break
    }
    executeCard(state.cardIds[index], index)
    executedCardIds.push(state.cardIds[index])
  }

  const discardedCardIds =
    cutByStun ? state.cardIds.slice(firstRemainingIndex) : []
  const shadowDiscardedCardIds = shadowEffects
    .filter((effect) => effect.removedCardId !== undefined)
    .map((effect) => effect.removedCardId!)
  const allDiscardedCardIds = [...discardedCardIds, ...shadowDiscardedCardIds]

  return {
    state: {
      ...state,
      cardIds: cutByStun ? executedCardIds : [...state.cardIds],
      active: cutByStun ? false : state.active,
      cutByStun,
    },
    executedCardIds,
    discardedCardIds: allDiscardedCardIds,
    cutByStun,
    remainingEnergy: state.spentEnergy,
    shadowEffects: [...shadowEffects],
    energyStolen: shadowEffects.reduce((total, effect) => total + effect.energyStolen, 0),
  }
}

export const executeCombo = runCombo
