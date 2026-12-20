import type { BodyPart, Element } from '../engine/types.ts'

export const MORFOS_SPRITE_SHEET = '/assets/sprites/morfos-modular-sheet.png'

type SpritePart = BodyPart
export type MorfoSpriteIdentity = Element | 'noctis' | 'maris'

export interface NormalizedPivot {
  x: number
  y: number
}

export interface ModularMorfoSpriteOptions {
  element: Element
  name?: string
  sourceParts?: readonly SpritePart[]
  className?: string
  flipHorizontal?: boolean
}

interface SpriteRect {
  x: number
  y: number
  width: number
  height: number
}

// Silhueta do body (medida no recorte já limpo), usada para ancorar horn/back/tail.
interface BodyProfile {
  crown: number // linha (0..1 da altura do bbox) onde a cúpula atinge ~35% da largura
  rowLeft: Float32Array // borda esquerda sólida (0..1 da largura do bbox) em cada linha
}

interface SpriteCell {
  canvas: HTMLCanvasElement
  rect: SpriteRect
  pivot: NormalizedPivot
  profile?: BodyProfile
}

interface CellMetrics {
  rect: SpriteRect
  pivot: NormalizedPivot
}

const COLUMN_X = [0, 448, 896, 1344, 1792, 2240] as const
const COLUMN_WIDTH = 448
const BODY_TARGET_AREA = 8400 // tamanho da referencia enviada pelo Leandro (20/12); 9000 ficou grande demais
const SLOT_SIZE = 144
const DRAW_SIZE = 144
const DRAW_OFFSET = (DRAW_SIZE - SLOT_SIZE) / 2
const SPRITE_IDENTITIES: readonly MorfoSpriteIdentity[] = [
  'water',
  'plant',
  'shadow',
  'fire',
  'noctis',
  'maris',
]

// Folha nova do Leandro (20/12/2026): corpos redondos tipo bolinha e pecas
// limpas por coluna; fundo branco convertido para transparente por codigo.
const ROW_BANDS = {
  body: { y: 0, height: 320 },
  eyes: { y: 320, height: 150 },
  mouth: { y: 470, height: 110 },
  horn: { y: 580, height: 270 },
  back: { y: 850, height: 350 },
  tail: { y: 1200, height: 312 },
} as const

// Cada Morfo usa as pecas da propria coluna na folha nova.
const LAYER_COLUMNS: Record<keyof typeof ROW_BANDS, Record<MorfoSpriteIdentity, number>> = {
  body: { water: 0, plant: 1, shadow: 2, fire: 3, noctis: 4, maris: 5 },
  mouth: { water: 0, plant: 1, shadow: 2, fire: 3, noctis: 4, maris: 5 },
  eyes: { water: 0, plant: 1, shadow: 2, fire: 3, noctis: 4, maris: 5 },
  horn: { water: 0, plant: 1, shadow: 2, fire: 3, noctis: 4, maris: 5 },
  back: { water: 0, plant: 0, shadow: 0, fire: 0, noctis: 0, maris: 0 },
  tail: { water: 0, plant: 1, shadow: 2, fire: 3, noctis: 4, maris: 5 },
}

// TESTE DE ALEATORIEDADE (pedido do Leandro em 20/12/2026): troca as pecas
// entre os corpos a cada carregamento da pagina, para conferir no jogo se o
// encaixe aprendido funciona em qualquer combinacao. O corpo de cada Morfo
// fica; olhos, boca, chifre, costa e cauda sao embaralhados entre eles.
// Para voltar ao perfeito: restaurar tmp/spriteAtlas-PERFEITO-2026-12-20.ts
const RANDOM_PART_TEST = true
if (RANDOM_PART_TEST) {
  const identities: MorfoSpriteIdentity[] = ['water', 'plant', 'shadow', 'fire', 'noctis', 'maris']
  const partRows: (keyof typeof ROW_BANDS)[] = ['eyes', 'mouth', 'horn', 'tail']
  for (const row of partRows) {
    const columns = identities.map((identity) => LAYER_COLUMNS[row][identity])
    for (let i = columns.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[columns[i], columns[j]] = [columns[j], columns[i]]
    }
    identities.forEach((identity, index) => {
      LAYER_COLUMNS[row][identity] = columns[index]
    })
  }
}

const FALLBACK_COLORS: Record<Element, string> = {
  water: '#38bdf8',
  plant: '#4ade80',
  shadow: '#a78bfa',
  fire: '#fb923c',
}

// back fica NA FRENTE do body (encaixa nas costas) e atrás de eyes/mouth/horn.
const LAYER_ORDER: readonly (SpritePart | 'body')[] = ['tail', 'body', 'back', 'eyes', 'mouth', 'horn']
const GRID_ROWS: readonly (keyof typeof ROW_BANDS)[] = ['body', 'eyes', 'mouth', 'horn', 'back', 'tail']
type SpriteLoadStatus = 'loading' | 'error' | 'ready'

export const MORFO_SOCKETS: Record<MorfoSpriteIdentity, Record<SpritePart, NormalizedPivot>> = {
  water: {
    eyes: { x: 0.55, y: 0.48 }, mouth: { x: 0.56, y: 0.68 },
    horn: { x: 0.5, y: 0.028 },
    back: { x: 0.258, y: 0.35 }, tail: { x: 0.02, y: 0.85 },
  },
  plant: {
    eyes: { x: 0.55, y: 0.48 }, mouth: { x: 0.56, y: 0.68 },
    horn: { x: 0.5, y: 0.028 },
    back: { x: 0.258, y: 0.35 }, tail: { x: 0.02, y: 0.85 },
  },
  shadow: {
    eyes: { x: 0.55, y: 0.48 }, mouth: { x: 0.56, y: 0.68 },
    horn: { x: 0.5, y: 0.028 },
    back: { x: 0.258, y: 0.35 }, tail: { x: 0.02, y: 0.85 },
  },
  fire: {
    eyes: { x: 0.55, y: 0.48 }, mouth: { x: 0.56, y: 0.68 },
    horn: { x: 0.5, y: 0.028 },
    back: { x: 0.258, y: 0.35 }, tail: { x: 0.02, y: 0.85 },
  },
  noctis: {
    eyes: { x: 0.55, y: 0.48 }, mouth: { x: 0.56, y: 0.68 },
    horn: { x: 0.5, y: 0.028 },
    back: { x: 0.258, y: 0.35 }, tail: { x: 0.02, y: 0.85 },
  },
  maris: {
    eyes: { x: 0.55, y: 0.48 }, mouth: { x: 0.56, y: 0.68 },
    horn: { x: 0.5, y: 0.028 },
    back: { x: 0.258, y: 0.35 }, tail: { x: 0.02, y: 0.85 },
  },
}

export const MORFO_PART_SCALES: Record<SpritePart, number> = {
  tail: 0.9,
  back: 0.82,
  eyes: 0.78,
  mouth: 0.85,
  horn: 0.82,
}

const MORFO_PART_SCALE_OVERRIDES: Partial<
  Record<MorfoSpriteIdentity, Partial<Record<SpritePart, number>>>
> = {
  water: { eyes: 0.8, mouth: 0.8, back: 0.85, horn: 0.7, tail: 0.6 },
  plant: { eyes: 0.8, mouth: 0.8, back: 0.85, horn: 0.7, tail: 0.6 },
  shadow: { eyes: 0.8, mouth: 0.8, back: 0.85, horn: 0.7, tail: 0.6 },
  fire: { eyes: 0.8, mouth: 0.8, back: 0.85, horn: 0.7, tail: 0.6 },
  noctis: { eyes: 0.8, mouth: 0.8, back: 0.85, horn: 0.7, tail: 0.6 },
  maris: { eyes: 0.8, mouth: 0.8, back: 0.85, horn: 0.7, tail: 0.6 },
}

const MORFO_PART_HORIZONTAL_SCALE_OVERRIDES: Partial<
  Record<MorfoSpriteIdentity, Partial<Record<SpritePart, number>>>
> = {

}

// Encaixe pela raiz (piloto Aqua, 20/12/2026): em vez de posicionar a peca
// pelo centro de massa, cada parte pode declarar onde fica a raiz que encosta
// no corpo (ancora, em fracao da peca recortada), um angulo de rotacao em
// graus em torno dessa raiz, um recorte da celula (quando a celula traz mais
// de um elemento) e a ordem de camadas do Morfo (pecas atras do body tem a
// raiz escondida, como na referencia). Sem entrada aqui, vale o comportamento
// anterior: centro de massa, sem rotacao, sem recorte, LAYER_ORDER padrao.
const MORFO_BODY_SCALES: Partial<
  Record<MorfoSpriteIdentity, { x: number; y: number }>
> = {
  water: { x: 1, y: 1 },
  plant: { x: 1, y: 1 },
  shadow: { x: 1, y: 1 },
  fire: { x: 1, y: 1 },
  noctis: { x: 1, y: 1 },
  maris: { x: 1, y: 1 },
}

// Corpos refeitos a partir da silhueta lisa da Aqua, recoloridos por codigo:
// os detalhes dos corpos originais dificultavam o encaixe das pecas.
const MORFO_BODY_FILTERS: Partial<Record<MorfoSpriteIdentity, string>> = {

}

const MORFO_LAYER_ORDERS: Partial<
  Record<MorfoSpriteIdentity, readonly (SpritePart | 'body')[]>
> = {
  water: ['tail', 'back', 'body', 'horn', 'eyes', 'mouth'],
  plant: ['tail', 'back', 'body', 'horn', 'eyes', 'mouth'],
  shadow: ['tail', 'back', 'body', 'horn', 'eyes', 'mouth'],
  fire: ['tail', 'back', 'body', 'horn', 'eyes', 'mouth'],
  noctis: ['tail', 'back', 'body', 'horn', 'eyes', 'mouth'],
  maris: ['tail', 'back', 'body', 'horn', 'eyes', 'mouth'],
}

const MORFO_PART_ANCHORS: Partial<
  Record<MorfoSpriteIdentity, Partial<Record<SpritePart, NormalizedPivot>>>
> = {
  water: { horn: { x: 0.5, y: 0.9 }, back: { x: 0.5, y: 0.85 }, tail: { x: 0.85, y: 0.7 } },
  plant: { horn: { x: 0.5, y: 0.9 }, back: { x: 0.5, y: 0.85 }, tail: { x: 0.85, y: 0.7 } },
  shadow: { horn: { x: 0.5, y: 0.9 }, back: { x: 0.5, y: 0.85 }, tail: { x: 0.85, y: 0.7 } },
  fire: { horn: { x: 0.5, y: 0.9 }, back: { x: 0.5, y: 0.85 }, tail: { x: 0.85, y: 0.7 } },
  noctis: { horn: { x: 0.5, y: 0.9 }, back: { x: 0.5, y: 0.85 }, tail: { x: 0.85, y: 0.7 } },
  maris: { horn: { x: 0.5, y: 0.9 }, back: { x: 0.5, y: 0.85 }, tail: { x: 0.85, y: 0.7 } },
}

const MORFO_PART_ROTATIONS: Partial<
  Record<MorfoSpriteIdentity, Partial<Record<SpritePart, number>>>
> = {
  water: { back: -15 },
  plant: { back: -15 },
  shadow: { back: -15 },
  fire: { back: -15 },
  noctis: { back: -15 },
  maris: { back: -15 },
}

interface PartCrop { x: number; y: number; width: number; height: number }
const MORFO_PART_CROPS: Partial<
  Record<MorfoSpriteIdentity, Partial<Record<SpritePart | 'body', PartCrop>>>
> = {

}

// Offset do attachment em relacao ao osso, em px do slot (tecnica Spine:
// a peca pode nascer deslocada do osso sem mover o osso).
const MORFO_PART_OFFSETS: Partial<
  Record<MorfoSpriteIdentity, Partial<Record<SpritePart, { x: number; y: number }>>>
> = {

}

// Oclusao dividida (split slot): a peca e desenhada em duas metades, uma
// atras do corpo e outra na frente, para a raiz ficar escondida e a ponta
// aparecer -- como nos slots separados do Spine/Axie.
interface PartSplit { splitY: number; behind: 'top' | 'bottom' }
const MORFO_PART_SPLITS: Partial<
  Record<MorfoSpriteIdentity, Partial<Record<SpritePart, PartSplit>>>
> = {
}

let spriteLoadStatus: SpriteLoadStatus = 'loading'
let spriteLoadPromise: Promise<boolean> | undefined
let spriteAtlasImage: HTMLImageElement | undefined
let isolatedCells = new Map<string, SpriteCell | null>()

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

function getSpriteIdentity(element: Element, name?: string): MorfoSpriteIdentity {
  const specialName = name?.toLowerCase()
  if (specialName === 'noctis') return 'noctis'
  if (specialName === 'maris') return 'maris'
  return element
}

function getCellBounds(column: number, row: keyof typeof ROW_BANDS): SpriteRect {
  const band = ROW_BANDS[row]
  return {
    x: COLUMN_X[column],
    y: band.y,
    width: COLUMN_WIDTH,
    height: band.height,
  }
}

function getSpriteCell(identity: MorfoSpriteIdentity, row: keyof typeof ROW_BANDS): SpriteCell | null {
  const column = LAYER_COLUMNS[row][identity]
  const key = `${row}:${column}`
  return isolatedCells.get(key) ?? null
}

function getSharedBodyScale(identity: MorfoSpriteIdentity, bodyRect: SpriteRect): number {
  const aqua = getSpriteCell('water', 'body')
  const maris = getSpriteCell('maris', 'body')
  if (!aqua || !maris) return 1

  if (identity === 'shadow') {
    return Math.sqrt(BODY_TARGET_AREA / (bodyRect.width * bodyRect.height))
  }

  const aquaScale = Math.sqrt(BODY_TARGET_AREA / (aqua.rect.width * aqua.rect.height))
  const marisScale = Math.sqrt(BODY_TARGET_AREA / (maris.rect.width * maris.rect.height))
  const referenceScale = (aquaScale + marisScale) / 2
  const widestBody = SPRITE_IDENTITIES.reduce((widest, identity) => {
    const body = getSpriteCell(identity, 'body')
    return Math.max(widest, body?.rect.width ?? 0)
  }, 0)
  return Math.min(referenceScale, SLOT_SIZE / widestBody)
}

function measureCellCanvas(canvas: HTMLCanvasElement): CellMetrics | null {
  const context = canvas.getContext('2d', { willReadFrequently: true })
  if (!context) throw new Error('Unable to create offscreen canvas for sprite trimming.')

  const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data
  const safeMargin = 3
  let minX = canvas.width
  let minY = canvas.height
  let maxX = -1
  let maxY = -1
  let totalAlpha = 0
  let weightedX = 0
  let weightedY = 0
  for (let index = 0; index < canvas.width * canvas.height; index += 1) {
    const alpha = pixels[index * 4 + 3]
    if (alpha === 0) continue
    const x = index % canvas.width
    const y = Math.floor(index / canvas.width)
    minX = Math.min(minX, x)
    minY = Math.min(minY, y)
    maxX = Math.max(maxX, x)
    maxY = Math.max(maxY, y)
    totalAlpha += alpha
    weightedX += (x + 0.5) * alpha
    weightedY += (y + 0.5) * alpha
  }
  if (maxX < minX || maxY < minY) return null

  const left = Math.max(0, minX - safeMargin)
  const top = Math.max(0, minY - safeMargin)
  const right = Math.min(canvas.width, maxX + safeMargin + 1)
  const bottom = Math.min(canvas.height, maxY + safeMargin + 1)
  const rect = { x: left, y: top, width: right - left, height: bottom - top }
  return {
    rect,
    pivot: {
      x: (weightedX / totalAlpha - rect.x) / rect.width,
      y: (weightedY / totalAlpha - rect.y) / rect.height,
    },
  }
}

// Limpeza de recorte: remove a moldura da célula, pixels quase transparentes e
// ilhas de arte vizinha (sangramento) antes de medir o bounding box.
const CELL_INSET = 2
const CELL_EDGE_BAND = 4
const CELL_ALPHA_THRESHOLD = 24
const EDGE_COMPONENT_KEEP_RATIO = 0.35 // ilha colada na borda só fica se for grande como a peça principal
const NOISE_COMPONENT_RATIO = 0.002
const NOISE_COMPONENT_MIN_PIXELS = 8

function cleanCellCanvas(canvas: HTMLCanvasElement): void {
  const context = canvas.getContext('2d', { willReadFrequently: true })
  if (!context) throw new Error('Unable to clean sprite cell canvas.')

  const { width, height } = canvas
  const image = context.getImageData(0, 0, width, height)
  const data = image.data
  const total = width * height
  const solid = new Uint8Array(total)
  for (let index = 0; index < total; index += 1) {
    const x = index % width
    const y = Math.floor(index / width)
    const inFrame =
      x < CELL_INSET || y < CELL_INSET || x >= width - CELL_INSET || y >= height - CELL_INSET
    if (inFrame || data[index * 4 + 3] < CELL_ALPHA_THRESHOLD) {
      data[index * 4 + 3] = 0
    } else {
      solid[index] = 1
    }
  }

  const visited = new Uint8Array(total)
  const components: { pixels: number[]; touchesEdge: boolean }[] = []
  for (let start = 0; start < total; start += 1) {
    if (!solid[start] || visited[start]) continue
    const pixels: number[] = []
    const stack = [start]
    visited[start] = 1
    let touchesEdge = false
    while (stack.length > 0) {
      const current = stack.pop() as number
      pixels.push(current)
      const x = current % width
      const y = Math.floor(current / width)
      if (
        x < CELL_EDGE_BAND || y < CELL_EDGE_BAND ||
        x >= width - CELL_EDGE_BAND || y >= height - CELL_EDGE_BAND
      ) {
        touchesEdge = true
      }
      for (let dy = -1; dy <= 1; dy += 1) {
        for (let dx = -1; dx <= 1; dx += 1) {
          if (dx === 0 && dy === 0) continue
          const nx = x + dx
          const ny = y + dy
          if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue
          const neighbor = ny * width + nx
          if (!solid[neighbor] || visited[neighbor]) continue
          visited[neighbor] = 1
          stack.push(neighbor)
        }
      }
    }
    components.push({ pixels, touchesEdge })
  }

  const largest = components.reduce((max, component) => Math.max(max, component.pixels.length), 0)
  for (const component of components) {
    const area = component.pixels.length
    const isNoise = area < Math.max(NOISE_COMPONENT_MIN_PIXELS, largest * NOISE_COMPONENT_RATIO)
    const isEdgeBleed = component.touchesEdge && area < largest * EDGE_COMPONENT_KEEP_RATIO
    if (!isNoise && !isEdgeBleed) continue
    for (const pixel of component.pixels) data[pixel * 4 + 3] = 0
  }
  context.putImageData(image, 0, 0)
}

const PROFILE_MIN_RUN = 4 // ignora pontas finas ao achar a borda do corpo
const CROWN_WIDTH_RATIO = 0.35 // ignora brotos, orelhas e espinhos ao achar a coroa

function measureBodyProfile(canvas: HTMLCanvasElement, rect: SpriteRect): BodyProfile {
  const context = canvas.getContext('2d', { willReadFrequently: true })
  if (!context) throw new Error('Unable to read body silhouette.')
  const { data } = context.getImageData(rect.x, rect.y, rect.width, rect.height)
  const rowLeft = new Float32Array(rect.height).fill(Number.NaN)
  let crown = 0
  let crownFound = false
  for (let y = 0; y < rect.height; y += 1) {
    let count = 0
    let run = 0
    for (let x = 0; x < rect.width; x += 1) {
      if (data[(y * rect.width + x) * 4 + 3] > 0) {
        count += 1
        run += 1
        if (run === PROFILE_MIN_RUN && Number.isNaN(rowLeft[y])) {
          rowLeft[y] = (x - PROFILE_MIN_RUN + 1) / rect.width
        }
      } else {
        run = 0
      }
    }
    if (!crownFound && count >= CROWN_WIDTH_RATIO * rect.width) {
      crown = y / rect.height
      crownFound = true
    }
  }
  // Linhas sem borda válida herdam a vizinha mais próxima.
  let carry = rowLeft.find((value) => !Number.isNaN(value)) ?? 0
  for (let y = 0; y < rect.height; y += 1) {
    if (Number.isNaN(rowLeft[y])) rowLeft[y] = carry
    else carry = rowLeft[y]
  }
  return { crown, rowLeft }
}

function isolateAtlasCells(image: HTMLImageElement): Map<string, SpriteCell | null> {
  const cells = new Map<string, SpriteCell | null>()
  for (const row of GRID_ROWS) {
    for (let column = 0; column < COLUMN_X.length; column += 1) {
      const bounds = getCellBounds(column, row)
      const canvas = document.createElement('canvas')
      canvas.width = bounds.width
      canvas.height = bounds.height
      const context = canvas.getContext('2d')
      if (!context) throw new Error(`Unable to create canvas for ${row}:${column}.`)
      context.drawImage(
        image,
        bounds.x,
        bounds.y,
        bounds.width,
        bounds.height,
        0,
        0,
        bounds.width,
        bounds.height,
      )

      cleanCellCanvas(canvas)
      const metrics = measureCellCanvas(canvas)
      const profile = metrics && row === 'body'
        ? measureBodyProfile(canvas, metrics.rect)
        : undefined
      cells.set(`${row}:${column}`, metrics ? { canvas, ...metrics, profile } : null)
    }
  }
  return cells
}

function isSpriteDebugEnabled(): boolean {
  return typeof location !== 'undefined' &&
    new URLSearchParams(location.search).get('spriteDebug') === '1'
}

export function preloadMorfoSpriteAtlas(): Promise<boolean> {
  if (spriteLoadPromise) return spriteLoadPromise
  if (typeof Image === 'undefined') {
    spriteLoadStatus = 'error'
    spriteLoadPromise = Promise.resolve(false)
    return spriteLoadPromise
  }

  spriteLoadPromise = new Promise((resolve) => {
    const image = new Image()
    image.onload = () => {
      if (image.naturalWidth !== 2688 || image.naturalHeight !== 1512) {
        spriteLoadStatus = 'error'
        updateRenderedSpriteStatuses()
        resolve(false)
        return
      }
      try {
        isolatedCells = isolateAtlasCells(image)
        spriteAtlasImage = image
        spriteLoadStatus = 'ready'
        updateRenderedSpriteStatuses()
        resolve(true)
      } catch (error) {
        console.error('Failed to trim Morfos sprite atlas.', error)
        spriteLoadStatus = 'error'
        updateRenderedSpriteStatuses()
        resolve(false)
      }
    }
    image.onerror = () => {
      spriteLoadStatus = 'error'
      updateRenderedSpriteStatuses()
      resolve(false)
    }
    image.src = MORFOS_SPRITE_SHEET
  })
  return spriteLoadPromise
}

// Mini-rig estilo Spine (tecnologia trazida do Axie Infinity / Spine 2D):
// o personagem e um esqueleto de ossos (bones) em hierarquia; cada slot e um
// ponto de encaixe ligado a um osso, na ordem de desenho; o attachment e a
// peca (recorte da folha) presa ao slot, com ancora na raiz. Trocar a peca de
// um slot (skin) nao muda o esqueleto, e animar um osso move todas as pecas
// filhas juntas -- e assim que o Axie monta cada criatura a partir dos genes
// e anima idle/ataque sem redesenhar nada. Aqui o rig e montado a partir das
// tabelas acima (sockets/ancoras/rotacoes/camadas = setup pose do Morfo).
export interface MorfoRigBone {
  name: string
  parent?: string
  x: number // posicao do osso no slot 144x144 (setup pose)
  y: number
  rotation: number // graus, em torno do proprio osso
}

export interface MorfoRigSlot {
  name: string
  bone: string
  part: SpritePart | 'body'
}

export interface MorfoRig {
  bones: MorfoRigBone[]
  slots: MorfoRigSlot[] // ordem de desenho, de tras para frente
}

interface RigPlacement {
  slot: MorfoRigSlot
  bone: MorfoRigBone
  cell: SpriteCell
  rect: SpriteRect
  x: number
  y: number
  width: number
  height: number
}

function drawMorfoSprite(container: HTMLElement, timeMs = 0): boolean {
  const canvas = container.querySelector<HTMLCanvasElement>('.morfo-atlas-canvas')
  const context = canvas?.getContext('2d')
  if (!canvas || !context) return false

  const element = container.dataset.spriteElement as Element | undefined
  if (!element) return false

  const identity = getSpriteIdentity(element, container.dataset.spriteName)
  const sockets = MORFO_SOCKETS[identity]
  const bodyCell = getSpriteCell(identity, 'body')
  if (!bodyCell) return false
  const bodyRect = bodyCell.rect
  const sourceParts = new Set(
    (container.dataset.spriteParts ?? '')
      .split(',')
      .filter((part): part is SpritePart => LAYER_ORDER.includes(part as SpritePart)),
  )
  const debug = isSpriteDebugEnabled()
  const bodyScale = getSharedBodyScale(identity, bodyRect)
  const bodySquash = MORFO_BODY_SCALES[identity] ?? { x: 1, y: 1 }
  const bodyWidth = bodyRect.width * bodyScale * bodySquash.x
  const bodyHeight = bodyRect.height * bodyScale * bodySquash.y
  const bodyX = (canvas.width - bodyWidth) / 2
  const bodyY = (canvas.height - bodyHeight) / 2
  const flipHorizontal = container.dataset.spriteFlip === 'true'

  // Monta o rig (setup pose): osso root -> osso body -> um osso por peca,
  // cada um na raiz da peca; slots na ordem de desenho do Morfo.
  const rig: MorfoRig = {
    bones: [
      { name: 'root', x: canvas.width / 2, y: canvas.height / 2, rotation: 0 },
      { name: 'body', parent: 'root', x: bodyX + bodyWidth / 2, y: bodyY + bodyHeight / 2, rotation: 0 },
    ],
    slots: [],
  }
  const placements: RigPlacement[] = []
  for (const layer of MORFO_LAYER_ORDERS[identity] ?? LAYER_ORDER) {
    if (layer !== 'body' && !sourceParts.has(layer)) continue
    const cell = getSpriteCell(identity, layer)
    if (!cell) continue
    let rect = cell.rect
    const crop = MORFO_PART_CROPS[identity]?.[layer]
    if (crop) {
      rect = {
        x: rect.x + crop.x * rect.width,
        y: rect.y + crop.y * rect.height,
        width: crop.width * rect.width,
        height: crop.height * rect.height,
      }
    }

    let x = bodyX
    let y = bodyY
    let width = bodyWidth
    let height = bodyHeight
    if (layer === 'body' && crop) {
      // Recorte do corpo (ex.: tirar o bico de gota) sem esticar de volta.
      x = bodyX + crop.x * bodyWidth
      y = bodyY + crop.y * bodyHeight
      width = crop.width * bodyWidth
      height = crop.height * bodyHeight
    }
    let bone: MorfoRigBone = rig.bones[1]
    if (layer !== 'body') {
      const partScale = MORFO_PART_SCALE_OVERRIDES[identity]?.[layer] ?? MORFO_PART_SCALES[layer]
      const horizontalScale = MORFO_PART_HORIZONTAL_SCALE_OVERRIDES[identity]?.[layer] ?? partScale
      width = rect.width * bodyScale * horizontalScale
      height = rect.height * bodyScale * partScale
      const socket = sockets[layer]
      const pivot = MORFO_PART_ANCHORS[identity]?.[layer] ?? cell.pivot
      // horn/back: socket.y e deslocamento a partir da coroa do corpo.
      // tail: socket.x e deslocamento a partir da borda traseira (esquerda) na linha socket.y.
      let socketX = socket.x
      let socketY = socket.y
      const profile = bodyCell.profile
      if (profile) {
        if (layer === 'horn' || layer === 'back') {
          socketY = profile.crown + socket.y
        } else if (layer === 'tail') {
          const row = Math.min(profile.rowLeft.length - 1, Math.max(0, Math.floor(socket.y * profile.rowLeft.length)))
          socketX = profile.rowLeft[row] + socket.x
        }
      }
      const offset = MORFO_PART_OFFSETS[identity]?.[layer] ?? { x: 0, y: 0 }
      bone = {
        name: layer,
        parent: 'body',
        x: bodyX + socketX * bodyWidth + offset.x,
        y: bodyY + socketY * bodyHeight + offset.y,
        rotation: MORFO_PART_ROTATIONS[identity]?.[layer] ?? 0,
      }
      rig.bones.push(bone)
      x = bone.x - pivot.x * width
      y = bone.y - pivot.y * height
    }
    const slot: MorfoRigSlot = { name: layer, bone: bone.name, part: layer }
    rig.slots.push(slot)
    placements.push({ slot, bone, cell, rect, x, y, width, height })
  }

  // Expande pecas com split em duas metades: uma atras do body, outra no slot.
  const splitPlacements: RigPlacement[] = []
  for (const placement of placements) {
    const split = placement.slot.part !== 'body'
      ? MORFO_PART_SPLITS[identity]?.[placement.slot.part]
      : undefined
    if (!split) {
      splitPlacements.push(placement)
      continue
    }
    const halves = [
      { from: 0, to: split.splitY, behind: split.behind === 'top' },
      { from: split.splitY, to: 1, behind: split.behind === 'bottom' },
    ]
    for (const half of halves) {
      const sub: RigPlacement = {
        ...placement,
        rect: {
          x: placement.rect.x,
          y: placement.rect.y + half.from * placement.rect.height,
          width: placement.rect.width,
          height: (half.to - half.from) * placement.rect.height,
        },
        y: placement.y + half.from * placement.height,
        height: (half.to - half.from) * placement.height,
      }
      if (half.behind) {
        const bodyIndex = splitPlacements.findIndex((entry) => entry.slot.part === 'body')
        splitPlacements.splice(bodyIndex < 0 ? splitPlacements.length : bodyIndex, 0, sub)
      } else {
        splitPlacements.push(sub)
      }
    }
  }
  placements.length = 0
  placements.push(...splitPlacements)

  // Idle flutuante: anima os ossos, nao as pecas soltas. O osso root sobe e
  // desce, o body respira (escala) e os ossos filhos herdam; tail/horn/back
  // balancam com atraso, como animacao secundaria do Spine. A fase varia por
  // Morfo para nao flutuarem todos em sincronia.
  if (timeMs > 0) {
    const phase = [...identity].reduce((sum, ch) => sum + ch.charCodeAt(0), 0) * 0.7
    const t = (timeMs / 2400) * Math.PI * 2 + phase
    const bob = Math.sin(t) * 2.5
    const breatheY = 1 + Math.sin(t) * 0.015
    const breatheX = 1 - Math.sin(t) * 0.01
    const centerX = bodyX + bodyWidth / 2
    const bottomY = bodyY + bodyHeight
    const sway: Partial<Record<SpritePart, number>> = {
      tail: Math.sin(t - 0.9) * 4,
      horn: Math.sin(t - 0.5) * 2,
      back: Math.sin(t - 0.7) * 1.5,
    }
    for (const bone of rig.bones) {
      bone.x = centerX + (bone.x - centerX) * breatheX
      bone.y = bottomY + (bone.y - bottomY) * breatheY + bob
      const extra = sway[bone.name as SpritePart]
      if (extra) bone.rotation += extra
    }
    for (const placement of placements) {
      placement.x = centerX + (placement.x - centerX) * breatheX
      placement.width *= breatheX
      placement.y = bottomY + (placement.y - bottomY) * breatheY + bob
      placement.height *= breatheY
    }
  }

  context.clearRect(0, 0, canvas.width, canvas.height)
  context.imageSmoothingEnabled = false
  context.save()
  if (flipHorizontal) {
    context.translate(canvas.width, 0)
    context.scale(-1, 1)
  }

  // Desenha os slots na ordem do rig, cada attachment seguindo o seu osso.
  for (const { slot, bone, cell, rect, x, y, width, height } of placements) {
    const layer = slot.part
    context.save()
    if (identity === 'shadow' && layer === 'mouth') {
      context.filter = 'brightness(2.2) contrast(1.15)'
    }
    if (layer === 'body' && MORFO_BODY_FILTERS[identity]) {
      context.filter = MORFO_BODY_FILTERS[identity]
    }
    if (layer === 'back' || layer === 'horn') {
      // Sombra de contato: da profundidade e disfarca a emenda com o corpo.
      context.shadowColor = 'rgba(0, 0, 0, 0.4)'
      context.shadowBlur = 3
      context.shadowOffsetY = 1
    }
    if (bone.rotation !== 0) {
      context.translate(bone.x, bone.y)
      context.rotate((bone.rotation * Math.PI) / 180)
      context.drawImage(
        cell.canvas, rect.x, rect.y, rect.width, rect.height,
        x - bone.x, y - bone.y, width, height,
      )
    } else {
      context.drawImage(cell.canvas, rect.x, rect.y, rect.width, rect.height, x, y, width, height)
    }
    context.restore()
    if (debug) {
      context.save()
      context.strokeStyle = 'rgba(255,255,255,0.65)'
      context.lineWidth = 1
      context.strokeRect(x + 0.5, y + 0.5, width - 1, height - 1)
      context.restore()
    }
  }

  if (debug) {
    // Esqueleto: linhas pai->filho e um ponto em cada osso.
    const byName = new Map(rig.bones.map((bone) => [bone.name, bone]))
    context.save()
    context.strokeStyle = 'rgba(250,204,21,0.9)'
    context.fillStyle = 'rgba(250,204,21,0.9)'
    context.lineWidth = 1
    for (const bone of rig.bones) {
      const parent = bone.parent ? byName.get(bone.parent) : undefined
      if (parent) {
        context.beginPath()
        context.moveTo(parent.x, parent.y)
        context.lineTo(bone.x, bone.y)
        context.stroke()
      }
      context.beginPath()
      context.arc(bone.x, bone.y, 2, 0, Math.PI * 2)
      context.fill()
    }
    context.restore()
  }
  context.restore()
  return true
}

let idleAnimationStarted = false
function startSpriteIdleAnimation(): void {
  if (idleAnimationStarted || typeof document === 'undefined') return
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
  idleAnimationStarted = true
  const tick = (timeMs: number) => {
    if (!document.hidden && spriteLoadStatus === 'ready') {
      document
        .querySelectorAll<HTMLElement>('.morfo-atlas[data-sprite-status="ready"]')
        .forEach((container) => drawMorfoSprite(container, timeMs))
    }
    requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
}

function updateRenderedSpriteStatuses(): void {
  if (typeof document === 'undefined') return
  document.querySelectorAll<HTMLElement>('.morfo-atlas').forEach((container) => {
    const fallback = container.querySelector<HTMLElement>('.morfo-atlas-fallback')
    if (spriteLoadStatus === 'ready' && spriteAtlasImage) {
      const drawn = drawMorfoSprite(container)
      if (drawn) startSpriteIdleAnimation()
      container.dataset.spriteStatus = drawn ? 'ready' : 'error'
      if (fallback) {
        fallback.hidden = drawn
        fallback.style.display = drawn ? 'none' : 'grid'
        if (drawn) fallback.textContent = ''
      }
    } else {
      container.dataset.spriteStatus = spriteLoadStatus
      if (fallback) {
        fallback.hidden = false
        fallback.style.display = 'grid'
      }
      const canvas = container.querySelector<HTMLCanvasElement>('.morfo-atlas-canvas')
      const context = canvas?.getContext('2d')
      if (canvas && context) context.clearRect(0, 0, canvas.width, canvas.height)
    }
  })
}

export function renderModularMorfo(options: ModularMorfoSpriteOptions): string {
  void preloadMorfoSpriteAtlas()
  const parts = new Set(options.sourceParts ?? [])
  const fallbackLabel = escapeHtml((options.name ?? options.element).slice(0, 2).toUpperCase())
  const fallbackStyle = [
    'position:absolute',
    'inset:0',
    'display:grid',
    'place-items:center',
    `background:${FALLBACK_COLORS[options.element]}`,
    'border:4px solid rgba(15,23,42,.8)',
    'border-radius:42% 42% 35% 35%',
    'color:#0f172a',
    'font:bold 24px monospace',
    'z-index:0',
  ].join(';')
  const containerStyle = [
    'position:relative',
    'display:inline-block',
    `width:${SLOT_SIZE}px`,
    `height:${SLOT_SIZE}px`,
    'overflow:hidden',
    'isolation:isolate',
    'border:0',
    'border-radius:0',
    'background:transparent',
    'box-shadow:none',
  ].join(';')
  const canvasStyle = [
    'position:absolute',
    `left:${-DRAW_OFFSET}px`,
    `top:${-DRAW_OFFSET}px`,
    `width:${DRAW_SIZE}px`,
    `height:${DRAW_SIZE}px`,
    'image-rendering:pixelated',
    'z-index:1',
  ].join(';')
  const partsAttribute = LAYER_ORDER
    .filter((part): part is SpritePart => part !== 'body' && parts.has(part))
    .join(',')

  if (spriteLoadStatus === 'ready') {
    queueMicrotask(updateRenderedSpriteStatuses)
  }

  return `
    <span class="morfo-atlas ${escapeHtml(options.className ?? '')}" role="img"
      aria-label="${escapeHtml(options.name ?? options.element)}"
      data-sprite-status="${spriteLoadStatus}"
      data-sprite-element="${options.element}"
      data-sprite-name="${escapeHtml(options.name ?? '')}"
      data-sprite-parts="${partsAttribute}"
      data-sprite-flip="${options.flipHorizontal ? 'true' : 'false'}"
      style="${containerStyle}">
      <span class="morfo-atlas-fallback" aria-hidden="true" ${spriteLoadStatus === 'ready' ? 'hidden' : ''} style="${fallbackStyle};display:${spriteLoadStatus === 'ready' ? 'none' : 'grid'}">${spriteLoadStatus === 'ready' ? '' : fallbackLabel}</span>
      <canvas class="morfo-atlas-canvas" width="${DRAW_SIZE}" height="${DRAW_SIZE}" aria-hidden="true" style="${canvasStyle}"></canvas>
    </span>
  `
}
