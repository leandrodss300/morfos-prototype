import { cleanseDebuffs, tickDebuffs, tickPoison } from './statusQueue.ts'
import { expireShieldCycles, getTotalShield } from './shield.ts'
import type {
  CleanseMode,
  DebuffEntry,
  PoisonQueueState,
  ShieldLayer,
} from './types.ts'

export interface HealOrCleanseInstruction {
  healAmount?: number
  cleanseMode?: CleanseMode
  selfDesperation?: true | { energyCost: number }
}

export interface TurnEndState {
  hp: number
  maxHp?: number
  energy: number
  poison: PoisonQueueState
  debuffs: readonly DebuffEntry[]
  shields: readonly ShieldLayer[]
  healOrCleanse?: HealOrCleanseInstruction
}

export interface TurnEndResult {
  hp: number
  energy: number
  poison: PoisonQueueState
  debuffs: DebuffEntry[]
  shields: ShieldLayer[]
  poisonDamage: number
  shieldAfterExpiration: number
  phases: {
    healingAndCleanse: boolean
    poisonTick: boolean
    expiration: boolean
  }
}

export const SELF_DESPAIR_ENERGY_COST = 15

export function resolveHealOrCleanse(
  state: TurnEndState,
): Pick<TurnEndResult, 'hp' | 'energy' | 'debuffs'> {
  const instruction = state.healOrCleanse
  if (!instruction) {
    return { hp: state.hp, energy: state.energy, debuffs: [...state.debuffs] }
  }

  if (instruction.selfDesperation) {
    const energyCost =
      instruction.selfDesperation === true
        ? SELF_DESPAIR_ENERGY_COST
        : instruction.selfDesperation.energyCost
    if (state.energy < energyCost) {
      return { hp: state.hp, energy: state.energy, debuffs: [...state.debuffs] }
    }
    return {
      hp: state.hp,
      energy: state.energy - energyCost,
      debuffs: [],
    }
  }

  let hp = state.hp
  if (instruction.healAmount && instruction.healAmount > 0) {
    const maxHp = state.maxHp ?? state.hp
    hp = Math.min(maxHp, hp + instruction.healAmount)
  }

  const debuffs = instruction.cleanseMode
    ? cleanseDebuffs(state.debuffs, instruction.cleanseMode)
    : [...state.debuffs]

  return { hp, energy: state.energy, debuffs }
}

export function resolveEndOfTurn(state: TurnEndState): TurnEndResult {
  const cleansePhase = resolveHealOrCleanse(state)

  const poisonPhase = tickPoison(state.poison)
  const hpAfterPoison = cleansePhase.hp - poisonPhase.damage

  const debuffsAfterExpiration = tickDebuffs(cleansePhase.debuffs)
  const shieldsAfterExpiration = expireShieldCycles(state.shields)

  return {
    hp: hpAfterPoison,
    energy: cleansePhase.energy,
    poison: poisonPhase.queue,
    debuffs: debuffsAfterExpiration,
    shields: shieldsAfterExpiration,
    poisonDamage: poisonPhase.damage,
    shieldAfterExpiration: getTotalShield(shieldsAfterExpiration),
    phases: {
      healingAndCleanse: Boolean(state.healOrCleanse),
      poisonTick: true,
      expiration: true,
    },
  }
}

export const resolveTurnEnd = resolveEndOfTurn
