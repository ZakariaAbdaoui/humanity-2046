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
  /** Illustration locale affichée si la photo distante ne charge pas (hors ligne). */
  imageFallback?: string
  /** Page de la photo (auteur et licence) sur Wikimedia Commons. */
  imageSourceUrl?: string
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
    image: 'https://commons.wikimedia.org/wiki/Special:FilePath/IPhone_First_Generation_%28cropped%29.jpg?width=960',
    imageFallback: '/catalogue/phone.svg',
    imageSourceUrl: 'https://commons.wikimedia.org/wiki/File:IPhone_First_Generation_%28cropped%29.jpg',
    imageAlt: 'Photo of a first-generation iPhone (2007) on a white background',
    classification: 'historical',
    problemAddressed: 'Fragmented mobile devices for calls, music, and limited web access',
    innovation: 'Integrated multi-touch smartphone platform',
    impact: 'Transformed communication, media, and software distribution worldwide',
    sources: [{ label: 'Contemporary product announcements and museum tech histories' }],
    imageAttribution: 'Photo: Carl Berkeley — CC BY-SA 2.0, via Wikimedia Commons',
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
    image: 'https://commons.wikimedia.org/wiki/Special:FilePath/CRISPR_Biotech_main_lab.jpg?width=960',
    imageFallback: '/catalogue/dna.svg',
    imageSourceUrl: 'https://commons.wikimedia.org/wiki/File:CRISPR_Biotech_main_lab.jpg',
    imageAlt: 'Photo of a molecular biology laboratory bench with glassware and a stirrer',
    classification: 'historical',
    problemAddressed: 'Difficulty of precise, accessible genome editing in research',
    innovation: 'RNA-guided nuclease editing systems',
    impact: 'Accelerated genetic research and potential therapies under regulation',
    sources: [{ label: 'Peer-reviewed CRISPR literature (2012 era)' }],
    imageAttribution: 'Photo: Crisprbiotech — CC BY-SA 4.0, via Wikimedia Commons',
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
    image: 'https://commons.wikimedia.org/wiki/Special:FilePath/COP21_2015_Paris_Le_Bourget_-_Conference_Center_-_United_nations_conference_on_climate_change.jpg?width=960',
    imageFallback: '/catalogue/earth.svg',
    imageSourceUrl: 'https://commons.wikimedia.org/wiki/File:COP21_2015_Paris_Le_Bourget_-_Conference_Center_-_United_nations_conference_on_climate_change.jpg',
    imageAlt: 'Photo of the COP21 conference site at Paris–Le Bourget, lined with flag-painted columns',
    classification: 'historical',
    problemAddressed: 'Coordinating national climate action',
    innovation: 'Flexible pledge-and-review climate governance',
    impact: 'Anchored long-term climate diplomacy and policy planning',
    sources: [{ label: 'UNFCCC Paris Agreement documentation' }],
    imageAttribution: 'Photo: Jmdigne — CC BY-SA 4.0, via Wikimedia Commons',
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
    image: 'https://commons.wikimedia.org/wiki/Special:FilePath/COVID-19_Vaccine_vial_and_syringe_-_US_Census.jpg?width=960',
    imageFallback: '/catalogue/vaccine.svg',
    imageSourceUrl: 'https://commons.wikimedia.org/wiki/File:COVID-19_Vaccine_vial_and_syringe_-_US_Census.jpg',
    imageAlt: 'Photo of gloved hands drawing a COVID-19 vaccine dose from a vial into a syringe',
    classification: 'historical',
    problemAddressed: 'Need for rapid vaccine design against emerging pathogens',
    innovation: 'Large-scale mRNA immunization platforms',
    impact: 'Reduced severe disease for many populations; exposed access inequalities',
    sources: [{ label: 'Public health authorization and clinical literature' }],
    imageAttribution: 'Photo: United States Census Bureau — Public domain, via Wikimedia Commons',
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
    image: 'https://commons.wikimedia.org/wiki/Special:FilePath/%E2%80%9CCosmic_Cliffs%E2%80%9D_in_the_Carina_Nebula_%28NIRCam_and_MIRI_Composite_Image%29_%28weic2205b%29.jpg?width=960',
    imageFallback: '/catalogue/telescope.svg',
    imageSourceUrl: 'https://commons.wikimedia.org/wiki/File:%E2%80%9CCosmic_Cliffs%E2%80%9D_in_the_Carina_Nebula_%28NIRCam_and_MIRI_Composite_Image%29_%28weic2205b%29.jpg',
    imageAlt: 'The “Cosmic Cliffs” of the Carina Nebula, one of the first images released by the James Webb Space Telescope',
    classification: 'historical',
    problemAddressed: 'Limits of prior infrared space astronomy',
    innovation: 'Large segmented cryogenic space telescope',
    impact: 'Rewrote timelines of early galaxy formation for researchers and the public',
    sources: [{ label: 'NASA/ESA/CSA JWST mission releases' }],
    imageAttribution: 'Photo: NASA, ESA, CSA, STScI — CC BY 4.0, via Wikimedia Commons',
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
    image: 'https://commons.wikimedia.org/wiki/Special:FilePath/Middelgrunden_wind_farm_2009-07-01_edit_filtered.jpg?width=960',
    imageFallback: '/catalogue/solar.svg',
    imageSourceUrl: 'https://commons.wikimedia.org/wiki/File:Middelgrunden_wind_farm_2009-07-01_edit_filtered.jpg',
    imageAlt: 'Photo of the Middelgrunden offshore wind farm near Copenhagen',
    classification: 'historical',
    problemAddressed: 'Fossil dependence in electricity systems',
    innovation: 'Scaled low-cost solar/wind deployment',
    impact: 'Shifted energy planning toward higher renewable shares',
    sources: [{ label: 'IEA and national energy statistics (early 2020s)' }],
    imageAttribution: 'Photo: Kim Hansen — CC BY-SA 3.0, via Wikimedia Commons',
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
    image: 'https://commons.wikimedia.org/wiki/Special:FilePath/BalticServers_data_center.jpg?width=960',
    imageFallback: '/catalogue/ai-future.svg',
    imageSourceUrl: 'https://commons.wikimedia.org/wiki/File:BalticServers_data_center.jpg',
    imageAlt: 'Illustrative photo: rows of servers in a data centre lit in blue',
    classification: 'speculative',
    problemAddressed: 'Opaque automated decisions in public services',
    innovation: 'Shared audit protocols and citizen review boards (fictional)',
    impact: 'Imagines accountability without claiming it already exists',
    sources: [{ label: 'Fictional exhibit — not a historical claim' }],
    imageAttribution: 'Photo: BalticServers.com — CC BY-SA 3.0, via Wikimedia Commons',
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
    image: 'https://commons.wikimedia.org/wiki/Special:FilePath/Coral_Outcrop_Flynn_Reef.jpg?width=960',
    imageFallback: '/catalogue/reef.svg',
    imageSourceUrl: 'https://commons.wikimedia.org/wiki/File:Coral_Outcrop_Flynn_Reef.jpg',
    imageAlt: 'Illustrative photo: coral outcrop on Flynn Reef, Great Barrier Reef',
    classification: 'speculative',
    problemAddressed: 'Coral bleaching under ocean warming',
    innovation: 'Linked restoration corridors (fictional program)',
    impact: 'Story prompt for biodiversity stewardship',
    sources: [{ label: 'Fictional exhibit — not a historical claim' }],
    imageAttribution: 'Photo: Toby Hudson — CC BY-SA 3.0, via Wikimedia Commons',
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
    image: 'https://commons.wikimedia.org/wiki/Special:FilePath/Lakota_Middle_School_01.jpg?width=960',
    imageFallback: '/catalogue/school.svg',
    imageSourceUrl: 'https://commons.wikimedia.org/wiki/File:Lakota_Middle_School_01.jpg',
    imageAlt: 'Illustrative photo: a modern low-energy school building surrounded by trees',
    classification: 'speculative',
    problemAddressed: 'Uneven climate literacy and adaptation skills',
    innovation: 'Distributed community campuses (fictional)',
    impact: 'Invites visitors to invent educational futures',
    sources: [{ label: 'Fictional exhibit — not a historical claim' }],
    imageAttribution: 'Photo: Architectsea — CC BY-SA 3.0, via Wikimedia Commons',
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
    image: 'https://commons.wikimedia.org/wiki/Special:FilePath/CarGoTram_in_Dresden_-_Pirnaischer_Platz_Dresden.jpg?width=960',
    imageFallback: '/catalogue/city.svg',
    imageSourceUrl: 'https://commons.wikimedia.org/wiki/File:CarGoTram_in_Dresden_-_Pirnaischer_Platz_Dresden.jpg',
    imageAlt: 'Illustrative photo: the CarGoTram freight tram running through central Dresden',
    classification: 'speculative',
    problemAddressed: 'Noise, congestion, and freight pollution',
    innovation: 'Silent micro-logistics layers (fictional)',
    impact: 'Design prompt for healthier cities',
    sources: [{ label: 'Fictional exhibit — not a historical claim' }],
    imageAttribution: 'Photo: Lupus in Saxonia — CC BY-SA 4.0, via Wikimedia Commons',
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
    image: 'https://commons.wikimedia.org/wiki/Special:FilePath/Child_hand_are_holding_black_garden_soil_in_closeup.jpg?width=960',
    imageFallback: '/catalogue/soil.svg',
    imageSourceUrl: 'https://commons.wikimedia.org/wiki/File:Child_hand_are_holding_black_garden_soil_in_closeup.jpg',
    imageAlt: 'Illustrative photo: a hand letting dark garden soil fall over plants',
    classification: 'speculative',
    problemAddressed: 'Soil degradation and biodiversity loss',
    innovation: 'Living microbiome archives (fictional)',
    impact: 'Connects agriculture to long-term stewardship stories',
    sources: [{ label: 'Fictional exhibit — not a historical claim' }],
    imageAttribution: 'Photo: Shixart1985 — CC BY 2.0, via Wikimedia Commons',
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
