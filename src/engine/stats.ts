import { classesBase, CLASS_PRIORITY } from '../data/classesBase.ts'
import type { BodyPart, Element, BodyStats, PartBonusStats } from './types.ts'

export interface PartBonuses {
  back?: Partial<PartBonusStats>
  tail?: Partial<PartBonusStats>
  mouth?: Partial<PartBonusStats>
  horn?: Partial<PartBonusStats>
}

export function getElementMultiplier(attacker: Element, defender: Element): number {
  if (attacker === 'shadow' || defender === 'shadow') return 1
  const advantage: Record<Element, Element> = {
    plant: 'water',
    water: 'fire',
    fire: 'plant',
    shadow: 'shadow',
  }
  return advantage[attacker] === defender ? 1.1 : 1
}

export const elementalMultiplier = getElementMultiplier

export function getFinalStats(
  element: Element,
  partBonuses: Readonly<Record<Exclude<BodyPart, 'eyes'>, Partial<PartBonusStats>>>,
): BodyStats {
  const base = classesBase[element].stats
  let attackBonus = 0
  let speedBonus = 0

  for (const bonus of Object.values(partBonuses)) {
    attackBonus += bonus.attack ?? 0
    speedBonus += bonus.speed ?? 0
  }

  return {
    hp: base.hp,
    defense: base.defense,
    attack: base.attack + attackBonus,
    speed: base.speed + speedBonus,
  }
}

export const calculateFinalStats = getFinalStats

export function getFinalSpeed(
  element: Element,
  partBonuses: Readonly<Record<Exclude<BodyPart, 'eyes'>, Partial<PartBonusStats>>>,
): number {
  return getFinalStats(element, partBonuses).speed
}

export function compareSpeed(
  firstElement: Element,
  firstSpeed: number,
  secondElement: Element,
  secondSpeed: number,
): number {
  if (firstSpeed !== secondSpeed) return firstSpeed > secondSpeed ? -1 : 1
  const firstPriority = CLASS_PRIORITY.indexOf(firstElement)
  const secondPriority = CLASS_PRIORITY.indexOf(secondElement)
  return firstPriority <= secondPriority ? -1 : 1
}
