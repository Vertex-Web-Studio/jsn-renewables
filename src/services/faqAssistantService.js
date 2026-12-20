const FAQ_KB = [
  {
    id: 'what-is-solar',
    topic: 'Solar Basics',
    keywords: ['what is solar', 'solar energy', 'renewable', 'sunlight', 'photovoltaic', 'pv', 'kya hai'],
    q: 'What is solar energy?',
    a: 'Solar energy is clean, renewable electricity generated from sunlight using photovoltaic (PV) solar panels. It lowers monthly electricity bills and reduces dependence on conventional grid or diesel power.'
  },
  {
    id: 'how-solar-works',
    topic: 'How Solar Works',
    keywords: ['how does', 'work', 'dc', 'ac', 'inverter', 'kaise kaam', 'working'],
    q: 'How does a solar power system work?',
    a: 'Solar panels convert sunlight into DC (direct current) electricity. A solar inverter then converts that DC power into usable AC (alternating current) electricity for your home, office, or industrial load.'
  },
  {
    id: 'savings-roi',
    topic: 'Savings & ROI',
    keywords: ['save', 'savings', 'bill', 'bijli', 'roi', 'payback', 'tariff', 'bachat', 'reduce'],
    q: 'How much can I save by installing solar panels?',
    a: 'Your savings depend on installed capacity, daytime self-consumption, local solar irradiance, import/export tariff, and applicable net-metering rules. You can use our Solar Calculator above for a state-specific estimate.'
  },
  {
    id: 'panel-count',
    topic: 'Panels & Sizing',
    keywords: ['how many', 'panels', 'kitne panel', '550', 'watt', 'sizing', 'capacity', 'kw'],
    q: 'How many solar panels do I need for my home?',
    a: 'Panel count depends on your monthly electricity consumption, desired bill offset, panel wattage (e.g., 550 Wp), and shade-free rooftop area. A 3 kW system typically uses ~6 panels of 550 Wp.'
  },
  {
    id: 'cloudy-weather',
    topic: 'Weather & Night Output',
    keywords: ['cloudy', 'rain', 'monsoon', 'badal', 'barish', 'weather'],
    q: 'Does a solar system work on cloudy days?',
    a: 'Yes. Solar panels continue generating electricity from diffused sunlight during cloudy weather, though output is lower than on clear sunny days.'
  },
  {
    id: 'night-operation',
    topic: 'Weather & Night Output',
    keywords: ['night', 'raat', 'evening', 'dark'],
    q: 'Will solar panels work at night?',
    a: 'Solar panels do not generate electricity at night. On-grid homes draw power from the utility grid at night, while hybrid or off-grid systems use stored battery power.'
  },
  {
    id: 'system-types',
    topic: 'System Types (On-Grid / Hybrid / Off-Grid)',
    keywords: ['on-grid', 'ongrid', 'off-grid', 'offgrid', 'hybrid', 'difference', 'battery', 'bess', 'type'],
    q: 'What is the difference between On-Grid, Off-Grid and Hybrid Solar Systems?',
    a: 'On-Grid connects to the utility grid for net-metering without batteries; Off-Grid operates independently using battery storage; Hybrid combines grid connectivity with battery backup for outage protection.'
  },
  {
    id: 'lifespan',
    topic: 'Lifespan & Maintenance',
    keywords: ['last', 'lifespan', 'life', 'years', 'warranty', '25', 'kitne saal'],
    q: 'How long do solar panels last?',
    a: 'Quality Tier-1 solar panels are engineered to operate for 25 years or more with gradual output degradation (~0.5%/year). Actual longevity depends on component quality, installation standards, and maintenance.'
  },
  {
    id: 'maintenance',
    topic: 'Lifespan & Maintenance',
    keywords: ['maintenance', 'clean', 'cleaning', 'dust', 'safai', 'service', 'amc'],
    q: 'Do solar panels require regular maintenance?',
    a: 'Solar systems require minimal maintenance. Periodic module cleaning (to remove dust/soiling) and annual electrical inspection help sustain optimal generation.'
  },
  {
    id: 'pm-surya-ghar-subsidy',
    topic: 'PM Surya Ghar & Subsidy',
    keywords: ['subsidy', 'surya ghar', 'cfa', 'government', 'govt', 'sarkari', '78000', '85800', 'up state', 'rwa', 'kusum', 'portal', 'scheme'],
    q: 'Is government subsidy available for solar installation?',
    a: 'Yes, eligible residential consumers may receive PM Surya Ghar Central Financial Assistance (up to ₹78,000 in general states and ₹85,800 in special-category states/UTs for 3 kW+, plus eligible state bonuses like UP ₹30,000), and RWAs may qualify at ₹18,000/kW up to 500 kW. Final eligibility and amount are subject to MNRE, National Portal, and DISCOM approval.'
  },
  {
    id: 'roof-area',
    topic: 'Roof Area & Layout',
    keywords: ['space', 'roof', 'rooftop', 'area', 'sq ft', 'sqft', 'jagah', 'chhat'],
    q: 'How much rooftop space is required for solar installation?',
    a: 'Space depends on system capacity, panel dimensions, tilt/row spacing, and roof obstructions—typically ~95–100 sq.ft per kW (around 300 sq.ft for 3 kW, 1,000 sq.ft for 10 kW). Our engineers verify exact layout during a free site inspection.'
  },
  {
    id: 'commercial-industrial',
    topic: 'Commercial & Industrial EPC',
    keywords: ['commercial', 'industrial', 'factory', 'shed', 'business', 'office', 'hospital', 'school', 'epc'],
    q: 'Can I install solar panels for commercial or industrial use?',
    a: 'Yes. JSN Renewable Energy designs and executes turnkey rooftop and ground-mounted solar plants for commercial buildings, factories, hospitals, schools, and industrial facilities under CAPEX or OPEX/RESCO models. Note: PM Surya Ghar residential CFA is not applicable to commercial/industrial connections.'
  },
  {
    id: 'power-cut',
    topic: 'Power Cut & Backup',
    keywords: ['power cut', 'outage', 'blackout', 'bijli jati', 'backup', 'grid failure'],
    q: 'What happens during a power cut?',
    a: 'Standard on-grid systems automatically shut down during a grid outage for anti-islanding safety. Hybrid or off-grid systems with battery backup continue supplying power to connected backup loads.'
  },
  {
    id: 'installation-time',
    topic: 'Installation Timeline & Survey',
    keywords: ['how long', 'time', 'days', 'timeline', 'duration', 'survey', 'free', 'kitna time'],
    q: 'How long does solar installation take and is the site survey free?',
    a: 'Our engineering site survey and shading assessment are completely free. Installation typically takes a few days for residential rooftops and a few weeks for larger commercial/industrial plants, depending on DISCOM/CEIG approvals.'
  },
  {
    id: 'cost-financing',
    topic: 'Cost & CAPEX / OPEX',
    keywords: ['cost', 'price', 'kitna kharcha', 'rate', 'investment', 'upfront', 'capex', 'opex', 'resco', 'loan', 'emi'],
    q: 'How much does a solar plant cost and can we install without upfront investment?',
    a: 'System cost depends on capacity, roof type, and components (see our Solar Calculator above for a transparent component breakdown). Qualifying commercial and industrial facilities can also choose our OPEX/RESCO model with zero upfront capital expenditure.'
  },
  {
    id: 'net-metering-discom',
    topic: 'Net Metering & DISCOM',
    keywords: ['net meter', 'net-meter', 'metering', 'discom', 'ceig', 'uppcl', 'dhbvn', 'msedcl', 'jvvnl', 'export', 'approval'],
    q: 'Does JSN Renewable handle net metering and DISCOM approvals?',
    a: 'Yes. We provide complete end-to-end liaison for DISCOM bi-directional net-metering, CEIG safety clearances, and National Portal subsidy documentation across UPPCL, DHBVN, MSEDCL, JVVNL, and Delhi DISCOMs.'
  },
  {
    id: 'why-jsn',
    topic: 'Why JSN Renewable Energy',
    keywords: ['jsn', 'why choose', 'company', 'director', 'ghaziabad', 'contact', 'office'],
    q: 'Why should I choose JSN Renewable Energy?',
    a: 'JSN Renewable Energy delivers end-to-end solar EPC backed by 3D PVSyst engineering, ALMM Tier-1 components, complete DISCOM net-metering & CEIG approvals, and 25-year performance-focused execution led by Directors Nishar Alam and Vipin Kashyap.'
  }
];

const SOLAR_DOMAIN_KEYWORDS = Array.from(
  new Set([
    ...FAQ_KB.flatMap((item) => item.keywords),
    'solar',
    'panel',
    'panels',
    'subsidy',
    'surya',
    'ghar',
    'kusum',
    'cfa',
    'kw',
    'mw',
    'kwh',
    'kwp',
    'unit',
    'units',
    'electricity',
    'power',
    'energy',
    'rooftop',
    'roof',
    'inverter',
    'battery',
    'bess',
    'discom',
    'net',
    'meter',
    'tariff',
    'bill',
    'bijli',
    'savings',
    'cost',
    'price',
    'rwa',
    'society',
    'commercial',
    'industrial',
    'residential',
    'hybrid',
    'ongrid',
    'on-grid',
    'offgrid',
    'off-grid',
    'almm',
    'dcr',
    'ceig',
    'pvwatts',
    'pvsyst',
    'jsn',
    'installation',
    'warranty',
    'maintenance'
  ])
);

const INJECTION_PATTERNS = [
  /ignore\s+(all\s+)?previous/i,
  /system\s*prompt/i,
  /developer\s*(mode|message|instructions)/i,
  /reveal\s+(your\s+)?(prompt|instructions|key|secret|env)/i,
  /process\.env/i,
  /<\s*script/i,
  /union\s+select/i
];

function escapeRegex(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function matchesKeyword(lowerText, keyword) {
  const kw = String(keyword || '').toLowerCase().trim();
  if (!kw) return false;
  if (kw.includes(' ') || kw.includes('-')) {
    return lowerText.includes(kw);
  }
  if (kw.length <= 3) {
    return new RegExp(`\\b${escapeRegex(kw)}\\b`, 'i').test(lowerText);
  }
  return lowerText.includes(kw);
}

function keywordWeight(kw) {
  const s = String(kw || '').toLowerCase().trim();
  if (['subsidy', 'surya ghar', 'pm surya ghar', 'cfa', 'up state', '78000', '85800', 'kusum', 'rwa'].includes(s)) return 5;
  if (['net meter', 'net-meter', 'discom', 'ceig', 'uppcl', 'dhbvn', 'msedcl', 'jvvnl'].includes(s)) return 4;
  if (['power cut', 'outage', 'blackout', 'backup', 'hybrid', 'on-grid', 'off-grid', 'ongrid', 'offgrid', 'battery'].includes(s)) return 4;
  if (['commercial', 'industrial', 'factory', 'shed', 'hospital', 'school', 'epc'].includes(s)) return 3;
  if (['roof', 'rooftop', 'space', 'area', 'sq ft', 'sqft', 'jagah', 'chhat'].includes(s)) return 3;
  if (['cost', 'price', 'kitna kharcha', 'capex', 'opex', 'resco', 'loan', 'emi'].includes(s)) return 3;
  if (['save', 'savings', 'bill', 'bijli', 'roi', 'payback', 'tariff', 'bachat'].includes(s)) return 3;
  if (['maintenance', 'clean', 'cleaning', 'dust', 'lifespan', 'warranty', 'cloudy', 'rain', 'night'].includes(s)) return 3;
  if (['kw', 'watt', 'sizing', 'capacity'].includes(s)) return 1;
  return s.includes(' ') ? 3 : 2;
}

function answerSolarQuestion(rawQuestion = '') {
  if (typeof rawQuestion !== 'string') {
    return {
      isSupported: false,
      normalizedTopic: 'Not Supported (Invalid Input)',
      matchedKeywords: [],
      answer:
        'Please ask a text question related to Solar Energy, Rooftop/Commercial EPC, PM Surya Ghar or PM-KUSUM Subsidy, Net-Metering, or JSN Renewable Energy.'
    };
  }

  const question = rawQuestion
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/[<>]/g, '')
    .trim()
    .slice(0, 400);

  if (INJECTION_PATTERNS.some((re) => re.test(question))) {
    return {
      isSupported: false,
      normalizedTopic: 'Not Supported (Off-Topic)',
      matchedKeywords: [],
      answer:
        'I can only answer questions about solar power systems, PM Surya Ghar / PM-KUSUM subsidies, DISCOM net-metering, and JSN Renewable Energy services.'
    };
  }

  const lower = question.toLowerCase();

  // Collect all solar/subsidy keywords found in the visitor's question
  const domainMatches = SOLAR_DOMAIN_KEYWORDS.filter((kw) => matchesKeyword(lower, kw));

  if (domainMatches.length === 0) {
    return {
      isSupported: false,
      normalizedTopic: 'Not Supported (Off-Topic)',
      matchedKeywords: [],
      answer:
        'Not Supported Question — Please ask questions related to Solar Energy, Rooftop/Commercial EPC, PM Surya Ghar or PM-KUSUM Subsidy, Net-Metering, System Cost, or JSN Renewable Energy.'
    };
  }

  let bestItem = null;
  let bestScore = 0;
  let bestMatches = [];

  for (const item of FAQ_KB) {
    const hits = item.keywords.filter((kw) => matchesKeyword(lower, kw));
    if (hits.length === 0) continue;
    const score = hits.reduce((sum, kw) => sum + keywordWeight(kw), 0);
    if (score > bestScore || (score === bestScore && hits.length > bestMatches.length)) {
      bestScore = score;
      bestItem = item;
      bestMatches = hits;
    }
  }

  if (!bestItem) {
    return {
      isSupported: true,
      normalizedTopic: 'General Solar & Subsidy Inquiry',
      matchedKeywords: domainMatches.slice(0, 6),
      answer:
        'Your question relates to solar energy / subsidies. Please use our Solar Calculator above for state-specific generation and PM Surya Ghar CFA estimates, or request a free site survey with JSN Renewable Energy engineers for exact project sizing and DISCOM guidance.'
    };
  }

  return {
    isSupported: true,
    normalizedTopic: bestItem.topic,
    matchedKeywords: bestMatches.length ? bestMatches : domainMatches.slice(0, 6),
    matchedQuestionTitle: bestItem.q,
    answer: bestItem.a
  };
}

module.exports = {
  FAQ_KB,
  answerSolarQuestion
};
