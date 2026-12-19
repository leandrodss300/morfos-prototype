import type { BodyStats, Element } from '../engine/types.ts'

export interface ClassBase {
  element: Element
  name: string
  stats: BodyStats
}

export const classesBase: Record<Element, ClassBase> = {
  water: {
    element: 'water',
    name: 'Agua',
    stats: { hp: 100, attack: 70, defense: 80, speed: 90 },
  },
  plant: {
    element: 'plant',
    name: 'Planta',
    stats: { hp: 110, attack: 65, defense: 85, speed: 75 },
  },
  shadow: {
    element: 'shadow',
    name: 'Sombra',
    stats: { hp: 90, attack: 95, defense: 65, speed: 100 },
  },
  fire: {
    element: 'fire',
    name: 'Fogo',
    stats: { hp: 95, attack: 100, defense: 70, speed: 95 },
  },
}

export const CLASS_PRIORITY: readonly Element[] = ['water', 'plant', 'shadow', 'fire']

export const ELEMENT_ADVANTAGE: Record<Element, Element | null> = {
  plant: 'water',
  water: 'fire',
  fire: 'plant',
  shadow: null,
}
