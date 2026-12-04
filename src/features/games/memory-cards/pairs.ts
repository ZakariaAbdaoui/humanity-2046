import { CATALOGUE } from '../../../data/catalogue'
import type { MemoryPairInput } from '../engine/GameEngine'

/** Six photo pairs — both cards in a pair show the same museum image. */
export function buildMemoryPairs(): MemoryPairInput[] {
  return CATALOGUE.slice(0, 6).map((e) => ({
    pairId: e.id,
    imageSrc: e.image,
    label: e.title,
    hint: `Photo pair for ${e.classification} exhibit from ${e.year}.`,
  }))
}
