export type AfkBand = '1-3' | '4-9' | '10' | null

export interface TurnTimerViewState {
  secondsRemaining: number
  afkBand: AfkBand
  afkCount: number
}

export function getAfkWarning(band: AfkBand): string {
  if (band === '1-3') return 'AFK 1-3: encerra o turno +1 carta +1 energia'
  if (band === '4-9') return 'AFK 4-9: encerra o turno sem compra ou energia'
  if (band === '10') return 'AFK 10: derrota por abandono'
  return ''
}

export function renderTurnTimer(state: TurnTimerViewState): string {
  const warning = getAfkWarning(state.afkBand)
  const urgent = state.secondsRemaining <= 5
  return `
    <section class="turn-timer${urgent ? ' turn-timer-urgent' : ''}" aria-label="Timer do turno">
      <div class="timer-value">${state.secondsRemaining}s</div>
      <div class="timer-label">Turno atual</div>
      ${warning ? `<div class="afk-warning">${warning}</div>` : ''}
      <div class="afk-count">AFK: ${state.afkCount}</div>
    </section>
  `
}
