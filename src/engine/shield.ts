import type { ShieldLayer } from './types.ts'

export interface ShieldDamageResult {
  remainingDamage: number
  remainingLayers: ShieldLayer[]
  totalShield: number
  totalBreakTriggeredStun: boolean
}

export function getTotalShield(layers: readonly ShieldLayer[]): number {
  return layers.reduce((total, layer) => total + Math.max(0, layer.amount), 0)
}

export function addShieldLayer(
  layers: readonly ShieldLayer[],
  amount: number,
  cyclesRemaining = 2,
  grantsStunOnTotalBreak = false,
): ShieldLayer[] {
  if (amount <= 0) return [...layers]
  return [
    ...layers,
    { amount, cyclesRemaining, grantsStunOnTotalBreak },
  ]
}

export function applyShieldDamage(
  layers: readonly ShieldLayer[],
  incomingDamage: number,
): ShieldDamageResult {
  let remainingDamage = Math.max(0, incomingDamage)
  const remainingLayers: ShieldLayer[] = []

  for (const layer of layers) {
    if (remainingDamage <= 0) {
      remainingLayers.push({ ...layer })
      continue
    }

    const absorbed = Math.min(layer.amount, remainingDamage)
    remainingDamage -= absorbed
    const remainingAmount = layer.amount - absorbed
    if (remainingAmount > 0) remainingLayers.push({ ...layer, amount: remainingAmount })
  }

  const totalShield = getTotalShield(remainingLayers)
  const totalBreakTriggeredStun =
    totalShield === 0 &&
    layers.some((layer) =>
      layer.grantsStunOnTotalBreak &&
      layer.cyclesRemaining > 0 &&
      layer.amount > 0,
    )

  return { remainingDamage, remainingLayers, totalShield, totalBreakTriggeredStun }
}

export const applyDamageToShield = applyShieldDamage

export function expireShieldCycles(layers: readonly ShieldLayer[]): ShieldLayer[] {
  return layers
    .map((layer) => ({ ...layer, cyclesRemaining: layer.cyclesRemaining - 1 }))
    .filter((layer) => layer.cyclesRemaining > 0)
}
