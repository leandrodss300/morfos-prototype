import { starterCards } from '../data/starterCards.ts'

export interface ComboViewState {
  cardIds: readonly string[]
  discardedCardIds?: readonly string[]
  cutByStun: boolean
  spentEnergy: number
}

export interface BattleHudCard {
  id: string
  name: string
  energyCost?: number
  description?: string
}

export interface BattleHudParams {
  combo: ComboViewState
  energy: number
  handSize: number
  hand?: readonly (string | BattleHudCard)[]
  onPlayCard?: (cardId: string) => void
  onExecuteCombo?: () => void
  onEndTurn?: () => void
  onReset?: () => void
}

let nextHudId = 0

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    }
    return entities[character]
  })
}

export function renderCombo(combo: ComboViewState): string {
  const discarded = new Set(combo.discardedCardIds ?? [])
  const cards = combo.cardIds.map((cardId, index) => {
    const cancelled = combo.cutByStun && discarded.has(cardId)
    return `
      <li class="combo-card${cancelled ? ' combo-card-cancelled' : ''}">
        <span>${index + 1}</span>${escapeHtml(cardId)}
      </li>
    `
  }).join('')

  return `
    <section class="combo-hud" aria-label="Sequencia do combo">
      <div class="hud-heading">
        <strong>Combo</strong>
        <span>Energia paga: ${combo.spentEnergy}</span>
      </div>
      ${combo.cutByStun ? '<div class="stun-cut">CORTE POR STUN</div>' : ''}
      <ol class="combo-list">${cards}</ol>
    </section>
  `
}

function bindBattleHudActions(hudId: string, params: BattleHudParams): void {
  if (typeof document === 'undefined') return

  queueMicrotask(() => {
    const hud = document.querySelector<HTMLElement>(`[data-hud-id="${hudId}"]`)
    if (!hud || hud.dataset.actionsBound === 'true') return
    hud.dataset.actionsBound = 'true'

    hud.addEventListener('click', (event) => {
      const target = event.target
      if (!(target instanceof Element)) return

      const button = target.closest<HTMLButtonElement>('[data-hud-action]')
      if (!button || !hud.contains(button)) return

      const action = button.dataset.hudAction
      if (action === 'play-card') {
        const cardId = button.dataset.cardId
        if (cardId) params.onPlayCard?.(cardId)
      } else if (action === 'execute-combo') {
        params.onExecuteCombo?.()
      } else if (action === 'end-turn') {
        params.onEndTurn?.()
      } else if (action === 'reset') {
        params.onReset?.()
      }
    })
  })
}

export function renderBattleHud(params: BattleHudParams): string {
  const hudId = `battle-hud-${nextHudId++}`
  const hand = (params.hand ?? []).map((card) => {
    const normalized = typeof card === 'string' ? { id: card, name: card } : card
    const catalogCard = starterCards.find((entry) => entry.id === normalized.id)
    return {
      ...normalized,
      energyCost: normalized.energyCost ?? catalogCard?.energyCost,
      description: normalized.description ?? catalogCard?.description,
    }
  })
  const handMarkup = hand.map((card) => `
    <button
      class="hand-card"
      type="button"
      data-hud-action="play-card"
      data-card-id="${escapeHtml(card.id)}"
      title="${escapeHtml(`${card.name} — Custo: ${card.energyCost ?? 'não informado'} de energia — ${card.description ?? 'Sem descrição.'}`)}"
      ${params.onPlayCard ? '' : 'disabled'}
    >
      <strong class="hand-card-name">${escapeHtml(card.name)}</strong>
      <span class="hand-card-cost">Custo: ${card.energyCost ?? '—'} energia</span>
      <span class="hand-card-description" style="display:block;max-width:16ch;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">
        ${escapeHtml(card.description ?? 'Sem descrição.')}
      </span>
    </button>
  `).join('')

  bindBattleHudActions(hudId, params)

  return `
    <aside class="battle-hud" data-hud-id="${hudId}">
      ${renderCombo(params.combo)}
      <div class="resource-bar">
        <span>Energia <strong>${params.energy}/15</strong></span>
        <span>Mao <strong>${params.hand?.length ?? params.handSize}/10</strong></span>
      </div>
      <div class="hand-cards" aria-label="Cartas na mao">
        ${handMarkup}
      </div>
      <div class="battle-actions">
        <button type="button" data-hud-action="execute-combo" ${params.onExecuteCombo ? '' : 'disabled'}>Executar combo</button>
        <button type="button" data-hud-action="end-turn" ${params.onEndTurn ? '' : 'disabled'}>Encerrar turno</button>
        <button type="button" data-hud-action="reset" ${params.onReset ? '' : 'disabled'}>Resetar</button>
      </div>
    </aside>
  `
}
