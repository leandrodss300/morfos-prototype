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
const BODY_TARGET_AREA = 8400 // corpo menor deixa margem no slot para back/tail/horn aparecerem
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

const ROW_BANDS = {
  body: { y: 0, height: 390 },
  eyes: { y: 390, height: 185 },
  mouth: { y: 575, height: 185 },
  horn: { y: 760, height: 260 },
  back: { y: 1020, height: 260 },
  tail: { y: 1280, height: 232 },
} as const

const LAYER_COLUMNS: Record<keyof typeof ROW_BANDS, Record<MorfoSpriteIdentity, number>> = {
  body: {
    water: 0,
    plant: 1,
    shadow: 2,
    fire: 3,
    noctis: 4,
    maris: 5,
  },
  mouth: {
    water: 0,
    plant: 1,
    shadow: 2,
    fire: 3,
    noctis: 4,
    maris: 5,
  },
  eyes: {
    water: 0,
    plant: 1,
    shadow: 2,
    fire: 3,
    noctis: 4,
    maris: 5,
  },
  horn: {
    water: 0, // Broto da coluna 0, como no alvo visual (casco + broto no Aqua).
    plant: 1,
    shadow: 5, // Column 5 supplies Umbra's dark spikes instead of column 2's fire-like crown.
    fire: 2, // Flame plume instead of column 3's coral antlers.
    noctis: 4,
    maris: 3, // Coral antlers suit Maris better than the dark spikes in column 5.
  },
  back: {
    water: 0,
    plant: 1,
    shadow: 5, // Dark smoke/spines instead of column 2's fiery back piece.
    fire: 2, // Igneo's rock armor instead of column 3's crystals.
    noctis: 5, // Noctis's dark wing instead of column 4's cyan fin.
    maris: 4, // Maris's cyan fin instead of column 5's dark spines.
  },
  tail: {
    water: 0,
    plant: 1,
    shadow: 5, // Fumaça escura da coluna 5, como no alvo visual do Umbra.
    fire: 2, // Flame plume instead of column 3's segmented curl.
    noctis: 5, // Dark wisps instead of column 4's cyan fin.
    maris: 4, // Cyan fin instead of column 5's dark wisps.
  },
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
  // Sockets em fração do bbox limpo do body (podem sair de 0..1). O centro de massa
  // da peça cai no socket. eyes/mouth: posição absoluta. horn/back: y é deslocamento a
  // partir da COROA medida do corpo (BodyProfile.crown). tail: x é deslocamento a partir
  // da BORDA TRASEIRA medida do corpo na linha y.
  water: {
    eyes: { x: 0.5, y: 0.5 }, mouth: { x: 0.52, y: 0.68 },
    horn: { x: 0.58, y: -0.07 },
    back: { x: 0.2, y: 0.11 }, tail: { x: -0.06, y: 0.84 },
  },
  plant: {
    eyes: { x: 0.5, y: 0.5 }, mouth: { x: 0.5, y: 0.68 },
    horn: { x: 0.5, y: 0.04 },
    back: { x: 0.2, y: -0.08 }, tail: { x: 0.05, y: 0.82 },
  },
  shadow: {
    eyes: { x: 0.5, y: 0.48 }, mouth: { x: 0.5, y: 0.66 },
    horn: { x: 0.5, y: 0.01 },
    back: { x: 0.14, y: 0.12 }, tail: { x: -0.02, y: 0.8 },
  },
  fire: {
    eyes: { x: 0.5, y: 0.46 }, mouth: { x: 0.5, y: 0.66 },
    horn: { x: 0.5, y: -0.07 },
    back: { x: 0.24, y: -0.03 }, tail: { x: 0.04, y: 0.78 },
  },
  noctis: {
    eyes: { x: 0.5, y: 0.46 }, mouth: { x: 0.5, y: 0.65 },
    horn: { x: 0.5, y: -0.07 },
    back: { x: 0.06, y: 0.35 }, tail: { x: 0.06, y: 0.84 },
  },
  maris: {
    eyes: { x: 0.5, y: 0.46 }, mouth: { x: 0.5, y: 0.66 },
    horn: { x: 0.5, y: -0.06 },
    back: { x: 0.3, y: 0.02 }, tail: { x: 0.08, y: 0.8 },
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
  water: { eyes: 0.7, mouth: 0.8, back: 0.82, horn: 0.58, tail: 0.85 },
  plant: { eyes: 0.68, mouth: 0.8, back: 0.55, horn: 1.08, tail: 0.68 },
  shadow: { eyes: 0.78, mouth: 1.1, back: 0.64, horn: 1.1, tail: 0.95 },
  fire: { eyes: 0.76, mouth: 0.72, back: 0.85, horn: 0.85, tail: 0.85 },
  noctis: { eyes: 0.76, mouth: 0.8, horn: 0.88, back: 0.5, tail: 0.8 },
  maris: { eyes: 0.76, mouth: 0.8, back: 0.85, horn: 0.88, tail: 1.05 },
}

const MORFO_PART_HORIZONTAL_SCALE_OVERRIDES: Partial<
  Record<MorfoSpriteIdentity, Partial<Record<SpritePart, number>>>
> = {
  fire: { back: 0.85, horn: 0.8, tail: 0.85 },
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

function drawMorfoSprite(container: HTMLElement): boolean {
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
  const bodyWidth = bodyRect.width * bodyScale
  const bodyHeight = bodyRect.height * bodyScale
  const bodyX = (canvas.width - bodyWidth) / 2
  const bodyY = (canvas.height - bodyHeight) / 2
  const flipHorizontal = container.dataset.spriteFlip === 'true'

  context.clearRect(0, 0, canvas.width, canvas.height)
  context.imageSmoothingEnabled = false
  context.save()
  if (flipHorizontal) {
    context.translate(canvas.width, 0)
    context.scale(-1, 1)
  }

  for (const layer of LAYER_ORDER) {
    if (layer !== 'body' && !sourceParts.has(layer)) continue
    const cell = getSpriteCell(identity, layer)
    if (!cell) continue
    const rect = cell.rect

    let x = bodyX
    let y = bodyY
    let width = bodyWidth
    let height = bodyHeight
    if (layer !== 'body') {
      const partScale = MORFO_PART_SCALE_OVERRIDES[identity]?.[layer] ?? MORFO_PART_SCALES[layer]
      const horizontalScale = MORFO_PART_HORIZONTAL_SCALE_OVERRIDES[identity]?.[layer] ?? partScale
      width = rect.width * bodyScale * horizontalScale
      height = rect.height * bodyScale * partScale
      const socket = sockets[layer]
      const pivot = cell.pivot
      // horn/back: socket.y é deslocamento a partir da coroa do corpo.
      // tail: socket.x é deslocamento a partir da borda traseira (esquerda) na linha socket.y.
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
      x = bodyX + socketX * bodyWidth - pivot.x * width
      y = bodyY + socketY * bodyHeight - pivot.y * height
    }

    context.save()
    if (identity === 'shadow' && layer === 'mouth') {
      context.filter = 'brightness(2.2) contrast(1.15)'
    }
    if (layer === 'back' || layer === 'horn') {
      // Sombra de contato: dá profundidade e disfarça a emenda com o corpo.
      context.shadowColor = 'rgba(0, 0, 0, 0.4)'
      context.shadowBlur = 3
      context.shadowOffsetY = 1
    }
    context.drawImage(cell.canvas, rect.x, rect.y, rect.width, rect.height, x, y, width, height)
    context.restore()
    if (debug) {
      context.save()
      context.strokeStyle = 'rgba(255,255,255,0.65)'
      context.lineWidth = 1
      context.strokeRect(x + 0.5, y + 0.5, width - 1, height - 1)
      context.beginPath()
      context.moveTo(x + width / 2, y)
      context.lineTo(x + width / 2, y + height)
      context.moveTo(x, y + height / 2)
      context.lineTo(x + width, y + height / 2)
      context.stroke()
      context.restore()
    }
  }
  context.restore()
  return true
}

function updateRenderedSpriteStatuses(): void {
  if (typeof document === 'undefined') return
  document.querySelectorAll<HTMLElement>('.morfo-atlas').forEach((container) => {
    const fallback = container.querySelector<HTMLElement>('.morfo-atlas-fallback')
    if (spriteLoadStatus === 'ready' && spriteAtlasImage) {
      const drawn = drawMorfoSprite(container)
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
