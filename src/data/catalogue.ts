export type ExhibitClassification = 'historical' | 'speculative'

export type Exhibit = {
  id: string
  title: string
  year: number
  category: string
  shortDescription: string
  detailedDescription: string
  image: string
  imageAlt: string
  classification: ExhibitClassification
  problemAddressed: string
  innovation: string
  impact: string
  sources: Array<{ label: string; url?: string }>
  imageAttribution: string
  tags: string[]
}

export const CATEGORIES = [
  'Artificial intelligence and robotics',
  'Medicine and healthcare',
  'Climate and environmental protection',
  'Renewable energy',
  'Space exploration',
  'Communication and digital technology',
  'Transportation and smart cities',
  'Education and social progress',
  'Scientific discoveries',
  'Sustainable agriculture',
] as const

/**
 * Built-in catalogue. Speculative entries are explicitly labeled and must never
 * be presented as established historical fact.
 */
export const CATALOGUE: Exhibit[] = [
  {
    id: 'iphone-2007',
    title: 'The multi-touch smartphone goes mainstream',
    year: 2007,
    category: 'Communication and digital technology',
    shortDescription: 'A pocket computer with capacitive multi-touch reshaped daily communication.',
    detailedDescription:
      'In 2007, Apple introduced the iPhone, combining a capacitive multi-touch display, mobile internet, and an app-centric interaction model. It accelerated the shift from feature phones to smartphones and influenced how billions of people access information.',
    image: '/catalogue/phone.svg',
    imageAlt: 'Stylized illustration of an early smartphone silhouette',
    classification: 'historical',
    problemAddressed: 'Fragmented mobile devices for calls, music, and limited web access',
    innovation: 'Integrated multi-touch smartphone platform',
    impact: 'Transformed communication, media, and software distribution worldwide',
    sources: [{ label: 'Contemporary product announcements and museum tech histories' }],
    imageAttribution: 'Original illustration (HUMANITY 2046)',
    tags: ['smartphone', 'mobile', '2000s'],
  },
  {
    id: 'crispr-2012',
    title: 'CRISPR-Cas9 gene editing toolkit',
    year: 2012,
    category: 'Scientific discoveries',
    shortDescription: 'A programmable gene-editing method opened new biomedical research paths.',
    detailedDescription:
      'Research published around 2012 demonstrated that CRISPR-Cas9 could be programmed to cut DNA at chosen locations. The technique became a foundational tool in genetics research, with careful ethical debate accompanying clinical ambitions.',
    image: '/catalogue/dna.svg',
    imageAlt: 'Abstract DNA helix illustration',
    classification: 'historical',
    problemAddressed: 'Difficulty of precise, accessible genome editing in research',
    innovation: 'RNA-guided nuclease editing systems',
    impact: 'Accelerated genetic research and potential therapies under regulation',
    sources: [{ label: 'Peer-reviewed CRISPR literature (2012 era)' }],
    imageAttribution: 'Original illustration (HUMANITY 2046)',
    tags: ['biology', 'medicine', 'research'],
  },
  {
    id: 'paris-agreement-2015',
    title: 'Paris Agreement on climate',
    year: 2015,
    category: 'Climate and environmental protection',
    shortDescription: 'Near-universal climate accord set a shared warming-limit framework.',
    detailedDescription:
      'The Paris Agreement (2015) established a global framework for limiting warming, with nationally determined contributions. It did not solve emissions alone, but created a durable diplomatic structure for climate cooperation.',
    image: '/catalogue/earth.svg',
    imageAlt: 'Stylized Earth with climate motif',
    classification: 'historical',
    problemAddressed: 'Coordinating national climate action',
    innovation: 'Flexible pledge-and-review climate governance',
    impact: 'Anchored long-term climate diplomacy and policy planning',
    sources: [{ label: 'UNFCCC Paris Agreement documentation' }],
    imageAttribution: 'Original illustration (HUMANITY 2046)',
    tags: ['climate', 'diplomacy'],
  },
  {
    id: 'mrna-vaccines-2020',
    title: 'mRNA vaccines at pandemic scale',
    year: 2020,
    category: 'Medicine and healthcare',
    shortDescription: 'mRNA vaccine platforms were deployed rapidly during COVID-19.',
    detailedDescription:
      'In 2020–2021, mRNA vaccine platforms were authorized and distributed at unprecedented speed against COVID-19, building on decades of prior research. The episode highlighted both scientific readiness and global equity challenges.',
    image: '/catalogue/vaccine.svg',
    imageAlt: 'Simplified vaccine vial illustration',
    classification: 'historical',
    problemAddressed: 'Need for rapid vaccine design against emerging pathogens',
    innovation: 'Large-scale mRNA immunization platforms',
    impact: 'Reduced severe disease for many populations; exposed access inequalities',
    sources: [{ label: 'Public health authorization and clinical literature' }],
    imageAttribution: 'Original illustration (HUMANITY 2046)',
    tags: ['health', 'pandemic', 'biotech'],
  },
  {
    id: 'jwst-2022',
    title: 'James Webb Space Telescope first images',
    year: 2022,
    category: 'Space exploration',
    shortDescription: 'Infrared observatory delivered deep-universe imagery after launch.',
    detailedDescription:
      'JWST, launched in 2021, released landmark early images in 2022. Its infrared instruments enable study of early galaxies, exoplanet atmospheres, and stellar nurseries with unprecedented clarity.',
    image: '/catalogue/telescope.svg',
    imageAlt: 'Stylized space telescope illustration',
    classification: 'historical',
    problemAddressed: 'Limits of prior infrared space astronomy',
    innovation: 'Large segmented cryogenic space telescope',
    impact: 'Rewrote timelines of early galaxy formation for researchers and the public',
    sources: [{ label: 'NASA/ESA/CSA JWST mission releases' }],
    imageAttribution: 'Original illustration (HUMANITY 2046)',
    tags: ['space', 'astronomy'],
  },
  {
    id: 'renewables-surge-2023',
    title: 'Record renewable electricity additions',
    year: 2023,
    category: 'Renewable energy',
    shortDescription: 'Global renewable capacity additions continued accelerating.',
    detailedDescription:
      'Through the early 2020s, solar and wind capacity additions repeatedly set records in many regions, driven by cost declines and policy. Challenges remain in grids, storage, and just transition.',
    image: '/catalogue/solar.svg',
    imageAlt: 'Solar panel and wind motif illustration',
    classification: 'historical',
    problemAddressed: 'Fossil dependence in electricity systems',
    innovation: 'Scaled low-cost solar/wind deployment',
    impact: 'Shifted energy planning toward higher renewable shares',
    sources: [{ label: 'IEA and national energy statistics (early 2020s)' }],
    imageAttribution: 'Original illustration (HUMANITY 2046)',
    tags: ['energy', 'climate'],
  },
  {
    id: 'civic-ai-oversight-2031',
    title: 'Civic AI oversight commons (speculative)',
    year: 2031,
    category: 'Artificial intelligence and robotics',
    shortDescription: 'Imagined public oversight layers for high-impact AI systems.',
    detailedDescription:
      'SPECULATIVE FUTURE: In this imagined 2031 scenario, cities experiment with transparent audit commons where independent reviewers inspect high-impact AI systems used in public services. This is fiction for educational discussion, not a documented historical event.',
    image: '/catalogue/ai-future.svg',
    imageAlt: 'Abstract network of civic oversight nodes',
    classification: 'speculative',
    problemAddressed: 'Opaque automated decisions in public services',
    innovation: 'Shared audit protocols and citizen review boards (fictional)',
    impact: 'Imagines accountability without claiming it already exists',
    sources: [{ label: 'Fictional exhibit — not a historical claim' }],
    imageAttribution: 'Original illustration (HUMANITY 2046)',
    tags: ['ai', 'governance', 'future'],
  },
  {
    id: 'reef-restoration-2034',
    title: 'Assisted reef recovery corridors (speculative)',
    year: 2034,
    category: 'Climate and environmental protection',
    shortDescription: 'Imagined heat-tolerant coral corridors linking damaged reefs.',
    detailedDescription:
      'SPECULATIVE FUTURE: This exhibit imagines 2034 programs that combine selective breeding, local stewardship, and marine protected corridors to help reefs recover after bleaching. Presented as a hopeful scenario, not established fact.',
    image: '/catalogue/reef.svg',
    imageAlt: 'Colorful coral reef illustration',
    classification: 'speculative',
    problemAddressed: 'Coral bleaching under ocean warming',
    innovation: 'Linked restoration corridors (fictional program)',
    impact: 'Story prompt for biodiversity stewardship',
    sources: [{ label: 'Fictional exhibit — not a historical claim' }],
    imageAttribution: 'Original illustration (HUMANITY 2046)',
    tags: ['ocean', 'biodiversity', 'future'],
  },
  {
    id: 'open-climate-schools-2038',
    title: 'Open climate schools network (speculative)',
    year: 2038,
    category: 'Education and social progress',
    shortDescription: 'Imagined peer-taught climate literacy campuses worldwide.',
    detailedDescription:
      'SPECULATIVE FUTURE: A fictional 2038 network of open climate schools where communities teach adaptation skills, local ecology, and cooperative design. Educational speculation only.',
    image: '/catalogue/school.svg',
    imageAlt: 'Open-air learning pavilion illustration',
    classification: 'speculative',
    problemAddressed: 'Uneven climate literacy and adaptation skills',
    innovation: 'Distributed community campuses (fictional)',
    impact: 'Invites visitors to invent educational futures',
    sources: [{ label: 'Fictional exhibit — not a historical claim' }],
    imageAttribution: 'Original illustration (HUMANITY 2046)',
    tags: ['education', 'climate', 'future'],
  },
  {
    id: 'quiet-cities-2042',
    title: 'Quiet logistics cities (speculative)',
    year: 2042,
    category: 'Transportation and smart cities',
    shortDescription: 'Imagined urban freight shifted to silent night micro-rails.',
    detailedDescription:
      'SPECULATIVE FUTURE: In this 2042 vignette, dense cities move most freight to underground micro-rails and quiet electric pods, reclaiming streets for walking. Speculative urban design, not a documented achievement.',
    image: '/catalogue/city.svg',
    imageAlt: 'Quiet city street with soft lighting',
    classification: 'speculative',
    problemAddressed: 'Noise, congestion, and freight pollution',
    innovation: 'Silent micro-logistics layers (fictional)',
    impact: 'Design prompt for healthier cities',
    sources: [{ label: 'Fictional exhibit — not a historical claim' }],
    imageAttribution: 'Original illustration (HUMANITY 2046)',
    tags: ['cities', 'transport', 'future'],
  },
  {
    id: 'soil-memory-banks-2046',
    title: 'Living soil memory banks (speculative)',
    year: 2046,
    category: 'Sustainable agriculture',
    shortDescription: 'Imagined regional banks preserving living soil microbiomes.',
    detailedDescription:
      'SPECULATIVE FUTURE: The year 2046 exhibit imagines regional “soil memory banks” that preserve and share living microbiomes for regenerative agriculture. Clearly fictional; inspired by real soil-health research directions.',
    image: '/catalogue/soil.svg',
    imageAlt: 'Cross-section of living soil with roots',
    classification: 'speculative',
    problemAddressed: 'Soil degradation and biodiversity loss',
    innovation: 'Living microbiome archives (fictional)',
    impact: 'Connects agriculture to long-term stewardship stories',
    sources: [{ label: 'Fictional exhibit — not a historical claim' }],
    imageAttribution: 'Original illustration (HUMANITY 2046)',
    tags: ['agriculture', 'soil', 'future'],
  },
]

export function filterCatalogue(opts: {
  yearFrom?: number
  yearTo?: number
  category?: string
  classification?: ExhibitClassification | 'all'
  query?: string
}): Exhibit[] {
  const q = opts.query?.trim().toLowerCase()
  return CATALOGUE.filter((e) => {
    if (opts.yearFrom != null && e.year < opts.yearFrom) return false
    if (opts.yearTo != null && e.year > opts.yearTo) return false
    if (opts.category && e.category !== opts.category) return false
    if (opts.classification && opts.classification !== 'all' && e.classification !== opts.classification)
      return false
    if (q) {
      const hay = `${e.title} ${e.shortDescription} ${e.tags.join(' ')}`.toLowerCase()
      if (!hay.includes(q)) return false
    }
    return true
  }).sort((a, b) => a.year - b.year)
}
