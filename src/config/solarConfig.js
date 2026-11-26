const SOLAR_CATEGORIES = [
  {
    key: 'residential',
    label: 'Residential Rooftop Solar — PM Surya Ghar',
    eligibleForResidentialCfa: true,
    tariffPerKWh: 7.5,
    costPerKWp: 54000,
    costLargePerKWp: 49000,
    efficiencyFactor: 1.0,
    eligibilityNote: 'Eligible residential consumers with a qualifying grid-connected residential electricity connection can explore PM Surya Ghar CFA, subject to scheme requirements.'
  },
  {
    key: 'rwa',
    label: 'Housing Society & RWA Solar Solutions',
    eligibleForRwaCfa: true,
    tariffPerKWh: 8.5,
    costPerKWp: 48000,
    costLargePerKWp: 45000,
    efficiencyFactor: 1.02,
    eligibilityNote: 'Group Housing Societies / RWAs may qualify for common-facility CFA (including EV charging) up to 500 kW at 3 kW per house, excluding individual rooftop systems.'
  },
  {
    key: 'commercial',
    label: 'Commercial Rooftop Solar Solutions',
    eligibleForResidentialCfa: false,
    tariffPerKWh: 9.5,
    costPerKWp: 48000,
    costLargePerKWp: 45000,
    efficiencyFactor: 1.04,
    eligibilityNote: 'PM Surya Ghar residential subsidy is not applicable to this customer category. Contact JSN Renewable Energy for a suitable commercial or institutional solar proposal.'
  },
  {
    key: 'industrial',
    label: 'Industrial & Factory Shed Solar Solutions',
    eligibleForResidentialCfa: false,
    tariffPerKWh: 8.5,
    costPerKWp: 44000,
    costLargePerKWp: 41000,
    efficiencyFactor: 1.08,
    eligibilityNote: 'PM Surya Ghar residential subsidy is not applicable to this customer category. Contact JSN Renewable Energy for a suitable commercial or institutional solar proposal.'
  },
  {
    key: 'hospital',
    label: 'Hospitals & Healthcare Solar Solutions',
    eligibleForResidentialCfa: false,
    tariffPerKWh: 9.0,
    costPerKWp: 47000,
    costLargePerKWp: 44000,
    efficiencyFactor: 1.04,
    eligibilityNote: 'PM Surya Ghar residential subsidy is not applicable to this customer category. Contact JSN Renewable Energy for a suitable commercial or institutional solar proposal.'
  },
  {
    key: 'education',
    label: 'Educational Institutions & Schools Solar',
    eligibleForResidentialCfa: false,
    tariffPerKWh: 8.5,
    costPerKWp: 46000,
    costLargePerKWp: 43000,
    efficiencyFactor: 1.04,
    eligibilityNote: 'PM Surya Ghar residential subsidy is not applicable to this customer category. Contact JSN Renewable Energy for a suitable commercial or institutional solar proposal.'
  },
  {
    key: 'government',
    label: 'Government & Institutional Solar Projects',
    eligibleForResidentialCfa: false,
    tariffPerKWh: 8.5,
    costPerKWp: 46000,
    costLargePerKWp: 42000,
    efficiencyFactor: 1.04,
    eligibilityNote: 'PM Surya Ghar residential subsidy is not applicable to this customer category. Contact JSN Renewable Energy for a suitable commercial or institutional solar proposal.'
  },
  {
    key: 'kusum',
    label: 'PM-KUSUM Agricultural Solar Solutions',
    eligibleForResidentialCfa: false,
    isKusum: true,
    tariffPerKWh: 6.5,
    costPerKWp: 43000,
    costLargePerKWp: 40000,
    efficiencyFactor: 1.08,
    eligibilityNote: 'PM-KUSUM is a separate agricultural solar scheme; PM Surya Ghar residential CFA does not apply. Applicable benefits depend on the specific component, beneficiary eligibility, and official guidelines.'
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

const DEFAULT_SOLAR_CONFIG = {
  yieldPerKwYear: 1400,
  sqFtPerKw: 100,
  batteryCostPerKw: 18000,
  tariffInflationRate: 0.045,
  annualDegradationRate: 0.005,
  subsidy: {
    general: {
      tier1Rate: 30000, // First 2 kW
      tier2Rate: 18000, // Between 2 kW and 3 kW
      maxCfa: 78000,
      rwaRatePerKw: 18000
    },
    special: {
      tier1Rate: 33000, // First 2 kW
      tier2Rate: 19800, // Between 2 kW and 3 kW
      maxCfa: 85800,
      rwaRatePerKw: 19800
    },
    rwaMaxCapacityKw: 500,
    rwaKwPerHouse: 3
  }
};

function buildClientSolarConfig(dbCalcConfig = {}) {
  const cfg = dbCalcConfig && typeof dbCalcConfig === 'object' ? dbCalcConfig : {};
  const sub = cfg.subsidy && typeof cfg.subsidy === 'object' ? cfg.subsidy : {};
  return {
    yieldPerKwYear: Number(cfg.yieldPerKwYear) || DEFAULT_SOLAR_CONFIG.yieldPerKwYear,
    sqFtPerKw: Number(cfg.sqFtPerKw) || DEFAULT_SOLAR_CONFIG.sqFtPerKw,
    batteryCostPerKw: Number(cfg.batteryCostPerKw) || DEFAULT_SOLAR_CONFIG.batteryCostPerKw,
    tariffInflationRate: Number(cfg.tariffInflationRate) || DEFAULT_SOLAR_CONFIG.tariffInflationRate,
    annualDegradationRate: Number(cfg.annualDegradationRate) || DEFAULT_SOLAR_CONFIG.annualDegradationRate,
    subsidy: {
      general: { ...DEFAULT_SOLAR_CONFIG.subsidy.general, ...(sub.general || {}) },
      special: { ...DEFAULT_SOLAR_CONFIG.subsidy.special, ...(sub.special || {}) },
      rwaMaxCapacityKw: Number(sub.rwaMaxCapacityKw) || DEFAULT_SOLAR_CONFIG.subsidy.rwaMaxCapacityKw,
      rwaKwPerHouse: Number(sub.rwaKwPerHouse) || DEFAULT_SOLAR_CONFIG.subsidy.rwaKwPerHouse
    },
    categories: SOLAR_CATEGORIES,
    generalStates: GENERAL_STATES,
    specialStates: SPECIAL_CATEGORY_STATES
  };
}

module.exports = {
  SOLAR_CATEGORIES,
  SPECIAL_CATEGORY_STATES,
  GENERAL_STATES,
  DEFAULT_SOLAR_CONFIG,
  buildClientSolarConfig
};
