export type Element = 'water' | 'plant' | 'shadow' | 'fire'

export type BodyPart = 'back' | 'tail' | 'mouth' | 'horn' | 'eyes'

export type CardEffect =
  | 'damage'
  | 'heal'
  | 'shield'
  | 'cleanse'
  | 'poison'
  | 'stun'
  | 'buff'

export interface BodyStats {
  hp: number
  attack: number
  defense: number
  speed: number
}

export interface PartBonusStats {
  attack: number
  speed: number
}

export interface ShieldLayer {
  amount: number
  cyclesRemaining: number
  grantsStunOnTotalBreak: boolean
}

export interface PoisonStack {
  damagePerTurn: number
  turnsRemaining: number
}

export const POISON_TURNS_PER_STACK = 3

export interface DebuffEntry {
  id: string
  name: string
  turnsRemaining: number
  sourceCardId?: string
}

export interface PoisonQueueState {
  fifo: PoisonStack[]
}

export type DebuffQueueState = readonly DebuffEntry[]

export type CleanseMode = 'AREA_1' | 'SINGLE_FIFO_2' | 'SELF_ALL'

export interface CardExecutionSpec {
  cardId: string
  effect: CardEffect
  value: number
  energyCost: number
  sourcePart: Exclude<BodyPart, 'eyes'>
  target: 'self' | 'ally' | 'enemy' | 'area'
  cleanseMode?: CleanseMode
}

export interface ComboQueueState {
  cardIds: string[]
  active: boolean
  cutByStun: boolean
  spentEnergy: number
}

export interface TurnTimerState {
  secondsRemaining: number
  afkCount: number
  afkResolution:
    | { afkBand: null; outcome: 'none' }
    | { afkBand: '1-3'; outcome: 'end_turn_with_rewards' }
    | { afkBand: '4-9'; outcome: 'end_turn' }
    | { afkBand: '10'; outcome: 'forfeit' }
}
