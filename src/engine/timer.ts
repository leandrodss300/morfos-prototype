import type { TurnTimerState } from './types.ts'

export type AfkResolution = TurnTimerState['afkResolution']

export interface AfkTurnResult {
  resolution: AfkResolution
  energyDelta: number
  cardsDrawn: number
  forfeited: boolean
}

export function resolveAfk(afkCount: number): AfkResolution {
  if (afkCount <= 0) return { afkBand: null, outcome: 'none' }
  if (afkCount <= 3) return { afkBand: '1-3', outcome: 'end_turn_with_rewards' }
  if (afkCount <= 9) return { afkBand: '4-9', outcome: 'end_turn' }
  return { afkBand: '10', outcome: 'forfeit' }
}

export function resolveAfkTurn(afkCount: number, handSize: number): AfkTurnResult {
  const resolution = resolveAfk(afkCount)

  if (resolution.afkBand === '1-3' && resolution.outcome === 'end_turn_with_rewards') {
    return {
      resolution,
      energyDelta: 1,
      cardsDrawn: handSize < 10 ? 1 : 0,
      forfeited: false,
    }
  }
  if (resolution.afkBand === '10') {
    return { resolution, energyDelta: 0, cardsDrawn: 0, forfeited: true }
  }
  return { resolution, energyDelta: 0, cardsDrawn: 0, forfeited: false }
}

export function createTurnTimer(
  secondsRemaining = 20,
  afkCount = 0,
): TurnTimerState {
  return {
    secondsRemaining,
    afkCount,
    afkResolution: resolveAfk(afkCount),
  }
}

export function tickTurnTimer(
  state: TurnTimerState,
  secondsElapsed = 1,
): TurnTimerState {
  return {
    ...state,
    secondsRemaining: Math.max(0, state.secondsRemaining - secondsElapsed),
  }
}

export function handleAfk(state: TurnTimerState, handSize = 0): AfkTurnResult {
  const afkCount = state.afkCount + 1
  return resolveAfkTurn(afkCount, handSize)
}
