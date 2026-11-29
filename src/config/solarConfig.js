const SOLAR_CATEGORIES = [
  {
    key: 'residential',
    label: 'Residential Rooftop Solar — PM Surya Ghar',
    eligibleForResidentialCfa: true,
    tariffPerKWh: 7.5,
    exportTariffPerKWh: 3.5,
    fixedChargeMonthly: 250,
    defaultSelfConsumptionRatio: 0.45,
    costPerKWp: 54000,
    costLargePerKWp: 49000,
    efficiencyFactor: 1.0,
    eligibilityNote:
      'Eligible residential consumers with a qualifying grid-connected residential electricity connection can explore PM Surya Ghar CFA (DCR modules & registered National Portal vendor required), subject to DISCOM and MNRE approval.'
  },
  {
    key: 'rwa',
    label: 'Housing Society & RWA Solar Solutions',
    eligibleForRwaCfa: true,
    tariffPerKWh: 8.5,
    exportTariffPerKWh: 4.0,
    fixedChargeMonthly: 1500,
    defaultSelfConsumptionRatio: 0.65,
    costPerKWp: 48000,
    costLargePerKWp: 45000,
    efficiencyFactor: 1.02,
    eligibilityNote:
      'Group Housing Societies / RWAs may qualify for common-facility CFA (including EV charging) up to 500 kW overall scheme limit at 3 kW per household, net of any existing individual residential rooftop capacity.'
  },
  {
    key: 'commercial',
    label: 'Commercial Rooftop Solar Solutions',
    eligibleForResidentialCfa: false,
    tariffPerKWh: 9.5,
    exportTariffPerKWh: 3.8,
    fixedChargeMonthly: 2500,
    defaultSelfConsumptionRatio: 0.78,
    costPerKWp: 48000,
    costLargePerKWp: 45000,
    efficiencyFactor: 1.04,
    eligibilityNote:
      'PM Surya Ghar residential subsidy is not applicable to commercial connections. Commercial entities may evaluate accelerated depreciation and net-metering/net-billing savings per state SERC regulations.'
  },
  {
    key: 'industrial',
    label: 'Industrial & Factory Shed Solar Solutions',
    eligibleForResidentialCfa: false,
    tariffPerKWh: 8.5,
    exportTariffPerKWh: 3.5,
    fixedChargeMonthly: 5000,
    defaultSelfConsumptionRatio: 0.85,
    costPerKWp: 44000,
    costLargePerKWp: 41000,
    efficiencyFactor: 1.06,
    eligibilityNote:
      'PM Surya Ghar residential subsidy is not applicable to industrial connections. Industrial plants maximize daytime self-consumption savings against high HT/LT variable energy tariffs.'
  },
  {
    key: 'hospital',
    label: 'Hospitals & Healthcare Solar Solutions',
    eligibleForResidentialCfa: false,
    tariffPerKWh: 9.0,
    exportTariffPerKWh: 3.5,
    fixedChargeMonthly: 3500,
    defaultSelfConsumptionRatio: 0.85,
    costPerKWp: 47000,
    costLargePerKWp: 44000,
    efficiencyFactor: 1.04,
    eligibilityNote:
      'PM Surya Ghar residential subsidy is not applicable to hospitals and healthcare facilities.'
  },
  {
    key: 'education',
    label: 'Educational Institutions & Schools Solar',
    eligibleForResidentialCfa: false,
    tariffPerKWh: 8.5,
    exportTariffPerKWh: 3.8,
    fixedChargeMonthly: 2000,
    defaultSelfConsumptionRatio: 0.72,
    costPerKWp: 46000,
    costLargePerKWp: 43000,
    efficiencyFactor: 1.04,
    eligibilityNote:
      'PM Surya Ghar residential subsidy is not applicable to educational institutions and schools.'
  },
  {
    key: 'government',
    label: 'Government & Institutional Solar Projects',
    eligibleForResidentialCfa: false,
    tariffPerKWh: 8.5,
    exportTariffPerKWh: 3.5,
    fixedChargeMonthly: 2500,
    defaultSelfConsumptionRatio: 0.8,
    costPerKWp: 46000,
    costLargePerKWp: 42000,
    efficiencyFactor: 1.04,
    eligibilityNote:
      'PM Surya Ghar residential subsidy is not applicable to government and institutional buildings.'
  },
  {
    key: 'kusum',
    label: 'PM-KUSUM Agricultural Solar Solutions',
    eligibleForResidentialCfa: false,
    isKusum: true,
    tariffPerKWh: 6.5,
    exportTariffPerKWh: 3.1,
    fixedChargeMonthly: 500,
    defaultSelfConsumptionRatio: 0.35,
    costPerKWp: 43000,
    costLargePerKWp: 40000,
    efficiencyFactor: 1.06,
    eligibilityNote:
      'PM-KUSUM is a separate agricultural solar scheme; PM Surya Ghar residential CFA does not apply. Applicable benefits depend on the specific component (A/B/C), DISCOM PPA, and official MNRE guidelines.'
  }
];

// Official MNRE Special Category States & UTs (North Eastern, Hilly States/UTs & Islands)
const SPECIAL_CATEGORY_STATES = [
  'Arunachal Pradesh',
  'Assam',
  'Himachal Pradesh',
  'Jammu & Kashmir',
  'Ladakh',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Sikkim',
  'Tripura',
  'Uttarakhand',
  'Andaman & Nicobar Islands',
  'Lakshadweep'
];

const GENERAL_STATES = [
  'Andhra Pradesh',
  'Bihar',
  'Chandigarh',
  'Chhattisgarh',
  'Dadra & Nagar Haveli and Daman & Diu',
  'Delhi',
  'Goa',
  'Gujarat',
  'Haryana',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Madhya Pradesh',
  'Maharashtra',
  'Odisha',
  'Puducherry',
  'Punjab',
  'Rajasthan',
  'Tamil Nadu',
  'Telangana',
  'Uttar Pradesh',
  'West Bengal'
];

// 12-month seasonal solar distribution profiles (sum = 12.0, applied around state annual PSH)
const SEASONAL_PROFILES = {
  northPlains: [0.78, 0.92, 1.14, 1.22, 1.28, 1.12, 0.86, 0.88, 1.02, 1.06, 0.92, 0.80],
  aridWest: [0.85, 0.96, 1.15, 1.20, 1.24, 1.12, 0.88, 0.88, 1.02, 1.05, 0.94, 0.85],
  westCoast: [1.05, 1.12, 1.20, 1.18, 1.12, 0.68, 0.58, 0.65, 0.88, 1.06, 1.06, 1.02],
  southDeccan: [1.02, 1.10, 1.18, 1.15, 1.08, 0.86, 0.82, 0.86, 0.95, 0.98, 0.98, 1.02],
  eastNortheast: [0.86, 0.98, 1.12, 1.14, 1.06, 0.82, 0.76, 0.82, 0.92, 1.04, 0.98, 0.90],
  himalayan: [0.68, 0.82, 1.06, 1.18, 1.26, 1.18, 0.94, 0.92, 1.06, 1.12, 0.96, 0.82]
};

// Documented state/city solar resource dataset (Peak Sun Hours/day, coordinates for PVWatts, seasonal profile)
const STATE_SOLAR_RESOURCE = {
  'Rajasthan': { city: 'Jaipur / Bikaner', lat: 26.91, lon: 75.79, psh: 5.85, profile: 'aridWest' },
  'Gujarat': { city: 'Ahmedabad / Surat', lat: 23.02, lon: 72.57, psh: 5.65, profile: 'aridWest' },
  'Maharashtra': { city: 'Pune / Nagpur', lat: 18.52, lon: 73.86, psh: 5.35, profile: 'southDeccan' },
  'Madhya Pradesh': { city: 'Indore / Bhopal', lat: 23.26, lon: 77.41, psh: 5.45, profile: 'aridWest' },
  'Haryana': { city: 'Gurugram / Bhiwani', lat: 28.46, lon: 77.03, psh: 5.20, profile: 'northPlains' },
  'Delhi': { city: 'New Delhi', lat: 28.61, lon: 77.21, psh: 5.15, profile: 'northPlains' },
  'Uttar Pradesh': { city: 'Ghaziabad / Lucknow', lat: 28.67, lon: 77.45, psh: 5.05, profile: 'northPlains' },
  'Punjab': { city: 'Ludhiana / Chandigarh', lat: 30.90, lon: 75.86, psh: 5.05, profile: 'northPlains' },
  'Chandigarh': { city: 'Chandigarh', lat: 30.73, lon: 76.78, psh: 5.05, profile: 'northPlains' },
  'Tamil Nadu': { city: 'Chennai / Coimbatore', lat: 13.08, lon: 80.27, psh: 5.45, profile: 'southDeccan' },
  'Karnataka': { city: 'Bengaluru / Hubballi', lat: 12.97, lon: 77.59, psh: 5.35, profile: 'southDeccan' },
  'Telangana': { city: 'Hyderabad', lat: 17.39, lon: 78.49, psh: 5.40, profile: 'southDeccan' },
  'Andhra Pradesh': { city: 'Vijayawada / Visakhapatnam', lat: 16.51, lon: 80.65, psh: 5.45, profile: 'southDeccan' },
  'Chhattisgarh': { city: 'Raipur', lat: 21.25, lon: 81.63, psh: 5.25, profile: 'southDeccan' },
  'Odisha': { city: 'Bhubaneswar', lat: 20.30, lon: 85.82, psh: 5.05, profile: 'eastNortheast' },
  'Bihar': { city: 'Patna', lat: 25.59, lon: 85.14, psh: 4.85, profile: 'northPlains' },
  'Jharkhand': { city: 'Ranchi', lat: 23.34, lon: 85.31, psh: 5.05, profile: 'eastNortheast' },
  'West Bengal': { city: 'Kolkata', lat: 22.57, lon: 88.36, psh: 4.70, profile: 'eastNortheast' },
  'Kerala': { city: 'Kochi / Thiruvananthapuram', lat: 9.93, lon: 76.27, psh: 4.85, profile: 'westCoast' },
  'Goa': { city: 'Panaji', lat: 15.49, lon: 73.83, psh: 5.10, profile: 'westCoast' },
  'Puducherry': { city: 'Puducherry', lat: 11.94, lon: 79.81, psh: 5.40, profile: 'southDeccan' },
  'Dadra & Nagar Haveli and Daman & Diu': { city: 'Daman / Silvassa', lat: 20.40, lon: 72.83, psh: 5.35, profile: 'westCoast' },
  // Official Special-Category States & UTs
  'Ladakh': { city: 'Leh', lat: 34.15, lon: 77.58, psh: 5.95, profile: 'himalayan' },
  'Jammu & Kashmir': { city: 'Jammu / Srinagar', lat: 32.73, lon: 74.86, psh: 4.95, profile: 'himalayan' },
  'Himachal Pradesh': { city: 'Shimla / Kangra', lat: 31.10, lon: 77.17, psh: 4.90, profile: 'himalayan' },
  'Uttarakhand': { city: 'Dehradun / Haldwani', lat: 30.32, lon: 78.03, psh: 4.95, profile: 'himalayan' },
  'Assam': { city: 'Guwahati', lat: 26.14, lon: 91.74, psh: 4.35, profile: 'eastNortheast' },
  'Arunachal Pradesh': { city: 'Itanagar', lat: 27.08, lon: 93.61, psh: 4.25, profile: 'eastNortheast' },
  'Manipur': { city: 'Imphal', lat: 24.82, lon: 93.94, psh: 4.55, profile: 'eastNortheast' },
  'Meghalaya': { city: 'Shillong', lat: 25.58, lon: 91.89, psh: 4.30, profile: 'eastNortheast' },
  'Mizoram': { city: 'Aizawl', lat: 23.73, lon: 92.72, psh: 4.50, profile: 'eastNortheast' },
  'Nagaland': { city: 'Kohima', lat: 25.67, lon: 94.11, psh: 4.40, profile: 'eastNortheast' },
  'Sikkim': { city: 'Gangtok', lat: 27.33, lon: 88.61, psh: 4.15, profile: 'himalayan' },
  'Tripura': { city: 'Agartala', lat: 23.83, lon: 91.29, psh: 4.55, profile: 'eastNortheast' },
  'Andaman & Nicobar Islands': { city: 'Sri Vijaya Puram', lat: 11.62, lon: 92.73, psh: 4.80, profile: 'westCoast' },
  'Lakshadweep': { city: 'Kavaratti', lat: 10.57, lon: 72.64, psh: 5.20, profile: 'westCoast' }
};

const DEFAULT_SOLAR_CONFIG = {
  // Panel & Layout Specifications (550 Wp Mono-PERC / TOPCon reference)
  panelWattageWp: 550,
  panelLengthM: 2.278,
  panelWidthM: 1.134,
  rowSpacingFactor: 1.45,
  sqFtPerKw: 95,
  // System Losses & Inverter Efficiency (NREL PVWatts aligned)
  losses: {
    inverterEfficiency: 0.975,
    temperatureLoss: 0.06,
    soilingDustLoss: 0.04,
    shadingLoss: 0.02,
    wiringLoss: 0.02,
    mismatchLoss: 0.015,
    availabilityLoss: 0.01
  },
  // Configurable Component Cost Breakdown (share of base EPC cost + battery)
  costBreakdownShares: {
    modules: 0.44,
    inverter: 0.14,
    mountingStructure: 0.10,
    cables: 0.06,
    protectionDevices: 0.05,
    earthingLightning: 0.04,
    installationCommissioning: 0.12,
    netMeterOther: 0.05
  },
  batteryCostPerKw: 18000,
  annualOmCostPerKw: 600,
  tariffInflationRate: 0.045,
  annualDegradationRate: 0.005,
  // MNRE PM Surya Ghar CFA Guidelines (2024–2025)
  subsidy: {
    effectiveDate: '2024-02-13',
    disclaimer:
      'Subsidy is an indicative estimate based on published scheme guidelines. Final eligibility and amount are subject to MNRE, National Portal and DISCOM approval.',
    general: {
      tier1Rate: 30000, // First 2 kW
      tier2Rate: 18000, // Additional 2 kW to 3 kW
      maxCfa: 78000,
      rwaRatePerKw: 18000
    },
    special: {
      tier1Rate: 33000, // First 2 kW
      tier2Rate: 19800, // Additional 2 kW to 3 kW
      maxCfa: 85800,
      rwaRatePerKw: 19800
    },
    rwaMaxCapacityKw: 500,
    rwaKwPerHouse: 3,
    stateSubsidies: {
      'Uttar Pradesh': {
        perKwRate: 15000,
        maxAmount: 30000,
        label: 'UP State Subsidy'
      }
    }
  }
};

function computePerformanceRatio(losses = DEFAULT_SOLAR_CONFIG.losses) {
  const l = { ...DEFAULT_SOLAR_CONFIG.losses, ...(losses || {}) };
  const pr =
    (1 - (Number(l.temperatureLoss) || 0)) *
    (1 - (Number(l.soilingDustLoss) || 0)) *
    (1 - (Number(l.shadingLoss) || 0)) *
    (1 - (Number(l.wiringLoss) || 0)) *
    (1 - (Number(l.mismatchLoss) || 0)) *
    (1 - (Number(l.availabilityLoss) || 0)) *
    (Number(l.inverterEfficiency) || 0.975);
  return Math.max(0.55, Math.min(0.92, Number(pr.toFixed(4))));
}

function buildClientSolarConfig(dbCalcConfig = {}) {
  const cfg = dbCalcConfig && typeof dbCalcConfig === 'object' ? dbCalcConfig : {};
  const sub = cfg.subsidy && typeof cfg.subsidy === 'object' ? cfg.subsidy : {};
  const defaultUp = DEFAULT_SOLAR_CONFIG.subsidy.stateSubsidies['Uttar Pradesh'];
  const dbUp = sub.stateSubsidies?.['Uttar Pradesh'] || {};

  const panelWattageWp = Number(cfg.panelWattageWp) || DEFAULT_SOLAR_CONFIG.panelWattageWp;
  const panelLengthM = Number(cfg.panelLengthM) || DEFAULT_SOLAR_CONFIG.panelLengthM;
  const panelWidthM = Number(cfg.panelWidthM) || DEFAULT_SOLAR_CONFIG.panelWidthM;
  const rowSpacingFactor = Number(cfg.rowSpacingFactor) || DEFAULT_SOLAR_CONFIG.rowSpacingFactor;

  const panelAreaSqFt = panelLengthM * panelWidthM * 10.7639 * rowSpacingFactor;
  const derivedSqFtPerKw = Math.round((1000 / panelWattageWp) * panelAreaSqFt);
  const sqFtPerKw = Number(cfg.sqFtPerKw) || derivedSqFtPerKw || DEFAULT_SOLAR_CONFIG.sqFtPerKw;

  const losses = { ...DEFAULT_SOLAR_CONFIG.losses, ...(cfg.losses || {}) };
  const performanceRatio = computePerformanceRatio(losses);

  return {
    panelWattageWp,
    panelLengthM,
    panelWidthM,
    rowSpacingFactor,
    sqFtPerKw,
    losses,
    performanceRatio,
    costBreakdownShares: { ...DEFAULT_SOLAR_CONFIG.costBreakdownShares, ...(cfg.costBreakdownShares || {}) },
    batteryCostPerKw: Number(cfg.batteryCostPerKw) || DEFAULT_SOLAR_CONFIG.batteryCostPerKw,
    annualOmCostPerKw: Number(cfg.annualOmCostPerKw) >= 0 ? Number(cfg.annualOmCostPerKw) : DEFAULT_SOLAR_CONFIG.annualOmCostPerKw,
    tariffInflationRate: Number(cfg.tariffInflationRate) || DEFAULT_SOLAR_CONFIG.tariffInflationRate,
    annualDegradationRate: Number(cfg.annualDegradationRate) || DEFAULT_SOLAR_CONFIG.annualDegradationRate,
    pvwattsConfigured: Boolean(process.env.NREL_API_KEY),
    subsidy: {
      effectiveDate: DEFAULT_SOLAR_CONFIG.subsidy.effectiveDate,
      disclaimer: DEFAULT_SOLAR_CONFIG.subsidy.disclaimer,
      general: { ...DEFAULT_SOLAR_CONFIG.subsidy.general, ...(sub.general || {}) },
      special: { ...DEFAULT_SOLAR_CONFIG.subsidy.special, ...(sub.special || {}) },
      rwaMaxCapacityKw: Number(sub.rwaMaxCapacityKw) || DEFAULT_SOLAR_CONFIG.subsidy.rwaMaxCapacityKw,
      rwaKwPerHouse: Number(sub.rwaKwPerHouse) || DEFAULT_SOLAR_CONFIG.subsidy.rwaKwPerHouse,
      stateSubsidies: {
        'Uttar Pradesh': {
          perKwRate: Number(dbUp.perKwRate) >= 0 ? Number(dbUp.perKwRate) : defaultUp.perKwRate,
          maxAmount: Number(dbUp.maxAmount) >= 0 ? Number(dbUp.maxAmount) : defaultUp.maxAmount,
          label: defaultUp.label
        }
      }
    },
    categories: SOLAR_CATEGORIES,
    generalStates: GENERAL_STATES,
    specialStates: SPECIAL_CATEGORY_STATES,
    stateSolarResource: STATE_SOLAR_RESOURCE,
    seasonalProfiles: SEASONAL_PROFILES
  };
}

module.exports = {
  SOLAR_CATEGORIES,
  SPECIAL_CATEGORY_STATES,
  GENERAL_STATES,
  SEASONAL_PROFILES,
  STATE_SOLAR_RESOURCE,
  DEFAULT_SOLAR_CONFIG,
  computePerformanceRatio,
  buildClientSolarConfig
};
