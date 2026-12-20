import type { BodyPart, Element, ShieldLayer } from '../engine/types.ts'
import { renderModularMorfo } from './spriteAtlas.ts'

const DEFAULT_MORFO_SOURCE_PARTS = [
  'tail',
  'back',
  'eyes',
  'mouth',
  'horn',
] as const satisfies readonly BodyPart[]

export interface MorfoViewState {
  id: string
  name: string
  element: Element
  hp: number
  maxHp: number
  buffs: string[]
  debuffs: Array<{ name: string; stacks?: number }>
  shieldLayers: ShieldLayer[]
  stunTrapActive: boolean
  poisonStacks: number
  sourceParts?: readonly BodyPart[]
}

export interface BoardViewState {
  allied: MorfoViewState[]
  enemies: MorfoViewState[]
}

export interface BoardSelectionOptions {
  onSelectAlly?: (morfoId: string) => void
  onSelectEnemy?: (morfoId: string) => void
  selectedAllyId?: string
  selectedTargetId?: string
}

let nextBoardId = 0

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

export function createIcon(label: string, title: string, count?: number): string {
  const countText = count && count > 0 ? `<span class="status-count">${count}</span>` : ''
  return `<span class="status-icon" role="img" aria-label="${title}" title="${title}">${label}${countText}</span>`
}

export function renderMorfoStatus(
  morfo: MorfoViewState,
  selection: { side?: 'ally' | 'enemy'; selected?: boolean } = {},
): string {
  const totalShield = morfo.shieldLayers.reduce((total, layer) => total + layer.amount, 0)
  const buffs = morfo.buffs.map((buff) => createIcon('+', `Buff: ${buff}`)).join('')
  const debuffs = morfo.debuffs
    .map((debuff, index) => {
      const fifoPosition = `FIFO ${index + 1}/${morfo.debuffs.length}`
      const countText = debuff.stacks && debuff.stacks > 0
        ? `<span class="status-count">${debuff.stacks}</span>`
        : ''
      return `<span class="status-icon status-icon-debuff" style="min-width:52px" role="img" aria-label="Debuff: ${debuff.name} (${fifoPosition})" title="Debuff: ${debuff.name} (${fifoPosition})">${fifoPosition}${countText}</span>`
    })
    .join('')
  const stunTrap = morfo.stunTrapActive
    ? createIcon('T', 'Armadilha de Stun ativa')
    : ''
  const shield = totalShield > 0
    ? createIcon('S', `Escudo total: ${totalShield}`, totalShield)
    : ''
  const poison = morfo.poisonStacks > 0
    ? createIcon('V', 'Veneno', morfo.poisonStacks)
    : ''
  const hpPercent = morfo.maxHp > 0 ? Math.max(0, Math.min(100, (morfo.hp / morfo.maxHp) * 100)) : 0

  return `
    <article
      class="morfo morfo-${morfo.element}${selection.selected ? ` morfo-selected morfo-selected-${selection.side}` : ''}"
      data-morfo-id="${escapeHtml(morfo.id)}"
      ${selection.side ? `data-select-side="${selection.side}"` : ''}
      ${selection.selected ? 'aria-pressed="true" style="outline:3px solid #facc15;outline-offset:2px;transform:translateY(-3px)"' : ''}
      role="${selection.side ? 'button' : 'article'}"
      ${selection.side ? 'tabindex="0"' : ''}
    >
      <div class="status-icons" aria-label="Estados do Morfo">
        ${buffs}${debuffs}${stunTrap}${shield}${poison}
      </div>
      <div style="display:flex;justify-content:center;overflow:hidden;width:100%;height:144px">
        ${renderModularMorfo({
          element: morfo.element,
          name: morfo.name,
          sourceParts: morfo.sourceParts ?? DEFAULT_MORFO_SOURCE_PARTS,
          className: 'morfo-atlas-slot',
          flipHorizontal: selection.side === 'enemy',
        })}
      </div>
      <strong>${escapeHtml(morfo.name)}</strong>
      <div class="hp-bar" aria-label="Vida ${morfo.hp}/${morfo.maxHp}">
        <span style="width:${hpPercent}%"></span>
      </div>
    </article>
  `
}

export function renderBoard(
  state: BoardViewState,
  options: BoardSelectionOptions = {},
): string {
  const boardId = `battle-board-${nextBoardId++}`
  const allied = state.allied
    .map((morfo) => renderMorfoStatus(morfo, {
      side: 'ally',
      selected: morfo.id === options.selectedAllyId,
    }))
    .join('')
  const enemies = state.enemies
    .map((morfo) => renderMorfoStatus(morfo, {
      side: 'enemy',
      selected: morfo.id === options.selectedTargetId,
    }))
    .join('')

  if (options.onSelectAlly || options.onSelectEnemy) {
    queueMicrotask(() => {
      if (typeof document === 'undefined') return
      const board = document.querySelector<HTMLElement>(`[data-board-id="${boardId}"]`)
      if (!board || board.dataset.selectionBound === 'true') return
      board.dataset.selectionBound = 'true'

      board.addEventListener('click', (event) => {
        const target = event.target
        if (!(target instanceof Element)) return

        const morfo = target.closest<HTMLElement>('[data-select-side][data-morfo-id]')
        if (!morfo || !board.contains(morfo)) return

        const morfoId = morfo.dataset.morfoId
        if (!morfoId) return
        if (morfo.dataset.selectSide === 'ally') options.onSelectAlly?.(morfoId)
        if (morfo.dataset.selectSide === 'enemy') options.onSelectEnemy?.(morfoId)
      })
    })
  }

  return `
    <section class="battle-board" data-board-id="${boardId}" aria-label="Campo de batalha 3 contra 3">
      <div class="team team-allied">
        <span class="team-label">Equipe aliada</span>
        ${allied}
      </div>
      <div class="battle-divider" aria-hidden="true">VS</div>
      <div class="team team-enemy">
        <span class="team-label">Equipe inimiga</span>
        ${enemies}
      </div>
    </section>
  `
}
