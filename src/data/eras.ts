/**
 * Les quatre époques du musée — mêmes intitulés et bornes que le jeu MEMORIA
 * (games/memoria/src/data.js), pour que le site et la visite 3D se répondent.
 */
export type Era = {
  id: 1 | 2 | 3 | 4
  roman: 'I' | 'II' | 'III' | 'IV'
  from: number
  to: number
  title: string
  room: string
  summary: string
  forecast: boolean
}

export const ERAS: Era[] = [
  {
    id: 1,
    roman: 'I',
    from: 2006,
    to: 2015,
    title: "L'ère numérique",
    room: 'Salon classique',
    summary: 'Les smartphones arrivent dans toutes les poches et le monde entier se connecte.',
    forecast: false,
  },
  {
    id: 2,
    roman: 'II',
    from: 2016,
    to: 2025,
    title: "L'ère des données",
    room: 'Galerie contemporaine',
    summary: "Nos vies passent dans les applis, une pandémie confine la planète, l'IA générative apparaît.",
    forecast: false,
  },
  {
    id: 3,
    roman: 'III',
    from: 2026,
    to: 2035,
    title: "L'ère de l'IA",
    room: 'Laboratoire numérique',
    summary: 'Prévision : agents intelligents, robots compagnons et nouveaux métiers.',
    forecast: true,
  },
  {
    id: 4,
    roman: 'IV',
    from: 2036,
    to: 2046,
    title: 'Le futur vert et spatial',
    room: 'Station 2046',
    summary: 'Prévision : énergie propre, médecine régénérative et missions vers Mars.',
    forecast: true,
  },
]

export function eraForYear(year: number): Era | undefined {
  return ERAS.find((e) => year >= e.from && year <= e.to)
}

/** Libellés français des catégories (les valeurs stockées restent en anglais). */
export const CATEGORY_LABELS: Record<string, string> = {
  'Artificial intelligence and robotics': 'Intelligence artificielle & robotique',
  'Medicine and healthcare': 'Médecine & santé',
  'Climate and environmental protection': 'Climat & environnement',
  'Renewable energy': 'Énergies renouvelables',
  'Space exploration': 'Exploration spatiale',
  'Communication and digital technology': 'Communication & numérique',
  'Transportation and smart cities': 'Transports & villes intelligentes',
  'Education and social progress': 'Éducation & progrès social',
  'Scientific discoveries': 'Découvertes scientifiques',
  'Sustainable agriculture': 'Agriculture durable',
}

export const categoryLabel = (c: string) => CATEGORY_LABELS[c] ?? c
