import type { CardExecutionSpec, Element } from '../engine/types.ts'

export interface StarterCard extends Omit<CardExecutionSpec, 'cardId'> {
  id: string
  name: string
  element: Element
  description: string
  copiesPerPart: number
}

export const starterCards: readonly StarterCard[] = [
  { id: 'agua-jato', name: 'Jato D agua', element: 'water', effect: 'damage', value: 30, energyCost: 2, sourcePart: 'mouth', target: 'enemy', description: 'Causa dano a um inimigo.', copiesPerPart: 3 },
  { id: 'agua-laminas', name: 'Laminas Aquaticas', element: 'water', effect: 'damage', value: 42, energyCost: 3, sourcePart: 'tail', target: 'enemy', description: 'Causa dano pesado a um inimigo.', copiesPerPart: 3 },
  { id: 'agua-barragem', name: 'Barragem', element: 'water', effect: 'shield', value: 30, energyCost: 3, sourcePart: 'back', target: 'self', description: 'Cria uma camada de escudo.', copiesPerPart: 3 },
  { id: 'agua-cura-marinha', name: 'Corrente Curativa', element: 'water', effect: 'heal', value: 25, energyCost: 3, sourcePart: 'horn', target: 'ally', description: 'Recupera vida de um aliado.', copiesPerPart: 3 },

  { id: 'planta-enraizar', name: 'Enraizar', element: 'plant', effect: 'damage', value: 24, energyCost: 2, sourcePart: 'mouth', target: 'enemy', description: 'Causa dano a um inimigo.', copiesPerPart: 3 },
  { id: 'planta-espinho', name: 'Espinho', element: 'plant', effect: 'poison', value: 10, energyCost: 2, sourcePart: 'tail', target: 'enemy', description: 'Aplica veneno ao alvo.', copiesPerPart: 3 },
  { id: 'planta-casca', name: 'Casca Protetora', element: 'plant', effect: 'shield', value: 30, energyCost: 3, sourcePart: 'back', target: 'self', description: 'Cria escudo e pode ativar protecao reativa.', copiesPerPart: 3 },
  { id: 'planta-limpeza', name: 'Limpeza Verde', element: 'plant', effect: 'cleanse', value: 1, energyCost: 3, sourcePart: 'horn', target: 'ally', cleanseMode: 'SINGLE_FIFO_2', description: 'Remove ate dois debuffs em ordem FIFO.', copiesPerPart: 3 },

  { id: 'sombra-sussurro', name: 'Sussurro Sombrio', element: 'shadow', effect: 'damage', value: 28, energyCost: 2, sourcePart: 'mouth', target: 'enemy', description: 'Causa dano a um inimigo.', copiesPerPart: 3 },
  { id: 'sombra-furtividade', name: 'Furtividade', element: 'shadow', effect: 'buff', value: 20, energyCost: 2, sourcePart: 'tail', target: 'self', description: 'Aumenta temporariamente o ataque.', copiesPerPart: 3 },
  { id: 'sombra-vulto', name: 'Vulto', element: 'shadow', effect: 'damage', value: 35, energyCost: 3, sourcePart: 'back', target: 'enemy', description: 'Causa dano em deslocamento rapido.', copiesPerPart: 3 },
  { id: 'sombra-limite', name: 'Limite Sombrio', element: 'shadow', effect: 'cleanse', value: 1, energyCost: 4, sourcePart: 'horn', target: 'area', cleanseMode: 'AREA_1', description: 'Remove um debuff em uma area aliada.', copiesPerPart: 3 },

  { id: 'fogo-chama', name: 'Chama', element: 'fire', effect: 'damage', value: 30, energyCost: 2, sourcePart: 'mouth', target: 'enemy', description: 'Causa dano a um inimigo.', copiesPerPart: 3 },
  { id: 'fogo-brasa', name: 'Rajada de Brasa', element: 'fire', effect: 'damage', value: 45, energyCost: 3, sourcePart: 'tail', target: 'enemy', description: 'Causa dano pesado a um inimigo.', copiesPerPart: 3 },
  { id: 'fogo-escudo', name: 'Escudo de Cinzas', element: 'fire', effect: 'shield', value: 25, energyCost: 3, sourcePart: 'back', target: 'self', description: 'Cria uma camada de escudo.', copiesPerPart: 3 },
  { id: 'fogo-impacto', name: 'Impacto Abrasador', element: 'fire', effect: 'stun', value: 1, energyCost: 4, sourcePart: 'horn', target: 'enemy', description: 'Pode atordoar o alvo.', copiesPerPart: 3 },
]
