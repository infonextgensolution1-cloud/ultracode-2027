// Area-specific copy for the services being pushed on Google, so each town page says something of its own.
// General advice only: add real job photos and examples per town as they are completed.
export type SuburbContent = { title: string; heading: string; body: string; send: string }

const titles: Record<string, string> = {
  painting: 'Painters',
  paving: 'Paving Contractors',
  handyman: 'Handyman',
  waterproofing: 'Waterproofing',
}

const copy: Record<string, Record<string, [heading: string, body: string]>> = {
  painting: {
    strand: ['Painting near the sea in Strand', 'Salt air is the main enemy of exterior paint in Strand. Before painting, walls need salt and chalky old paint washed off, rust on gates and burglar bars treated, and the right primer used. Skipping that step is why paint near the beachfront peels early.'],
    'somerset-west': ['House and complex painting in Somerset West', 'Homes and complexes in Somerset West often need more than a colour change: cracks filled, damp traced and trim or timber prepared. For a body corporate, we can quote the work in phases so trustees can budget block by block.'],
    'gordons-bay': ['Painting on slopes in Gordon’s Bay', 'Many homes in Gordon’s Bay sit on a slope or face wind off the sea. Gables and upper walls can need ladder or scaffold access, so tell us the number of storeys. We plan exterior coats around wind and rain.'],
  },
  paving: {
    strand: ['Paving on sandy ground in Strand', 'Sandy ground moves when the base is not compacted or contained. Good edge restraints and a compacted base keep a driveway from spreading and sinking, and correct falls stop water standing against the house.'],
    'somerset-west': ['Driveways and walkways in Somerset West', 'Tree roots and runoff are common reasons for lifted or sunken paving in established gardens. We look for the cause before re-laying, so the same patch does not move again. Complex roadways and parking bays can be done in sections to keep access open.'],
    'gordons-bay': ['Sloped driveways in Gordon’s Bay', 'On a steep stand, paving has to hold against both cars and fast-running rainwater. Drainage and solid edging matter as much as the bricks you choose.'],
  },
  handyman: {
    strand: ['Small jobs in Strand', 'Coastal homes collect small faults: rusted hinges and latches, sticking doors, loose gutters and failed sealant. Put them on one list and we handle them in one visit.'],
    'somerset-west': ['Home and rental upkeep in Somerset West', 'Moving in, handing back a rental or preparing to sell? Send one list of repairs, hanging, fitting and patching jobs, and we quote them together.'],
    'gordons-bay': ['Wind and weather repairs in Gordon’s Bay', 'Wind can loosen gutters, fascias, gates and roof trim. A check before the winter rain is cheaper than repairing water damage afterwards.'],
  },
  waterproofing: {
    strand: ['Waterproofing against salt and damp in Strand', 'Damp patches near the coast can come from the roof, hairline wall cracks or rising moisture. We find the source first, because painting over damp does not fix it.'],
    'somerset-west': ['Before the winter rain in Somerset West', 'Flat roofs, parapet walls and flashings are the usual leak points. Sealing them in the dry months gives the membrane time to cure and avoids emergency work in winter.'],
    'gordons-bay': ['Wind-driven rain in Gordon’s Bay', 'Rain driven by strong wind gets into cracks, window surrounds and roof edges that stay dry in calm weather. Tell us where water shows inside and in which weather.'],
  },
}

const send: Record<string, string> = {
  painting: 'For a quicker quote, send photos of each wall, the number of rooms or storeys, and any peeling or damp.',
  paving: 'For a quicker quote, send photos and the rough length and width of the area.',
  handyman: 'For a quicker quote, send your job list with one photo per item.',
  waterproofing: 'For a quicker quote, send photos of the damp inside and the roof or wall outside, if safe to take.',
}

export function getSuburbContent(service: string, suburb: string, suburbName: string): SuburbContent | null {
  const entry = copy[service]?.[suburb]
  if (!entry) return null
  return { title: `${titles[service]} in ${suburbName} | Free Quote`, heading: entry[0], body: entry[1], send: send[service] }
}
