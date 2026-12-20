const { buildClientSolarConfig, computePerformanceRatio } = require('../config/solarConfig');

const DAYS_IN_MONTH = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const pvwattsCache = new Map();
const PVWATTS_TTL_MS = 24 * 60 * 60 * 1000;

/**
 * Fetch real NREL PVWatts v8 monthly AC outputs when NREL_API_KEY is configured.
 * Falls back cleanly to null without fabricating results if unconfigured or unreachable.
 */
async function fetchPvWattsMonthly(lat, lon, systemCapacityKw, lossesPct) {
  const apiKey = process.env.NREL_API_KEY;
  if (!apiKey) return null;

  const cacheKey = `${lat.toFixed(2)}|${lon.toFixed(2)}|${systemCapacityKw}|${lossesPct.toFixed(1)}`;
  const now = Date.now();
  const cached = pvwattsCache.get(cacheKey);
  if (cached && now < cached.expiresAt) return cached.data;

  try {
    const url = new URL('https://developer.nlr.gov/api/pvwatts/v8.json');
    url.searchParams.set('api_key', apiKey);
    url.searchParams.set('lat', String(lat));
    url.searchParams.set('lon', String(lon));
    url.searchParams.set('system_capacity', String(systemCapacityKw));
    url.searchParams.set('azimuth', '180');
    url.searchParams.set('tilt', String(Math.max(10, Math.min(35, Math.round(lat)))));
    url.searchParams.set('array_type', '1'); // Fixed - Roof Mount
    url.searchParams.set('module_type', '0'); // Standard / Mono
    url.searchParams.set('losses', String(lossesPct.toFixed(2)));

    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 3500);
    const res = await fetch(url.toString(), { signal: ctrl.signal });
    clearTimeout(timer);
    if (!res.ok) return null;
    const json = await res.json();
    const out = json?.outputs;
    if (!out || !Array.isArray(out.ac_monthly) || out.ac_monthly.length !== 12) return null;

    const result = {
      acMonthly: out.ac_monthly.map((v) => Math.round(Number(v) || 0)),
      acAnnual: Math.round(Number(out.ac_annual) || 0),
      solradAnnual: Number(out.solrad_annual || 0)
    };
    pvwattsCache.set(cacheKey, { data: result, expiresAt: now + PVWATTS_TTL_MS });
    if (pvwattsCache.size > 200) {
      const oldestKey = pvwattsCache.keys().next().value;
      if (oldestKey !== undefined) pvwattsCache.delete(oldestKey);
    }
    return result;
  } catch (_) {
    return null;
  }
}

/**
 * Calculate official MNRE PM Surya Ghar CFA / RWA CFA / non-residential zero CFA.
 */
function calculateSubsidyEstimate({
  config,
  category,
  stateName,
  capacityKw,
  systemType = 'ongrid',
  rwaHouses = 40,
  existingResidentialKw = 0
}) {
  const subCfg = config.subsidy || {};
  const isSpecial = new Set(config.specialStates || []).has(stateName);
  const tierCfg = isSpecial ? (subCfg.special || {}) : (subCfg.general || {});

  // PM Surya Ghar requires grid-connected rooftop system
  if (systemType === 'offgrid') {
    return {
      amount: 0,
      centralCfa: 0,
      stateBonus: 0,
      isSpecialCategoryState: isSpecial,
      label: 'PM Surya Ghar CFA',
      note: 'Off-grid systems are not eligible for PM Surya Ghar grid-connected rooftop CFA.',
      disclaimer: subCfg.disclaimer
    };
  }

  if (category.eligibleForResidentialCfa) {
    const t1 = Number(tierCfg.tier1Rate) || 30000;
    const t2 = Number(tierCfg.tier2Rate) || 18000;
    const maxCfa = Number(tierCfg.maxCfa) || 78000;
    const raw = t1 * Math.min(capacityKw, 2) + t2 * Math.min(Math.max(capacityKw - 2, 0), 1);
    const centralCfa = Math.min(maxCfa, Math.round(raw));

    const stateCfg = (subCfg.stateSubsidies || {})[stateName];
    const stateBonus = stateCfg
      ? Math.min(Number(stateCfg.maxAmount) || 0, Math.round((Number(stateCfg.perKwRate) || 0) * capacityKw))
      : 0;
    const totalSubsidy = centralCfa + stateBonus;

    return {
      amount: totalSubsidy,
      centralCfa,
      stateBonus,
      isSpecialCategoryState: isSpecial,
      label: stateBonus > 0 ? 'Central + State CFA' : isSpecial ? 'Est. PM Surya Ghar CFA (Special)' : 'Est. PM Surya Ghar CFA',
      note:
        stateBonus > 0
          ? `Central: ₹${centralCfa.toLocaleString('en-IN')} + ${stateCfg.label}: ₹${stateBonus.toLocaleString('en-IN')}`
          : isSpecial
            ? 'Special-Category State/UT MNRE rate (₹33k/kW up to 2 kW + ₹19.8k/kW for 2–3 kW, max ₹85,800)'
            : 'General State/UT MNRE rate (₹30k/kW up to 2 kW + ₹18k/kW for 2–3 kW, max ₹78,000)',
      disclaimer: subCfg.disclaimer
    };
  }

  if (category.eligibleForRwaCfa) {
    const perKw = Number(tierCfg.rwaRatePerKw) || 18000;
    const maxCap = Number(subCfg.rwaMaxCapacityKw) || 500;
    const kwPerHouse = Number(subCfg.rwaKwPerHouse) || 3;
    const householdCapKw = Math.max(1, rwaHouses) * kwPerHouse;
    const remainingSchemeCapKw = Math.max(0, maxCap - Math.max(0, existingResidentialKw));
    const maxEligibleKw = Math.min(householdCapKw, remainingSchemeCapKw);
    const eligibleKw = Math.min(capacityKw, maxEligibleKw);
    const cfa = Math.round(perKw * eligibleKw);

    return {
      amount: cfa,
      centralCfa: cfa,
      stateBonus: 0,
      maxEligibleKw,
      eligibleKw,
      isSpecialCategoryState: isSpecial,
      label: isSpecial ? 'Est. RWA Common CFA (Special)' : 'Est. RWA Common CFA',
      note: `Conditional CFA at ₹${perKw.toLocaleString('en-IN')}/kW on ${eligibleKw} kW (scheme cap ${maxEligibleKw} kW after ${existingResidentialKw} kW existing rooftop)`,
      disclaimer: subCfg.disclaimer
    };
  }

  if (category.isKusum) {
    return {
      amount: 0,
      centralCfa: 0,
      stateBonus: 0,
      isSpecialCategoryState: isSpecial,
      label: 'PM Surya Ghar CFA',
      note: 'PM-KUSUM is a separate agricultural scheme; PM Surya Ghar residential CFA is ₹0.',
      disclaimer: subCfg.disclaimer
    };
  }

  return {
    amount: 0,
    centralCfa: 0,
    stateBonus: 0,
    isSpecialCategoryState: isSpecial,
    label: 'PM Surya Ghar CFA',
    note: '₹0 — PM Surya Ghar residential CFA is not applicable to commercial, industrial or institutional categories.',
    disclaimer: subCfg.disclaimer
  };
}

/**
 * Full genuine solar PV, bill savings, cost breakdown, subsidy, and 25-year projection engine.
 */
function calculateSolarEstimate(input = {}, dbCalcConfig = {}) {
  const config = buildClientSolarConfig(dbCalcConfig);
  const catMap = new Map(config.categories.map((c) => [c.key, c]));
  const category = catMap.get(input.categoryKey) || config.categories[0];

  const stateName = config.stateSolarResource[input.state] ? input.state : 'Uttar Pradesh';
  const resource = config.stateSolarResource[stateName];
  const profile = config.seasonalProfiles[resource.profile] || config.seasonalProfiles.northPlains;
  const systemType = ['ongrid', 'hybrid', 'offgrid'].includes(input.systemType) ? input.systemType : 'ongrid';
  const hasBattery = systemType !== 'ongrid' || Boolean(input.includeBattery);

  const pr = computePerformanceRatio(config.losses);
  const effFactor = Number(category.efficiencyFactor) || 1;
  const basePsh = Number(resource.psh) || 5.0;

  // 12-month specific yield (kWh per kW per month)
  const monthlySpecificYield = DAYS_IN_MONTH.map((days, idx) =>
    Number((days * basePsh * pr * effFactor * profile[idx]).toFixed(2))
  );
  const annualSpecificYield = Number(monthlySpecificYield.reduce((a, b) => a + b, 0).toFixed(1));
  const avgMonthlySpecificYield = annualSpecificYield / 12;

  const importTariff = Math.max(1, Number(input.importTariff) || category.tariffPerKWh || 7.5);
  const exportTariff =
    systemType === 'offgrid'
      ? 0
      : Math.max(0, input.exportTariff !== undefined && input.exportTariff !== '' ? Number(input.exportTariff) : (category.exportTariffPerKWh ?? 3.5));
  const fixedChargeMonthly = Math.max(
    0,
    input.fixedChargeMonthly !== undefined && input.fixedChargeMonthly !== ''
      ? Number(input.fixedChargeMonthly)
      : (category.fixedChargeMonthly ?? 250)
  );
  const offsetPct = Math.max(10, Math.min(100, Number(input.offsetPct) || 100));

  // Consumption: prefer explicit monthlyConsumptionKwh, else derive from bill minus fixed charge
  let monthlyConsumptionKwh = Number(input.monthlyConsumptionKwh) || 0;
  const monthlyBill = Number(input.monthlyBill) || 0;
  if (monthlyConsumptionKwh <= 0 && monthlyBill > 0) {
    monthlyConsumptionKwh = Math.max(0, (monthlyBill - fixedChargeMonthly) / importTariff);
  }
  if (monthlyConsumptionKwh <= 0) monthlyConsumptionKwh = 400;

  const targetMonthlyEnergy = monthlyConsumptionKwh * (offsetPct / 100);
  const recommendedCapacityKw = Math.max(1, Number((targetMonthlyEnergy / avgMonthlySpecificYield).toFixed(1)));

  // Active capacity: user override or recommended
  const isRwa = Boolean(category.eligibleForRwaCfa);
  const parsedHouses = parseInt(input.rwaHouses, 10);
  const rwaHouses = Number.isFinite(parsedHouses) ? Math.min(100000, Math.max(1, parsedHouses)) : 40;
  const existingResidentialKw = Number.isFinite(Number(input.existingResidentialKw))
    ? Math.min(100000, Math.max(0, Number(input.existingResidentialKw)))
    : 0;

  const rawCap = Number(input.capacityKw);
  let capacityKw = Number.isFinite(rawCap) && rawCap > 0
    ? Math.min(100000, Math.max(0.1, rawCap))
    : Math.max(1, Math.round(recommendedCapacityKw));
  if (isRwa && !(Number.isFinite(rawCap) && rawCap > 0)) {
    const rawRwaCap = Number(input.rwaCapacityKw);
    capacityKw = Number.isFinite(rawRwaCap) && rawRwaCap > 0 ? Math.min(100000, Math.max(1, rawRwaCap)) : 60;
  }

  // Monthly & Annual Generation (using NREL PVWatts if provided, else documented seasonal dataset)
  let monthlyGenerationKwh;
  let estimationSource = 'preliminary-dataset';
  if (Array.isArray(input.pvWattsMonthly) && input.pvWattsMonthly.length === 12) {
    monthlyGenerationKwh = input.pvWattsMonthly.map((v) => Math.round(Number(v) || 0));
    estimationSource = 'nrel-pvwatts-v8';
  } else {
    monthlyGenerationKwh = monthlySpecificYield.map((y) => Math.round(capacityKw * y));
  }
  const annualGenerationKwh = monthlyGenerationKwh.reduce((a, b) => a + b, 0);
  const avgMonthlyGenerationKwh = Math.round(annualGenerationKwh / 12);
  const dailyGenerationKwh = Number((annualGenerationKwh / 365).toFixed(1));

  // Panel count & Rooftop Area
  const panelWattageWp = config.panelWattageWp;
  const panelCount = Math.max(1, Math.ceil((capacityKw * 1000) / panelWattageWp));
  const requiredAreaSqFt = Math.round(capacityKw * config.sqFtPerKw);
  const availableRoofAreaSqFt = Number(input.availableRoofAreaSqFt) || 0;
  const roofAreaSufficient = availableRoofAreaSqFt <= 0 || availableRoofAreaSqFt >= requiredAreaSqFt;

  // Separate Self-Consumption vs Grid Export Savings + Fixed Charges
  const defaultSelfRatio =
    systemType === 'offgrid' ? 1.0 : systemType === 'hybrid' ? Math.max(0.65, category.defaultSelfConsumptionRatio) : category.defaultSelfConsumptionRatio;
  const selfRatio = Math.max(0.1, Math.min(1.0, Number(input.selfConsumptionRatio) || defaultSelfRatio));

  const rawSelfConsumed = Math.round(avgMonthlyGenerationKwh * selfRatio);
  const selfConsumedUnits = Math.min(Math.round(monthlyConsumptionKwh), rawSelfConsumed);
  const exportedUnits = systemType === 'offgrid' ? 0 : Math.max(0, avgMonthlyGenerationKwh - selfConsumedUnits);
  const gridImportedUnits = Math.max(0, Math.round(monthlyConsumptionKwh) - selfConsumedUnits);

  const selfConsumptionSavingsMonthly = Math.round(selfConsumedUnits * importTariff);
  const exportCreditMonthly = Math.round(exportedUnits * exportTariff);
  const monthlySavings = selfConsumptionSavingsMonthly + exportCreditMonthly;
  const annualSavings = monthlySavings * 12;

  const preSolarEstimatedBill = Math.round(fixedChargeMonthly + monthlyConsumptionKwh * importTariff);
  const postSolarVariableCharge = Math.max(0, gridImportedUnits * importTariff - exportCreditMonthly);
  const postSolarEstimatedBill = Math.round(fixedChargeMonthly + postSolarVariableCharge);

  // Configurable Cost Breakdown
  const baseUnitCost = capacityKw > 3 ? category.costLargePerKWp : category.costPerKWp;
  const baseSystemCost = Math.round(capacityKw * baseUnitCost);
  const shares = config.costBreakdownShares;
  const costBreakdown = {
    modules: Math.round(baseSystemCost * shares.modules),
    inverter: Math.round(baseSystemCost * shares.inverter),
    mountingStructure: Math.round(baseSystemCost * shares.mountingStructure),
    cables: Math.round(baseSystemCost * shares.cables),
    protectionDevices: Math.round(baseSystemCost * shares.protectionDevices),
    earthingLightning: Math.round(baseSystemCost * shares.earthingLightning),
    installationCommissioning: Math.round(baseSystemCost * shares.installationCommissioning),
    netMeterOther: Math.round(baseSystemCost * shares.netMeterOther),
    battery: hasBattery ? Math.round(capacityKw * config.batteryCostPerKw) : 0
  };
  const grossCost =
    Object.values(costBreakdown).reduce((a, b) => a + b, 0);

  // Subsidy
  const subsidy = calculateSubsidyEstimate({
    config,
    category,
    stateName,
    capacityKw,
    systemType,
    rwaHouses,
    existingResidentialKw
  });

  const netInvestment = Math.max(0, grossCost - subsidy.amount);
  const annualOmYear1 = Math.round(capacityKw * config.annualOmCostPerKw);
  const netAnnualYear1Benefit = Math.max(0, annualSavings - annualOmYear1);
  const simplePaybackYears = netAnnualYear1Benefit > 0 ? Number((netInvestment / netAnnualYear1Benefit).toFixed(1)) : null;
  const annualRoiPct = netInvestment > 0 ? Number(((netAnnualYear1Benefit / netInvestment) * 100).toFixed(1)) : 0;

  // 25-year indicative projection
  const degradation = config.annualDegradationRate;
  const inflation = config.tariffInflationRate;
  let total25YrEnergyKwh = 0;
  let total25YrGrossSavings = 0;
  let total25YrOmCost = 0;
  for (let yr = 1; yr <= 25; yr++) {
    const degFactor = Math.pow(1 - degradation, yr - 1);
    const infFactor = Math.pow(1 + inflation, yr - 1);
    total25YrEnergyKwh += annualGenerationKwh * degFactor;
    total25YrGrossSavings += annualSavings * degFactor * infFactor;
    total25YrOmCost += annualOmYear1 * infFactor;
  }
  const lifetimeNetBenefit = Math.max(0, Math.round(total25YrGrossSavings - total25YrOmCost - netInvestment));

  return {
    estimationSource,
    location: {
      state: stateName,
      city: resource.city,
      peakSunHours: basePsh,
      performanceRatio: pr
    },
    inputs: {
      categoryKey: category.key,
      categoryLabel: category.label,
      systemType,
      hasBattery,
      monthlyConsumptionKwh: Math.round(monthlyConsumptionKwh),
      offsetPct,
      importTariff,
      exportTariff,
      fixedChargeMonthly,
      selfConsumptionRatio: selfRatio
    },
    sizing: {
      recommendedCapacityKw,
      selectedCapacityKw: capacityKw,
      panelCount,
      panelWattageWp,
      requiredAreaSqFt,
      availableRoofAreaSqFt: availableRoofAreaSqFt || null,
      roofAreaSufficient
    },
    generation: {
      dailyKwh: dailyGenerationKwh,
      monthlyKwh: avgMonthlyGenerationKwh,
      annualKwh: annualGenerationKwh,
      annualSpecificYield: Math.round(annualSpecificYield),
      monthlyBreakdown: MONTH_NAMES.map((month, idx) => ({
        month,
        kwh: monthlyGenerationKwh[idx]
      }))
    },
    savings: {
      selfConsumedUnitsMonthly: selfConsumedUnits,
      exportedUnitsMonthly: exportedUnits,
      gridImportedUnitsMonthly: gridImportedUnits,
      selfConsumptionSavingsMonthly,
      exportCreditMonthly,
      monthlySavings,
      annualSavings,
      preSolarEstimatedBill,
      postSolarEstimatedBill
    },
    financials: {
      baseSystemCost,
      costBreakdown,
      grossCost,
      subsidy,
      netInvestment,
      annualOmYear1,
      simplePaybackYears,
      annualRoiPct,
      projection25Yr: {
        totalEnergyKwh: Math.round(total25YrEnergyKwh),
        totalGrossSavings: Math.round(total25YrGrossSavings),
        totalOmCost: Math.round(total25YrOmCost),
        netBenefit: lifetimeNetBenefit,
        assumptions: {
          degradationPctPerYear: Number((degradation * 100).toFixed(2)),
          tariffEscalationPctPerYear: Number((inflation * 100).toFixed(2)),
          annualOmPerKw: config.annualOmCostPerKw
        }
      }
    }
  };
}

module.exports = {
  fetchPvWattsMonthly,
  calculateSubsidyEstimate,
  calculateSolarEstimate
};
