import type { CardExecutionSpec, Element } from '../engine/types.ts'

export interface StarterCard extends Omit<CardExecutionSpec, 'cardId'> {
  id: string
  name: string
  element: Element
  description: string
  copiesPerPart: number
}

export const starterCards: readonly StarterCard[] = [
  { id: 'agua-jato', name: 'Jato D agua', element: 'water', effect: 'damage', value: 18, energyCost: 1, sourcePart: 'mouth', target: 'enemy', description: 'Custa 1 de energia e causa 18 de dano a um inimigo.', copiesPerPart: 3 },
  { id: 'agua-laminas', name: 'Laminas Aquaticas', element: 'water', effect: 'damage', value: 36, energyCost: 4, sourcePart: 'tail', target: 'enemy', description: 'Custa 4 de energia e causa 36 de dano a um inimigo.', copiesPerPart: 3 },
  { id: 'agua-barragem', name: 'Barragem', element: 'water', effect: 'shield', value: 20, energyCost: 2, sourcePart: 'back', target: 'self', description: 'Custa 2 de energia e concede 20 de escudo por 2 ciclos.', copiesPerPart: 3 },
  { id: 'agua-cura-marinha', name: 'Corrente Curativa', element: 'water', effect: 'heal', value: 18, energyCost: 3, sourcePart: 'horn', target: 'ally', description: 'Custa 3 de energia e recupera 18 de vida de um aliado.', copiesPerPart: 3 },

  { id: 'planta-enraizar', name: 'Enraizar', element: 'plant', effect: 'damage', value: 20, energyCost: 2, sourcePart: 'mouth', target: 'enemy', description: 'Custa 2 de energia e causa 20 de dano a um inimigo.', copiesPerPart: 3 },
  { id: 'planta-espinho', name: 'Espinho', element: 'plant', effect: 'poison', value: 5, energyCost: 2, sourcePart: 'tail', target: 'enemy', description: 'Custa 2 de energia e aplica veneno de 5 de dano por turno durante 3 turnos.', copiesPerPart: 3 },
  { id: 'planta-casca', name: 'Casca Protetora', element: 'plant', effect: 'shield', value: 24, energyCost: 4, sourcePart: 'back', target: 'self', description: 'Custa 4 de energia e concede 24 de escudo com protecao reativa de 1 ciclo.', copiesPerPart: 3 },
  { id: 'planta-limpeza', name: 'Limpeza Verde', element: 'plant', effect: 'cleanse', value: 2, energyCost: 5, sourcePart: 'horn', target: 'ally', cleanseMode: 'SINGLE_FIFO_2', description: 'Custa 5 de energia e remove ate 2 debuffs FIFO de um aliado.', copiesPerPart: 3 },

  { id: 'sombra-sussurro', name: 'Sussurro Sombrio', element: 'shadow', effect: 'damage', value: 22, energyCost: 2, sourcePart: 'mouth', target: 'enemy', description: 'Custa 2 de energia e causa 22 de dano a um inimigo.', copiesPerPart: 3 },
  { id: 'sombra-furtividade', name: 'Furtividade', element: 'shadow', effect: 'buff', value: 10, energyCost: 3, sourcePart: 'tail', target: 'self', description: 'Custa 3 de energia e aumenta o ataque em 10.', copiesPerPart: 3 },
  { id: 'sombra-vulto', name: 'Vulto', element: 'shadow', effect: 'damage', value: 44, energyCost: 5, sourcePart: 'back', target: 'enemy', description: 'Custa 5 de energia e causa 44 de dano a um inimigo.', copiesPerPart: 3 },
  { id: 'sombra-limite', name: 'Limite Sombrio', element: 'shadow', effect: 'cleanse', value: 1, energyCost: 6, sourcePart: 'horn', target: 'area', cleanseMode: 'AREA_1', description: 'Custa 6 de energia e remove 1 debuff FIFO de cada aliado.', copiesPerPart: 3 },

  { id: 'fogo-chama', name: 'Chama', element: 'fire', effect: 'damage', value: 18, energyCost: 1, sourcePart: 'mouth', target: 'enemy', description: 'Custa 1 de energia e causa 18 de dano a um inimigo.', copiesPerPart: 3 },
  { id: 'fogo-brasa', name: 'Rajada de Brasa', element: 'fire', effect: 'damage', value: 50, energyCost: 6, sourcePart: 'tail', target: 'enemy', description: 'Custa 6 de energia e causa 50 de dano a um inimigo.', copiesPerPart: 3 },
  { id: 'fogo-escudo', name: 'Escudo de Cinzas', element: 'fire', effect: 'shield', value: 20, energyCost: 3, sourcePart: 'back', target: 'self', description: 'Custa 3 de energia e concede 20 de escudo por 2 ciclos.', copiesPerPart: 3 },
  { id: 'fogo-impacto', name: 'Impacto Abrasador', element: 'fire', effect: 'stun', value: 1, energyCost: 5, sourcePart: 'horn', target: 'enemy', description: 'Custa 5 de energia e aplica 1 efeito de Stun ao alvo.', copiesPerPart: 3 },
]
