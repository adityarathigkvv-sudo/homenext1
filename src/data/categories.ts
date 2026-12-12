import type { ServiceCategoryId } from '../types/homenext';

export interface CategoryDefinition {
  id: ServiceCategoryId;
  shortTitle: string;
  tagline: string;
  image?: string;
  keyQuestions: string[];
  safetyWatchouts: string[];
  costDrivers: Array<{
    component: string;
    description: string;
    questionToAsk: string;
  }>;
  starterChecklist: Array<{
    phase: 'Before Service' | 'Before Approving Work' | 'After Service';
    label: string;
  }>;
}

export const SERVICE_CATEGORIES: CategoryDefinition[] = [
  {
    id: 'AC Repair & Servicing',
    shortTitle: 'AC & Cooling',
    tagline: 'Weak cooling, water dripping, odd noises, or seasonal filter care.',
    image: '/src/assets/images/category_ac_climate_1797012636094.jpg',
    keyQuestions: [
      'Is your AC blowing room-temperature air, cooling weakly, or tripping power?',
      'When was the last filter cleaning or seasonal servicing done?',
      'Do you notice water dripping indoors, ice on coils, or unusual rattling?'
    ],
    safetyWatchouts: [
      'Burning smell, visible sparks, or tripping main breaker around the indoor/outdoor unit',
      'Refrigerant hiss with strong chemical odour in an enclosed room'
    ],
    costDrivers: [
      { component: 'Inspection', description: 'Visit and diagnostic pressure/airflow check', questionToAsk: 'Is inspection waived if I proceed with servicing?' },
      { component: 'Labour', description: 'Coil jet wash, drain flush, or component replacement work', questionToAsk: 'What exact scope is included in standard servicing?' },
      { component: 'Parts', description: 'Capacitor, fan motor, PCB, or valve if faulty', questionToAsk: 'Are spare parts genuine OEM and covered by a written warranty?' },
      { component: 'Materials', description: 'Refrigerant top-up/refill only after leak check', questionToAsk: 'Will you locate and seal any leak before adding refrigerant?' },
      { component: 'Additional charges', description: 'Outdoor unit scaffolding, core drilling, or extra copper piping', questionToAsk: 'Are high-reach or piping charges quoted upfront?' },
      { component: 'Taxes', description: 'Applicable GST/VAT on labour and parts', questionToAsk: 'Is the quoted amount inclusive or exclusive of taxes?' }
    ],
    starterChecklist: [
      { phase: 'Before Service', label: 'Note when the cooling issue started and whether airflow feels weak' },
      { phase: 'Before Service', label: 'Record unusual noises, dripping water, or error codes on the display' },
      { phase: 'Before Service', label: 'Check previous servicing dates or refrigerant work in My History' },
      { phase: 'Before Approving Work', label: 'Ask for the root diagnosis before approving gas refill or part swaps' },
      { phase: 'Before Approving Work', label: 'Confirm the exact scope and request an itemised cost breakdown' },
      { phase: 'Before Approving Work', label: 'Confirm warranty duration on parts replaced and workmanship' }
    ]
  },
  {
    id: 'Plumbing',
    shortTitle: 'Plumbing',
    tagline: 'Leaking taps, slow drains, low pressure, or concealed pipe dampness.',
    image: '/src/assets/images/category_plumbing_kitchen_1797012635850.jpg',
    keyQuestions: [
      'Is the leak active and continuous, or only when a specific tap or appliance runs?',
      'Where is the moisture or blockage located (sink trap, bathroom drain, wall)?',
      'Do you know where the local shut-off valve for this line is?'
    ],
    safetyWatchouts: [
      'Serious water leakage near electrical sockets, distribution boards, or ceiling lights',
      'Burst pressurized pipe or hot-water geyser valve discharge'
    ],
    costDrivers: [
      { component: 'Inspection', description: 'Leak tracing or pressure check', questionToAsk: 'Does inspection include non-invasive moisture checking?' },
      { component: 'Labour', description: 'Fixture replacement, trap cleaning, or pipe joint repair', questionToAsk: 'Is labour priced per fixture or hourly?' },
      { component: 'Parts', description: 'Cartridge, angle valve, flush mechanism, or P-trap', questionToAsk: 'Can I supply my own replacement tap/valve?' },
      { component: 'Materials', description: 'PTFE tape, silicone sealant, solvent cement, washers', questionToAsk: 'Are basic consumables included in labour?' },
      { component: 'Additional charges', description: 'Tile cutting, masonry resealing, or emergency callout', questionToAsk: 'Who handles tile/grout restoration if wall access is needed?' },
      { component: 'Taxes', description: 'Applicable service taxes', questionToAsk: 'Will I receive an itemised invoice?' }
    ],
    starterChecklist: [
      { phase: 'Before Service', label: 'Locate the nearest angle valve or main water shut-off valve' },
      { phase: 'Before Service', label: 'Clear items from under the sink or around the bathroom fixture' },
      { phase: 'Before Approving Work', label: 'Verify whether a washer/cartridge fix works before replacing the whole fixture' },
      { phase: 'Before Approving Work', label: 'Confirm itemised parts vs labour cost and seal warranty' }
    ]
  },
  {
    id: 'Electrical',
    shortTitle: 'Electrical',
    tagline: 'Tripping breakers, flickering lights, faulty sockets, or inverter checks.',
    image: '/src/assets/images/category_electrical_care_1797012636884.jpg',
    keyQuestions: [
      'Does the MCB/RCD trip immediately when switched on, or only when a heavy appliance runs?',
      'Is there any warm faceplate, crackling sound, or scorch mark?',
      'Does the issue affect one room or the whole home?'
    ],
    safetyWatchouts: [
      'Sparks, smoke, burning plastic smell, exposed live wires, or hot switchboards',
      'Electric shock or tingling sensation from appliances or damp walls'
    ],
    costDrivers: [
      { component: 'Inspection', description: 'Fault isolation and load/earthing check', questionToAsk: 'Is fault-finding included in the visit fee?' },
      { component: 'Labour', description: 'Switch/socket replacement, MCB upgrade, or wiring repair', questionToAsk: 'Are you licensed/qualified for residential mains work?' },
      { component: 'Parts', description: 'Modular switch, socket, MCB, RCCB, or dimmer', questionToAsk: 'What brand and amp rating is being installed?' },
      { component: 'Materials', description: 'Insulated copper wire, ferrules, conduit clips', questionToAsk: 'Is wiring gauge matched to the appliance load?' },
      { component: 'Additional charges', description: 'Concealed chasing or plaster patching', questionToAsk: 'Are wall repair costs separate?' },
      { component: 'Taxes', description: 'Applicable taxes on bill', questionToAsk: 'Confirm final total including taxes.' }
    ],
    starterChecklist: [
      { phase: 'Before Service', label: 'Do NOT touch exposed wires or wet switchboards; switch off the circuit MCB if safe' },
      { phase: 'Before Service', label: 'Note which appliances were running when the fault occurred' },
      { phase: 'Before Approving Work', label: 'Confirm the cause (overload vs short circuit vs faulty appliance)' },
      { phase: 'Before Approving Work', label: 'Verify rated amp capacity and brand of replacement MCB/socket' }
    ]
  },
  {
    id: 'Home Cleaning',
    shortTitle: 'Home Cleaning',
    tagline: 'Deep room cleaning, sofa/upholstery care, or move-in preparation.',
    keyQuestions: [
      'Are you planning routine upkeep or a deep clean (cupboards, windows, upholstery)?',
      'Which surfaces need special care (marble, hardwood, matte paint)?',
      'Do you already have cleaning supplies you prefer used?'
    ],
    safetyWatchouts: [
      'Never mix bleach with ammonia, vinegar, or acid-based descalers (toxic fumes)',
      'Acidic cleaners can permanently etch marble, terrazzo, and natural stone'
    ],
    costDrivers: [
      { component: 'Inspection', description: 'Walkthrough or area size confirmation', questionToAsk: 'How is home size (sq ft / rooms) measured?' },
      { component: 'Labour', description: 'Team size and hours estimated', questionToAsk: 'How many cleaners and how many hours are planned?' },
      { component: 'Materials', description: 'Surface-safe detergents, microfiber cloths, machine pads', questionToAsk: 'Can they use my own stone-safe products?' },
      { component: 'Additional charges', description: 'Exterior glass, balcony scrubbing, or appliance interiors', questionToAsk: 'Which areas cost extra outside the base scope?' },
      { component: 'Taxes', description: 'Applicable taxes', questionToAsk: 'Confirm tax-inclusive total.' }
    ],
    starterChecklist: [
      { phase: 'Before Service', label: 'Check which surface-safe cleaners you already own in My Services' },
      { phase: 'Before Service', label: 'Put away fragile decor, documents, and valuables' },
      { phase: 'Before Approving Work', label: 'Confirm stone/wood-safe solutions (zero harsh acids on marble)' },
      { phase: 'After Service', label: 'Inspect corners, glass streaks, and dry floors before sign-off' }
    ]
  },
  {
    id: 'Bathroom Cleaning',
    shortTitle: 'Bathroom Cleaning',
    tagline: 'Hard-water scale removal, grout care, exhaust fan, and chrome shine.',
    keyQuestions: [
      'Is the main concern hard-water scaling on glass/taps or grout staining?',
      'Are your tiles/counters ceramic, vitrified, or natural stone like marble?',
      'Do you want existing household cleaners checked before buying more?'
    ],
    safetyWatchouts: [
      'Severe chemical fume buildup in windowless bathrooms — ventilate and never mix cleaners',
      'Corrosive acid cleaners damage chrome plating and natural stone'
    ],
    costDrivers: [
      { component: 'Labour', description: 'Per-bathroom scrubbing and descaling time', questionToAsk: 'Does the quote cover ceiling, exhaust fan, and glass partition?' },
      { component: 'Materials', description: 'Non-corrosive descaler, grout brush, disinfectants', questionToAsk: 'Are chrome-safe and stone-safe agents used?' },
      { component: 'Additional charges', description: 'Balcony/utility washroom or heavy stain restoration', questionToAsk: 'Is hard-water glass polishing an add-on?' },
      { component: 'Taxes', description: 'Applicable taxes', questionToAsk: 'Confirm total per bathroom.' }
    ],
    starterChecklist: [
      { phase: 'Before Service', label: 'Identify whether tiles/vanity are ceramic or natural stone' },
      { phase: 'Before Service', label: 'List cleaning sprays you already own to avoid duplicate buys' },
      { phase: 'Before Approving Work', label: 'Ensure exhaust fan stays on and chemicals are never mixed' }
    ]
  },
  {
    id: 'Kitchen Cleaning',
    shortTitle: 'Kitchen Cleaning',
    tagline: 'Chimney filter degreasing, hob care, cabinet fronts, and sink hygiene.',
    keyQuestions: [
      'Does the job include chimney baffle/mesh filter degreasing or just external surfaces?',
      'What material are your cabinets and countertop (laminate, acrylic, granite, quartz)?',
      'Are there pest or drain odour concerns around the sink?'
    ],
    safetyWatchouts: [
      'Switch off gas supply and hob/chimney power before degreasing near burners or wiring',
      'Flammable aerosol sprays near pilot flames or hot surfaces'
    ],
    costDrivers: [
      { component: 'Labour', description: 'Degreasing, cabinet wiping, appliance exterior', questionToAsk: 'Are inside cabinets and chimney filters included?' },
      { component: 'Materials', description: 'Food-safe degreaser and non-scratch pads', questionToAsk: 'Are harsh caustics avoided on acrylic/aluminium?' },
      { component: 'Additional charges', description: 'Chimney blower dismantling or inside oven/fridge', questionToAsk: 'Is chimney deep cleaning billed separately?' },
      { component: 'Taxes', description: 'Applicable taxes', questionToAsk: 'Request full itemised breakdown.' }
    ],
    starterChecklist: [
      { phase: 'Before Service', label: 'Clear dishes, open food jars, and turn off stove gas regulator' },
      { phase: 'Before Service', label: 'Check whether you already own a mild degreaser or baking soda' },
      { phase: 'Before Approving Work', label: 'Confirm cabinet finish protection and chimney power-off check' }
    ]
  },
  {
    id: 'Appliance Repair',
    shortTitle: 'Appliance Repair',
    tagline: 'Washing machine, refrigerator, microwave, or dishwasher diagnostics.',
    keyQuestions: [
      'Which appliance is affected and what exact symptom or error code appears?',
      'Is the appliance still under manufacturer or extended warranty?',
      'Did anything change right before it stopped working (power surge, move, loud thud)?'
    ],
    safetyWatchouts: [
      'Microwave high-voltage capacitors remain dangerous even unplugged — never open casing',
      'Gas hob/oven leaks, burning smell, or water pooling beneath an energized appliance'
    ],
    costDrivers: [
      { component: 'Inspection', description: 'Technician diagnostic visit', questionToAsk: 'Is inspection adjusted into final repair if approved?' },
      { component: 'Labour', description: 'Disassembly, part swap, calibration', questionToAsk: 'Does labour carry a 30–90 day repeat-issue guarantee?' },
      { component: 'Parts', description: 'Drain pump, heating element, thermostat, inlet valve, PCB', questionToAsk: 'Can I verify the part seal and warranty card?' },
      { component: 'Additional charges', description: 'Workshop pickup/drop if heavy repair needed', questionToAsk: 'Is transport included if workshop testing is required?' },
      { component: 'Taxes', description: 'Applicable taxes', questionToAsk: 'Confirm final invoice with GST/VAT.' }
    ],
    starterChecklist: [
      { phase: 'Before Service', label: 'Check model number and whether manufacturer warranty is still active' },
      { phase: 'Before Service', label: 'Photograph any blinking lights or error codes' },
      { phase: 'Before Approving Work', label: 'Ask whether repairing makes financial sense vs replacement age' },
      { phase: 'Before Approving Work', label: 'Get written quote for part + labour before work begins' }
    ]
  },
  {
    id: 'Pest Control',
    shortTitle: 'Pest Control',
    tagline: 'Cockroaches, ants, termites, bedbugs, or seasonal prevention.',
    keyQuestions: [
      'Which pest have you seen, and in which rooms is activity highest?',
      'Are there infants, pets, elderly family members, or asthma sensitivities at home?',
      'Do you prefer gel/baiting methods or targeted spray/drilling treatments?'
    ],
    safetyWatchouts: [
      'Never use unlabelled agricultural pesticides indoors',
      'Follow strict ventilation and re-entry times if chemical sprays or fumigants are used'
    ],
    costDrivers: [
      { component: 'Inspection', description: 'Infestation assessment (essential for termites)', questionToAsk: 'Is inspection free before quoting full treatment?' },
      { component: 'Labour', description: 'Gel application, perimeter spray, or termite drilling', questionToAsk: 'How many follow-up visits are included?' },
      { component: 'Materials', description: 'Approved gel baits, odourless residual chemicals', questionToAsk: 'Are active ingredients disclosed and safe for pets/kids?' },
      { component: 'Warranty / Re-visit', description: 'Free re-treatment window if pests return', questionToAsk: 'What are the exact conditions of the service warranty?' }
    ],
    starterChecklist: [
      { phase: 'Before Service', label: 'Note pet, infant, or allergy precautions needed for your household' },
      { phase: 'Before Service', label: 'Cover food, utensils, and pet bowls before treatment starts' },
      { phase: 'Before Approving Work', label: 'Ask for product safety details, re-entry wait time, and warranty terms' }
    ]
  },
  {
    id: 'Painting',
    shortTitle: 'Painting',
    tagline: 'Wall touch-ups, dampness repair, single room refresh, or full home.',
    keyQuestions: [
      'Is this a quick touch-up/single wall, or a multi-room repaint?',
      'Is there peeling paint or dampness (which requires waterproofing before repainting)?',
      'Do you already have leftover matching paint tins from earlier work?'
    ],
    safetyWatchouts: [
      'Older homes may have lead-based undercoats — avoid dry sanding without containment',
      'Ensure cross-ventilation with solvent primers or oil-based enamels'
    ],
    costDrivers: [
      { component: 'Inspection', description: 'Wall area measurement and dampness check', questionToAsk: 'Are walls checked with a moisture meter before quoting?' },
      { component: 'Labour', description: 'Scraping, putty, sanding, primer, and 2 finish coats', questionToAsk: 'How many coats of putty, primer, and paint are included?' },
      { component: 'Materials', description: 'Putty, damp-block primer, emulsion/enamel paint, masking tape', questionToAsk: 'Can I verify unopened paint cans and shade codes?' },
      { component: 'Additional charges', description: 'Furniture shifting, floor covering, post-paint cleanup', questionToAsk: 'Is masking and final cleanup included?' }
    ],
    starterChecklist: [
      { phase: 'Before Service', label: 'Check My History for previous paint brand, finish, and shade code' },
      { phase: 'Before Service', label: 'Inspect for active plumbing leaks before painting over damp patches' },
      { phase: 'Before Approving Work', label: 'Confirm number of coats, brand/grade of paint, and furniture masking' }
    ]
  },
  {
    id: 'Carpentry',
    shortTitle: 'Carpentry',
    tagline: 'Hinge alignment, swollen doors, lock fitting, or cabinet repair.',
    keyQuestions: [
      'Is the problem a loose hinge/channel, swollen wooden door, or broken lock/handle?',
      'What material is involved (solid wood, plywood, MDF, particleboard)?',
      'Do you already have spare screws, wood glue, or replacement hinges?'
    ],
    safetyWatchouts: [
      'Power saw / planer dust and sharp chisel safety; clear children and pets from work area',
      'Check for hidden electrical conduits before drilling into walls for shelves or TV mounts'
    ],
    costDrivers: [
      { component: 'Inspection', description: 'Visit and hardware sizing check', questionToAsk: 'Is visit charge adjusted into repair labour?' },
      { component: 'Labour', description: 'Planing, hinge/channel fitting, assembly, or lock install', questionToAsk: 'Is pricing per task or per hour/day?' },
      { component: 'Parts', description: 'Soft-close hinges, drawer channels, mortise locks, wall anchors', questionToAsk: 'Which hardware brand is included vs customer-supplied?' },
      { component: 'Materials', description: 'Wood adhesive, screws, edge-banding, filler', questionToAsk: 'Are fasteners and adhesives included?' }
    ],
    starterChecklist: [
      { phase: 'Before Service', label: 'Measure door thickness or photograph broken hinge/channel type' },
      { phase: 'Before Service', label: 'Check if you already own compatible screws, adhesive, or spare hinges' },
      { phase: 'Before Approving Work', label: 'Confirm wall wiring check before any drilling and agree on hardware brand' }
    ]
  },
  {
    id: 'Salon & Beauty',
    shortTitle: 'Salon & Beauty',
    tagline: 'At-home grooming, skincare prep, hygiene standards, and product checks.',
    keyQuestions: [
      'Which service are you planning (haircut, facial, waxing, grooming)?',
      'Do you have sensitive skin, allergies, or preferred personal products you want used?',
      'Are you comparing hygiene and single-use kit standards?'
    ],
    safetyWatchouts: [
      'Always patch-test hair dyes, chemical peels, or new waxes 24–48 hours prior',
      'Require sealed single-use disposables and sanitized metal tools'
    ],
    costDrivers: [
      { component: 'Labour', description: 'Base service session duration and specialist tier', questionToAsk: 'What is the exact session duration?' },
      { component: 'Materials', description: 'Single-use hygiene kit, wax/creams, serums', questionToAsk: 'Can I request my own skincare or shampoo products be used?' },
      { component: 'Additional charges', description: 'Travel fee, long-hair add-on, or late-hour surcharge', questionToAsk: 'Are travel or hair-length charges extra?' }
    ],
    starterChecklist: [
      { phase: 'Before Service', label: 'Check personal products you already own and want the stylist to use' },
      { phase: 'Before Service', label: 'Note skin allergies or recent treatments for sensitivity safety' },
      { phase: 'Before Approving Work', label: 'Confirm single-use disposable packs are opened in front of you' }
    ]
  },
  {
    id: 'Water Purifier',
    shortTitle: 'Water Purifier',
    tagline: 'RO/UV filter change, low flow, taste change, or TDS check.',
    keyQuestions: [
      'What issue are you noticing (slow flow, odd taste, indicator light, leakage)?',
      'When were the sediment/carbon filters and RO membrane last replaced?',
      'Do you know your raw water source (municipal vs borewell) or current TDS?'
    ],
    safetyWatchouts: [
      'Water leaking near the purifier power adapter or wall socket',
      'Unverified non-food-grade filters or bypassing UV lamp alarms'
    ],
    costDrivers: [
      { component: 'Inspection', description: 'TDS test, pump pressure check, leak check', questionToAsk: 'Will the technician test both input and output TDS in front of me?' },
      { component: 'Labour', description: 'Filter housing cleaning and cartridge replacement', questionToAsk: 'Is tank sanitization included in servicing?' },
      { component: 'Parts', description: 'Sediment, pre-carbon, post-carbon, RO membrane, UV lamp', questionToAsk: 'Are filters sealed OEM or compatible third-party?' },
      { component: 'Additional charges', description: 'Booster pump or SMPS adapter replacement if faulty', questionToAsk: 'Request testing proof before replacing pump/SMPS.' }
    ],
    starterChecklist: [
      { phase: 'Before Service', label: 'Check My History for last filter & membrane replacement date' },
      { phase: 'Before Service', label: 'Note any taste/odour change or indicator warning light' },
      { phase: 'Before Approving Work', label: 'Ask to test output TDS and inspect sealed filter packaging first' }
    ]
  },
  {
    id: 'Other Services',
    shortTitle: 'Other Services',
    tagline: 'Custom home tasks, moving help, waterproofing, or general repairs.',
    keyQuestions: [
      'What is happening or what task are you planning at home?',
      'Is this urgent today, or something you are researching for later?',
      'Do you have past notes, warranties, or supplies already on hand?'
    ],
    safetyWatchouts: [
      'Any gas smell, electrical hazard, structural crack, or active flood risk requires qualified professionals immediately'
    ],
    costDrivers: [
      { component: 'Inspection', description: 'On-site assessment or photo review', questionToAsk: 'Is the assessment fee credited toward the job?' },
      { component: 'Labour', description: 'Scope, crew size, and estimated hours', questionToAsk: 'Is it fixed-scope or hourly?' },
      { component: 'Materials & Parts', description: 'Customer-supplied vs contractor-supplied', questionToAsk: 'Can I provide materials I already own?' },
      { component: 'Additional charges & Taxes', description: 'Access, disposal, or tax breakdown', questionToAsk: 'Request an itemised written quote before work begins.' }
    ],
    starterChecklist: [
      { phase: 'Before Service', label: 'Write down the exact scope and take clear photos of the area' },
      { phase: 'Before Approving Work', label: 'Request itemised scope, timeline, total cost, and warranty in writing' }
    ]
  }
];

export const CATEGORY_MAP: Record<ServiceCategoryId, CategoryDefinition> = Object.fromEntries(
  SERVICE_CATEGORIES.map((cat) => [cat.id, cat])
) as Record<ServiceCategoryId, CategoryDefinition>;
