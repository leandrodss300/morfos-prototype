import './style.css'
import { addShieldLayer, applyShieldDamage } from './engine/shield.ts'
import { runCombo } from './engine/comboRunner.ts'
import { planEnemyTurn } from './engine/enemyAi.ts'
import { resolveEndOfTurn } from './engine/turnResolver.ts'
import { createTurnTimer, handleAfk, tickTurnTimer } from './engine/timer.ts'
import { addPoisonStack } from './engine/statusQueue.ts'
import type { ComboQueueState, DebuffEntry, PoisonQueueState } from './engine/types.ts'
import { starterCards, type StarterCard } from './data/starterCards.ts'
import { renderBoard, type MorfoViewState } from './ui/boardView.ts'
import { renderBattleHud, type ComboViewState } from './ui/battleHud.ts'
import { renderTurnTimer, type AfkBand } from './ui/turnTimerView.ts'

const app = document.querySelector<HTMLDivElement>('#app')!

const style = document.createElement('style')
style.textContent = `
*{box-sizing:border-box}
body{margin:0;min-width:320px;min-height:100vh;background:#111827;color:#f8fafc;font-family:"Courier New",monospace}
#app{min-height:100vh}
.morfos-app{min-height:100vh;display:grid;grid-template-rows:auto 1fr auto;gap:16px;padding:18px}
.battle-board{display:grid;grid-template-columns:1fr 56px 1fr;align-items:center;min-height:320px;border:2px solid #64748b;background:linear-gradient(135deg,#172554 0 49%,#3f1d2e 51% 100%)}
.team{display:grid;grid-template-columns:repeat(3,minmax(100px,1fr));gap:10px;padding:12px;position:relative}
.team-label{position:absolute;top:-10px;left:12px;padding:2px 8px;background:#1f2937;border:1px solid #64748b;font-size:12px;text-transform:uppercase}
.battle-divider{width:44px;height:44px;display:grid;place-items:center;border:2px solid #f8fafc;border-radius:50%;background:#1f2937;font-weight:bold}
.morfo{min-height:190px;display:grid;justify-items:center;align-content:end;gap:7px;position:relative;padding:46px 8px 10px;border:1px solid #64748b;background:#0f172acc}
.morfo-sprite{width:74px;height:74px;display:flex;justify-content:space-around;align-items:center;border:5px solid #94a3b8;border-radius:42% 42% 35% 35%;background:#38bdf8;box-shadow:8px 8px 0 #0004}
.morfo-plant .morfo-sprite{background:#4ade80;border-color:#166534}.morfo-shadow .morfo-sprite{background:#a78bfa;border-color:#4c1d95}.morfo-fire .morfo-sprite{background:#fb923c;border-color:#9a3412}.morfo-water .morfo-sprite{background:#38bdf8;border-color:#075985}
.morfo-eye{width:10px;height:10px;background:#020617;border:2px solid #f8fafc}
.status-icons{position:absolute;top:6px;left:6px;right:6px;height:32px;display:flex;gap:4px;justify-content:center;flex-wrap:wrap}
.status-icon{min-width:28px;height:28px;display:inline-grid;place-items:center;position:relative;border:1px solid #cbd5e1;background:#334155;font-size:12px;font-weight:bold}
.status-count{position:absolute;right:-5px;bottom:-5px;min-width:16px;height:16px;display:grid;place-items:center;border-radius:50%;background:#f8fafc;color:#0f172a;font-size:9px}
.hp-bar{width:90%;height:8px;border:1px solid #94a3b8;background:#450a0a}.hp-bar span{display:block;height:100%;background:#4ade80}
.battle-hud{display:grid;grid-template-columns:1fr auto;gap:12px;align-items:end}
.combo-hud,.resource-bar,.turn-timer{border:2px solid #64748b;background:#1f2937;padding:10px}
.hud-heading{display:flex;justify-content:space-between;margin-bottom:8px}.combo-list{min-height:42px;display:flex;gap:8px;margin:0;padding:0;list-style:none;overflow-x:auto}
.combo-card{min-width:92px;height:42px;display:flex;align-items:center;gap:6px;border:1px solid #94a3b8;background:#273449;padding:4px 8px;font-size:12px}
.combo-card span{width:18px;height:18px;display:grid;place-items:center;border:1px solid #cbd5e1}.combo-card-cancelled{border-color:#fb7185;background:#7f1d1d;text-decoration:line-through;opacity:.72}
.stun-cut{margin-bottom:8px;color:#fecaca;font-weight:bold}.resource-bar{display:grid;gap:6px;min-width:150px}
.turn-timer{min-width:190px;text-align:center}.timer-value{font-size:34px;font-weight:bold;color:#38bdf8}.turn-timer-urgent{border-color:#fb7185;animation:timer-pulse .7s steps(2) infinite}
.afk-warning{margin-top:6px;color:#fde68a;font-size:12px}.afk-count{color:#94a3b8;font-size:11px}
@keyframes timer-pulse{50%{box-shadow:inset 0 0 18px #fb718573}}
@media(max-width:760px){.battle-board{grid-template-columns:1fr;gap:8px}.battle-divider{justify-self:center}.team{grid-template-columns:repeat(3,minmax(82px,1fr))}.battle-hud{grid-template-columns:1fr}.resource-bar{grid-template-columns:1fr 1fr}}
.hand-cards,.battle-actions{display:flex;flex-wrap:wrap;gap:8px}
.hand-card,.battle-actions button{border:1px solid #94a3b8;background:#334155;color:#f8fafc;padding:8px 10px;font:inherit;cursor:pointer}
.hand-card:disabled,.battle-actions button:disabled{opacity:.45;cursor:not-allowed}
.battle-message{padding:8px 12px;border:1px solid #64748b;background:#1f2937}
.battle-forfeit{color:#fecaca;font-weight:bold}
`
document.head.append(style)

interface BattleMorfo extends MorfoViewState {
  poison: PoisonQueueState
  debuffQueue: DebuffEntry[]
}

interface BattleState {
  board: { allied: BattleMorfo[]; enemies: BattleMorfo[] }
  selectedAllyId: string
  selectedTargetId: string
  hand: StarterCard[]
  drawIndex: number
  energy: number
  combo: ComboQueueState
  comboLog: ComboViewState
  timer: ReturnType<typeof createTurnTimer>
  forfeited: boolean
  message: string
}

const cardById = new Map(starterCards.map((card) => [card.id, card]))
const initialHandIds = ['agua-jato', 'planta-espinho', 'agua-barragem', 'agua-cura-marinha']
let nextDebuffId = 0

function createMorfo(
  id: string,
  name: string,
  element: MorfoViewState['element'],
  hp: number,
  maxHp: number,
): BattleMorfo {
  return {
    id,
    name,
    element,
    hp,
    maxHp,
    buffs: [],
    debuffs: [],
    shieldLayers: [],
    stunTrapActive: false,
    poisonStacks: 0,
    poison: { fifo: [] },
    debuffQueue: [],
  }
}

function createInitialState(): BattleState {
  const allied = [
    createMorfo('agua', 'Aqua', 'water', 100, 100),
    createMorfo('planta', 'Flora', 'plant', 110, 110),
    createMorfo('sombra', 'Umbra', 'shadow', 90, 90),
  ]
  const enemies = [
    createMorfo('fogo', 'Igneo', 'fire', 95, 95),
    createMorfo('sombra-enemy', 'Noctis', 'shadow', 90, 90),
    createMorfo('agua-enemy', 'Maris', 'water', 100, 100),
  ]

  return {
    board: { allied, enemies },
    selectedAllyId: allied[0].id,
    selectedTargetId: enemies[0].id,
    hand: initialHandIds.flatMap((id) => {
      const card = cardById.get(id)
      return card ? [card] : []
    }),
    drawIndex: 0,
    energy: 3,
    combo: { cardIds: [], active: true, cutByStun: false, spentEnergy: 0 },
    comboLog: { cardIds: [], discardedCardIds: [], cutByStun: false, spentEnergy: 0 },
    timer: createTurnTimer(),
    forfeited: false,
    message: 'Selecione um Morfo aliado, escolha um alvo e jogue cartas.',
  }
}

let state = createInitialState()

function getAfkBand(count: number): AfkBand {
  if (count >= 1 && count <= 3) return '1-3'
  if (count >= 4 && count <= 9) return '4-9'
  if (count >= 10) return '10'
  return null
}

function findAlly(id: string): BattleMorfo | undefined {
  return state.board.allied.find((morfo) => morfo.id === id)
}

function findEnemy(id: string): BattleMorfo | undefined {
  return state.board.enemies.find((morfo) => morfo.id === id)
}

function syncMorfoStatus(morfo: BattleMorfo): void {
  morfo.debuffs = morfo.debuffQueue.map((entry) => ({ name: entry.name }))
  morfo.poisonStacks = morfo.poison.fifo.length
  morfo.stunTrapActive = morfo.shieldLayers.some(
    (layer) => layer.grantsStunOnTotalBreak && layer.cyclesRemaining > 0,
  )
}

function addDebuff(morfo: BattleMorfo, name: string, sourceCardId: string): void {
  morfo.debuffQueue.push({
    id: `debuff-${nextDebuffId++}`,
    name,
    turnsRemaining: 3,
    sourceCardId,
  })
  syncMorfoStatus(morfo)
}

function drawCards(count: number): void {
  for (let drawn = 0; drawn < count && state.hand.length < 10; drawn += 1) {
    const card = starterCards[state.drawIndex % starterCards.length]
    state.drawIndex += 1
    state.hand.push(card)
  }
}

function addShield(morfo: BattleMorfo, card: StarterCard): void {
  const reactivePlantTrap = card.element === 'plant'
  morfo.shieldLayers = addShieldLayer(
    morfo.shieldLayers,
    card.value,
    reactivePlantTrap ? 1 : 2,
    reactivePlantTrap,
  )
  syncMorfoStatus(morfo)
}

function applyCard(card: StarterCard, stunState: { pending: boolean }): void {
  const ally = findAlly(state.selectedAllyId)
  const enemy = findEnemy(state.selectedTargetId)
  if (!ally || !enemy) return

  let targets: BattleMorfo[]
  if (card.target === 'area') {
    targets = state.board.allied
  } else if (card.target === 'enemy') {
    targets = [enemy]
  } else if (card.target === 'self' || card.target === 'ally') {
    targets = [ally]
  } else {
    return
  }

  for (const target of targets) {
    if (card.effect === 'damage') {
      const result = applyShieldDamage(target.shieldLayers, card.value)
      target.shieldLayers = result.remainingLayers
      target.hp = Math.max(0, target.hp - result.remainingDamage)
      stunState.pending ||= result.totalBreakTriggeredStun
      syncMorfoStatus(target)
    } else if (card.effect === 'heal') {
      target.hp = Math.min(target.maxHp, target.hp + card.value)
    } else if (card.effect === 'shield') {
      addShield(target, card)
    } else if (card.effect === 'poison') {
      target.poison = addPoisonStack(target.poison, card.value)
      addDebuff(target, 'Veneno', card.id)
    } else if (card.effect === 'cleanse') {
      const mode = card.cleanseMode ?? 'SINGLE_FIFO_2'
      target.debuffQueue = mode === 'SELF_ALL'
        ? []
        : target.debuffQueue.slice(mode === 'AREA_1' ? 1 : 2)
      syncMorfoStatus(target)
    } else if (card.effect === 'stun') {
      addDebuff(target, 'Stun', card.id)
    } else if (card.effect === 'buff') {
      target.buffs = [...target.buffs, card.name]
    }
  }
}

function onSelectAlly(morfoId: string): void {
  state.selectedAllyId = morfoId
  state.message = `Aliado selecionado: ${findAlly(morfoId)?.name ?? morfoId}.`
  render()
}

function onSelectTarget(morfoId: string): void {
  state.selectedTargetId = morfoId
  state.message = `Alvo selecionado: ${findEnemy(morfoId)?.name ?? morfoId}.`
  render()
}

function onPlayCard(cardId: string): void {
  const handIndex = state.hand.findIndex((card) => card.id === cardId)
  const card = state.hand[handIndex]
  if (!card || state.forfeited) return
  if (state.energy < card.energyCost) {
    state.message = `Energia insuficiente para ${card.name}.`
    render()
    return
  }

  state.energy -= card.energyCost
  state.hand.splice(handIndex, 1)
  state.combo.cardIds.push(card.id)
  state.combo.spentEnergy += card.energyCost
  state.comboLog = {
    cardIds: state.combo.cardIds.map((id) => cardById.get(id)?.name ?? id),
    discardedCardIds: [],
    cutByStun: false,
    spentEnergy: state.combo.spentEnergy,
  }
  state.message = `${card.name} adicionada ao combo.`
  render()
}

function onExecuteCombo(): void {
  if (state.combo.cardIds.length === 0 || state.forfeited) return

  const comboToRun = state.combo
  const stunState = { pending: false }
  const result = runCombo(
    comboToRun,
    (cardId) => {
      const card = cardById.get(cardId)
      if (card) applyCard(card, stunState)
    },
    () => {
      const triggered = stunState.pending
      stunState.pending = false
      return triggered
    },
  )

  state.comboLog = {
    cardIds: comboToRun.cardIds.map((id) => cardById.get(id)?.name ?? id),
    discardedCardIds: result.discardedCardIds.map((id) => cardById.get(id)?.name ?? id),
    cutByStun: result.cutByStun,
    spentEnergy: comboToRun.spentEnergy,
  }
  state.combo = { cardIds: [], active: true, cutByStun: false, spentEnergy: 0 }
  state.message = result.cutByStun
    ? 'Combo interrompido por Stun; cartas restantes descartadas.'
    : 'Combo executado.'
  render()
}

function resolveAlliedTurn(): void {
  for (const morfo of state.board.allied) {
    const result = resolveEndOfTurn({
      hp: morfo.hp,
      maxHp: morfo.maxHp,
      energy: state.energy,
      poison: morfo.poison,
      debuffs: morfo.debuffQueue,
      shields: morfo.shieldLayers,
    })
    morfo.hp = Math.max(0, result.hp)
    morfo.poison = result.poison
    morfo.debuffQueue = result.debuffs
    morfo.shieldLayers = result.shields
    syncMorfoStatus(morfo)
  }
}

function resolveEnemyTurn(): string {
  const plan = planEnemyTurn(state.board)
  if (!plan) return 'IA: sem combatentes vivos para agir.'

  const actor = findEnemy(plan.actorId)
  const target = findAlly(plan.targetId)
  if (!actor || !target) return 'IA: plano sem ator ou alvo válido.'

  const appliedActions: string[] = []
  for (const action of plan.actions) {
    if (action.effect === 'damage') {
      const result = applyShieldDamage(target.shieldLayers, action.value)
      target.shieldLayers = result.remainingLayers
      target.hp = Math.max(0, target.hp - result.remainingDamage)
      syncMorfoStatus(target)
      appliedActions.push(`dano ${action.value}`)
      if (result.totalBreakTriggeredStun) break
    } else if (action.effect === 'shield') {
      actor.shieldLayers = addShieldLayer(actor.shieldLayers, action.value)
      syncMorfoStatus(actor)
      appliedActions.push(`escudo ${action.value}`)
    } else if (action.effect === 'poison') {
      target.poison = addPoisonStack(target.poison, action.value)
      addDebuff(target, 'Veneno', `enemy-${actor.id}`)
      appliedActions.push(`veneno ${action.value}`)
    }
  }

  return `IA ${actor.name} -> ${target.name}: ${appliedActions.join(', ')} (${plan.reason}).`
}

function onEndTurn(extraEnergy = 0, cardsToDraw = 0): void {
  if (state.forfeited) return
  resolveAlliedTurn()
  const enemyTurnMessage = resolveEnemyTurn()
  state.energy = Math.min(15, state.energy + 2 + extraEnergy)
  drawCards(cardsToDraw)
  state.combo = { cardIds: [], active: true, cutByStun: false, spentEnergy: 0 }
  state.comboLog = { cardIds: [], discardedCardIds: [], cutByStun: false, spentEnergy: 0 }
  state.timer = createTurnTimer(20, state.timer.afkCount)
  state.message = `Turno encerrado. +2 energia. ${enemyTurnMessage}`
  render()
}

function onReset(): void {
  nextDebuffId = 0
  state = createInitialState()
  render()
}

function handleTimerExpired(): void {
  const result = handleAfk(state.timer, state.hand.length)
  const afkCount = state.timer.afkCount + 1
  state.timer = createTurnTimer(20, afkCount)

  if (result.forfeited) {
    state.forfeited = true
    state.message = 'AFK 10: derrota por abandono.'
    render()
    return
  }

  onEndTurn(result.energyDelta, result.cardsDrawn)
  state.message = result.resolution.afkBand === '1-3'
    ? 'AFK: turno encerrado; +1 energia e compra se havia espaco na mao.'
    : 'AFK: turno encerrado sem compra ou energia bonus.'
  render()
}

function render(): void {
  app.innerHTML = `
    <main class="morfos-app">
      ${renderTurnTimer({
        secondsRemaining: state.timer.secondsRemaining,
        afkBand: getAfkBand(state.timer.afkCount),
        afkCount: state.timer.afkCount,
      })}
      ${renderBoard(state.board, {
        onSelectAlly,
        onSelectEnemy: onSelectTarget,
        selectedAllyId: state.selectedAllyId,
        selectedTargetId: state.selectedTargetId,
      })}
      ${renderBattleHud({
        combo: state.comboLog,
        energy: state.energy,
        handSize: state.hand.length,
        hand: state.hand.map(({ id, name }) => ({ id, name })),
        onPlayCard,
        onExecuteCombo,
        onEndTurn: () => onEndTurn(),
        onReset,
      })}
      <div class="battle-message${state.forfeited ? ' battle-forfeit' : ''}" role="status">${state.message}</div>
    </main>
  `
}

render()
window.setInterval(() => {
  if (state.forfeited) return
  state.timer = tickTurnTimer(state.timer)
  if (state.timer.secondsRemaining === 0) {
    handleTimerExpired()
    return
  }
  render()
}, 1000)
