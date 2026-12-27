/**
 * JSN Renewable Energy — Genuine Solar PV, Bill Savings & PM Surya Ghar Calculator
 * Single-source-of-truth configuration injected from backend (#solarConfigData).
 */

const DAYS_IN_MONTH = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

class SolarCalculator {
  constructor() {
    const raw = document.getElementById('solarConfigData')?.textContent || '{}';
    this.config = JSON.parse(raw);
    this.categories = new Map((this.config.categories || []).map((c) => [c.key, c]));
    this.specialStates = new Set(this.config.specialStates || []);
    this.stateResource = this.config.stateSolarResource || {};
    this.seasonalProfiles = this.config.seasonalProfiles || {};
    this.lastResult = null;
    this.pvwattsTimer = null;
    this.init();
  }

  init() {
    this.cacheElements();
    if (!this.propertySelect || !this.capacityInput) return;
    this.bindEvents();
    this.updateCalculation({ autoSyncFromBill: false });
  }

  cacheElements() {
    this.propertySelect = document.getElementById('calcPropertyType');
    this.stateSelect = document.getElementById('calcState');
    this.cityResourceBadge = document.getElementById('calcCityResourceBadge');
    this.systemTypeSelect = document.getElementById('calcSystemType');
    this.offsetPctInput = document.getElementById('calcOffsetPct');
    this.monthlyUsageInput = document.getElementById('calcMonthlyConsumptionInput');
    this.monthlyBillInput = document.getElementById('calcMonthlyBill');
    this.tariffRateInput = document.getElementById('calcTariffRate');
    this.exportTariffInput = document.getElementById('calcExportTariff');
    this.selfRatioInput = document.getElementById('calcSelfRatio');
    this.spaceTypeSelect = document.getElementById('calcSpaceType');
    this.spaceUnitSelect = document.getElementById('calcSpaceUnit');
    this.spaceCardLabelOut = document.getElementById('calcSpaceCardLabel');
    this.roofAreaInput = document.getElementById('calcRoofAreaInput');

    this.standardBox = document.getElementById('calcStandardCapacityBox');
    this.capacityInput = document.getElementById('calcCapacityInput');
    this.capacityBadge = document.getElementById('calcCapacityBadge');
    this.recommendedBadge = document.getElementById('calcRecommendedBadge');
    this.capMinusBtn = document.getElementById('calcCapMinus');
    this.capPlusBtn = document.getElementById('calcCapPlus');
    this.presetBtns = document.querySelectorAll('.calc-cap-preset');

    this.rwaBox = document.getElementById('calcRwaBox');
    this.rwaHousesInput = document.getElementById('calcRwaHouses');
    this.rwaCapacityInput = document.getElementById('calcRwaCapacity');
    this.rwaExistingKwInput = document.getElementById('calcRwaExistingKw');
    this.rwaLimitInfo = document.getElementById('calcRwaLimitInfo');

    this.batteryToggle = document.getElementById('calcBatteryToggle');
    this.eligibilityBox = document.getElementById('calcEligibilityBox');

    // Outputs
    this.selectedCatOut = document.getElementById('calcSelectedCategoryOut');
    this.systemSizeOut = document.getElementById('calcSystemSize');
    this.roofWarningOut = document.getElementById('calcRoofWarning');
    this.monthlyConsumptionOut = document.getElementById('calcMonthlyConsumption');
    this.fixedChargeNoteOut = document.getElementById('calcFixedChargeNote');
    this.dailyGenOut = document.getElementById('calcDailyGen');
    this.monthlyGenOut = document.getElementById('calcMonthlyGen');
    this.annualGenOut = document.getElementById('calcAnnualGen');
    this.genSourceLabelOut = document.getElementById('calcGenSourceLabel');
    this.panelCountOut = document.getElementById('calcPanelCount');
    this.roofUsedOut = document.getElementById('calcRoofUsed');
    this.monthlySavingsOut = document.getElementById('calcMonthlySavings');
    this.annualSavingsOut = document.getElementById('calcAnnualSavings');
    this.paybackPeriodOut = document.getElementById('calcPaybackPeriod');
    this.annualRoiOut = document.getElementById('calcAnnualRoi');
    this.selfSavingsOut = document.getElementById('calcSelfSavings');
    this.exportCreditOut = document.getElementById('calcExportCredit');
    this.postSolarBillOut = document.getElementById('calcPostSolarBill');
    this.grossCostOut = document.getElementById('calcGrossCost');
    this.incentiveLabelOut = document.getElementById('calcIncentiveLabel');
    this.subsidyValueOut = document.getElementById('calcSubsidyValue');
    this.subsidyNoteOut = document.getElementById('calcSubsidyNote');
    this.subsidyDisclaimerOut = document.getElementById('calcSubsidyDisclaimer');
    this.netCostOut = document.getElementById('calcNetCost');
    this.lifetimeSavingsOut = document.getElementById('calcLifetimeSavings');
    this.costBreakdownGrid = document.getElementById('calcCostBreakdownGrid');
    this.projectionAssumptionsOut = document.getElementById('calcProjectionAssumptions');

    // Quote Form
    this.leadForm = document.getElementById('calcLeadForm');
    this.leadSuccess = document.getElementById('calcLeadSuccess');
    this.leadError = document.getElementById('calcLeadError');
    this.waBtn = document.getElementById('calcWhatsAppBtn');
  }

  getLocationYield(cat, stateName) {
    const res = this.stateResource[stateName] || { city: 'India Avg', psh: 5.0, profile: 'northPlains' };
    const profile = this.seasonalProfiles[res.profile] || [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1];
    const pr = Number(this.config.performanceRatio) || 0.816;
    const eff = Number(cat.efficiencyFactor) || 1;
    const monthlyYields = DAYS_IN_MONTH.map((days, idx) => days * res.psh * pr * eff * profile[idx]);
    const annualSpecificYield = monthlyYields.reduce((a, b) => a + b, 0);
    return {
      city: res.city,
      psh: res.psh,
      pr,
      monthlyYields,
      annualSpecificYield,
      avgMonthlySpecificYield: annualSpecificYield / 12
    };
  }

  bindEvents() {
    this.propertySelect.addEventListener('change', () => {
      const cat = this.categories.get(this.propertySelect.value);
      if (cat) {
        if (this.tariffRateInput) this.tariffRateInput.value = cat.tariffPerKWh || 8.5;
        if (this.exportTariffInput) this.exportTariffInput.value = cat.exportTariffPerKWh ?? 3.5;
        if (this.selfRatioInput) this.selfRatioInput.value = Math.round((cat.defaultSelfConsumptionRatio || 0.5) * 100);
      }
      this.syncRecommendedCapacity();
      this.updateCalculation();
    });

    this.stateSelect.addEventListener('change', () => {
      this.syncRecommendedCapacity();
      this.updateCalculation();
    });

    this.systemTypeSelect?.addEventListener('change', () => {
      const st = this.systemTypeSelect.value;
      if (st !== 'ongrid' && this.batteryToggle) this.batteryToggle.checked = true;
      if (st === 'offgrid' && this.selfRatioInput) this.selfRatioInput.value = 100;
      this.updateCalculation();
    });

    this.batteryToggle?.addEventListener('change', () => this.updateCalculation());

    // Sync kWh -> Bill and Recommended Capacity
    this.monthlyUsageInput?.addEventListener('input', () => {
      const cat = this.categories.get(this.propertySelect.value) || this.categories.values().next().value;
      const usage = Math.max(0, parseFloat(this.monthlyUsageInput.value || '0'));
      const rate = Math.max(1, parseFloat(this.tariffRateInput?.value || '7.5'));
      const fixed = Number(cat?.fixedChargeMonthly) || 250;
      if (this.monthlyBillInput) this.monthlyBillInput.value = Math.round(fixed + usage * rate);
      this.syncRecommendedCapacity();
      this.updateCalculation();
    });

    // Sync Bill -> kWh and Recommended Capacity
    const syncFromBill = () => {
      const cat = this.categories.get(this.propertySelect.value) || this.categories.values().next().value;
      const bill = Math.max(0, parseFloat(this.monthlyBillInput?.value || '0'));
      const rate = Math.max(1, parseFloat(this.tariffRateInput?.value || '7.5'));
      const fixed = Number(cat?.fixedChargeMonthly) || 250;
      const usage = Math.max(50, Math.round((bill - fixed) / rate));
      if (this.monthlyUsageInput) this.monthlyUsageInput.value = usage;
      this.syncRecommendedCapacity();
      this.updateCalculation();
    };
    this.monthlyBillInput?.addEventListener('input', syncFromBill);
    this.tariffRateInput?.addEventListener('input', syncFromBill);

    this.offsetPctInput?.addEventListener('input', () => {
      this.syncRecommendedCapacity();
      this.updateCalculation();
    });
    this.exportTariffInput?.addEventListener('input', () => this.updateCalculation());
    this.selfRatioInput?.addEventListener('input', () => this.updateCalculation());
    this.roofAreaInput?.addEventListener('input', () => this.updateCalculation());
    this.spaceTypeSelect?.addEventListener('change', () => this.updateCalculation());
    this.spaceUnitSelect?.addEventListener('change', () => this.updateCalculation());

    this.capacityInput.addEventListener('input', () => this.updateCalculation());
    this.capMinusBtn?.addEventListener('click', () => {
      const curr = Math.max(1, Math.round(parseFloat(this.capacityInput.value) || 1));
      this.capacityInput.value = Math.max(1, curr - 1);
      this.updateCalculation();
    });
    this.capPlusBtn?.addEventListener('click', () => {
      const curr = Math.max(0, Math.round(parseFloat(this.capacityInput.value) || 0));
      this.capacityInput.value = curr + 1;
      this.updateCalculation();
    });

    this.presetBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        this.capacityInput.value = btn.dataset.capPreset;
        this.updateCalculation();
      });
    });

    this.rwaHousesInput?.addEventListener('input', () => this.updateCalculation());
    this.rwaCapacityInput?.addEventListener('input', () => this.updateCalculation());
    this.rwaExistingKwInput?.addEventListener('input', () => this.updateCalculation());

    if (this.leadForm) {
      this.leadForm.addEventListener('submit', (e) => this.handleLeadSubmit(e));
      this.leadForm.elements?.['name']?.addEventListener('input', () => this.updateWhatsAppLink());
    }
  }

  syncRecommendedCapacity() {
    const cat = this.categories.get(this.propertySelect.value) || this.categories.values().next().value;
    if (!cat || cat.eligibleForRwaCfa) return;
    const loc = this.getLocationYield(cat, this.stateSelect.value);
    const usage = this.getEffectiveMonthlyKwh(cat);
    const offset = Math.max(10, Math.min(100, parseFloat(this.offsetPctInput?.value || '100'))) / 100;
    const rec = Math.max(1, Math.round((usage * offset) / loc.avgMonthlySpecificYield));
    this.capacityInput.value = rec;
  }

  getEffectiveMonthlyKwh(cat) {
    if (this.monthlyUsageInput && this.monthlyUsageInput.value) {
      return Math.max(50, Math.round(parseFloat(this.monthlyUsageInput.value || '400')));
    }
    const bill = Math.max(0, parseFloat(this.monthlyBillInput?.value || '3250'));
    const rate = Math.max(1, parseFloat(this.tariffRateInput?.value || cat?.tariffPerKWh || '7.5'));
    const fixed = Number(cat?.fixedChargeMonthly) || 250;
    return Math.max(50, Math.round((bill - fixed) / rate));
  }

  formatINR(num) {
    if (num >= 10000000) return `₹${(num / 10000000).toFixed(2)} Cr`;
    if (num >= 100000) return `₹${(num / 100000).toFixed(2)} Lakh`;
    return `₹${Math.round(num).toLocaleString('en-IN')}`;
  }

  calculateSubsidy(cat, stateName, capacityKw, systemType, rwaHouses, existingResidentialKw) {
    const subCfg = this.config.subsidy || {};
    const isSpecial = this.specialStates.has(stateName);
    const tierCfg = isSpecial ? (subCfg.special || {}) : (subCfg.general || {});

    if (systemType === 'offgrid') {
      return {
        amount: 0,
        label: 'PM Surya Ghar CFA',
        note: 'Off-grid systems are not eligible for PM Surya Ghar grid-connected CFA'
      };
    }

    if (cat.eligibleForResidentialCfa) {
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
        label: stateBonus > 0 ? 'Central + UP State CFA' : isSpecial ? 'Est. PM Surya Ghar CFA (Special)' : 'Est. PM Surya Ghar CFA',
        note:
          stateBonus > 0
            ? `Central: ${this.formatINR(centralCfa)} + UP State: ${this.formatINR(stateBonus)}`
            : isSpecial
              ? 'Special-category MNRE rate (₹33k/kW up to 2 kW + ₹19.8k/kW 2–3 kW, max ₹85,800)'
              : 'General state MNRE rate (₹30k/kW up to 2 kW + ₹18k/kW 2–3 kW, max ₹78,000)'
      };
    }

    if (cat.eligibleForRwaCfa) {
      const perKw = Number(tierCfg.rwaRatePerKw) || 18000;
      const maxCap = Number(subCfg.rwaMaxCapacityKw) || 500;
      const kwPerHouse = Number(subCfg.rwaKwPerHouse) || 3;
      const remainingCap = Math.max(0, maxCap - Math.max(0, existingResidentialKw));
      const maxEligibleKw = Math.min(remainingCap, Math.max(1, rwaHouses) * kwPerHouse);
      const eligibleKw = Math.min(capacityKw, maxEligibleKw);
      const cfa = Math.round(perKw * eligibleKw);
      return {
        amount: cfa,
        maxEligibleKw,
        label: isSpecial ? 'Est. RWA Common CFA (Special)' : 'Est. RWA Common CFA',
        note: `Conditional CFA on ${eligibleKw} kW (max ${maxEligibleKw} kW after ${existingResidentialKw} kW existing rooftop)`
      };
    }

    if (cat.isKusum) {
      return {
        amount: 0,
        label: 'PM Surya Ghar CFA',
        note: 'PM-KUSUM is a separate agricultural scheme; residential CFA is ₹0'
      };
    }

    return {
      amount: 0,
      label: 'PM Surya Ghar CFA',
      note: '₹0 — Residential CFA not applicable to commercial/industrial categories'
    };
  }

  updateCalculation() {
    const catKey = this.propertySelect.value;
    const cat = this.categories.get(catKey) || this.categories.values().next().value;
    const stateName = this.stateSelect.value;
    const systemType = this.systemTypeSelect?.value || 'ongrid';
    const hasBattery = systemType !== 'ongrid' || Boolean(this.batteryToggle?.checked);
    const isRwa = Boolean(cat.eligibleForRwaCfa);

    this.standardBox?.classList.toggle('hidden', isRwa);
    this.rwaBox?.classList.toggle('hidden', !isRwa);

    const loc = this.getLocationYield(cat, stateName);
    if (this.cityResourceBadge) {
      this.cityResourceBadge.textContent = `${loc.city} • ${loc.psh} Peak Sun Hrs`;
    }

    const monthlyConsumptionKWh = this.getEffectiveMonthlyKwh(cat);
    const offsetPct = Math.max(10, Math.min(100, parseFloat(this.offsetPctInput?.value || '100')));
    const recommendedKw = Math.max(1, Number(((monthlyConsumptionKWh * (offsetPct / 100)) / loc.avgMonthlySpecificYield).toFixed(1)));
    if (this.recommendedBadge) this.recommendedBadge.textContent = `(Rec: ${recommendedKw} kW)`;

    let capacityKw = Math.min(5000, Math.max(1, parseFloat(this.capacityInput.value) || 1));
    let rwaHouses = 40;
    let existingResidentialKw = 0;
    if (isRwa) {
      const parsedHouses = parseInt(this.rwaHousesInput?.value || '40', 10);
      rwaHouses = Number.isFinite(parsedHouses) ? Math.min(5000, Math.max(1, parsedHouses)) : 40;
      capacityKw = Math.min(1000, Math.max(1, parseFloat(this.rwaCapacityInput?.value || '60') || 60));
      existingResidentialKw = Math.min(500, Math.max(0, parseFloat(this.rwaExistingKwInput?.value || '0') || 0));
    }

    this.presetBtns.forEach((btn) => {
      const match = !isRwa && parseFloat(btn.dataset.capPreset) === capacityKw;
      btn.classList.toggle('bg-[#06265C]', match);
      btn.classList.toggle('text-white', match);
      btn.classList.toggle('border-[#06265C]', match);
    });

    const monthlyGenArr = loc.monthlyYields.map((y) => Math.round(capacityKw * y));
    const annualGenKWh = monthlyGenArr.reduce((a, b) => a + b, 0);
    const monthlyGenKWh = Math.round(annualGenKWh / 12);
    const dailyGenKWh = (annualGenKWh / 365).toFixed(1);

    const panelWattage = Number(this.config.panelWattageWp) || 550;
    const baseSqFtPerKw = Number(this.config.sqFtPerKw) || 95;
    const spaceType = this.spaceTypeSelect?.value === 'ground' ? 'ground' : 'rooftop';
    const spaceLabel = spaceType === 'ground' ? 'Ground' : 'Rooftop';
    const spaceUnit = this.spaceUnitSelect?.value || 'sqft';
    const unitToSqFt = spaceUnit === 'sqm' ? 10.7639 : spaceUnit === 'gaj' ? 9 : 1;
    const sqFtPerKw = spaceType === 'ground' ? Math.max(125, baseSqFtPerKw + 25) : baseSqFtPerKw;
    const panelCount = Math.max(1, Math.ceil((capacityKw * 1000) / panelWattage));
    const requiredSqFt = Math.round(capacityKw * sqFtPerKw);
    const rawSpaceVal = Math.max(0, parseFloat(this.roofAreaInput?.value || '0') || 0);
    const availSqFt = Math.round(rawSpaceVal * unitToSqFt);
    const maxFitKw = availSqFt > 0 ? Math.max(0.5, Math.floor((availSqFt / sqFtPerKw) * 10) / 10) : null;
    const smartRecKw = maxFitKw !== null ? Math.min(recommendedKw, maxFitKw) : recommendedKw;
    if (this.recommendedBadge) {
      this.recommendedBadge.textContent = maxFitKw !== null
        ? `(Rec: ${smartRecKw} kW · ${spaceLabel} max ${maxFitKw} kW)`
        : `(Rec: ${recommendedKw} kW)`;
    }
    if (this.spaceCardLabelOut) {
      this.spaceCardLabelOut.textContent = `Panels & ${spaceLabel} Space`;
    }
    if (this.roofWarningOut) {
      this.roofWarningOut.textContent = '';
      if (availSqFt > 0 && availSqFt < requiredSqFt) {
        const fitBtnKw = Math.max(1, Math.floor(maxFitKw));
        this.roofWarningOut.className = 'p-2.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-[11px] font-semibold leading-snug flex flex-wrap items-center justify-between gap-2';
        const txt = document.createElement('span');
        txt.textContent = `${capacityKw} kW needs ~${requiredSqFt.toLocaleString('en-IN')} sq.ft; your ${spaceLabel.toLowerCase()} (~${availSqFt.toLocaleString('en-IN')} sq.ft) fits up to ${maxFitKw} kW.`;
        this.roofWarningOut.appendChild(txt);
        if (!isRwa && fitBtnKw >= 1 && fitBtnKw !== capacityKw) {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'px-2.5 py-1 rounded-lg bg-[#06265C] text-white text-[10px] font-bold cursor-pointer whitespace-nowrap';
          btn.textContent = `Use ${fitBtnKw} kW`;
          btn.addEventListener('click', () => {
            this.capacityInput.value = fitBtnKw;
            this.updateCalculation();
          });
          this.roofWarningOut.appendChild(btn);
        }
      } else if (availSqFt > 0) {
        const freeSqFt = Math.max(0, availSqFt - requiredSqFt);
        this.roofWarningOut.className = 'p-2.5 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-900 text-[11px] font-semibold leading-snug';
        this.roofWarningOut.textContent = `✓ Fits your ${spaceLabel.toLowerCase()} (~${availSqFt.toLocaleString('en-IN')} sq.ft) — uses ~${requiredSqFt.toLocaleString('en-IN')} sq.ft (~${freeSqFt.toLocaleString('en-IN')} sq.ft spare, max ${maxFitKw} kW).`;
      } else {
        this.roofWarningOut.className = 'hidden';
      }
    }

    const importTariff = Math.max(1, parseFloat(this.tariffRateInput?.value || cat.tariffPerKWh || 7.5));
    const exportTariff = systemType === 'offgrid' ? 0 : Math.max(0, parseFloat(this.exportTariffInput?.value ?? cat.exportTariffPerKWh ?? 3.5));
    const fixedCharge = Number(cat.fixedChargeMonthly) || 250;
    const defaultSelfPct = Math.round((cat.defaultSelfConsumptionRatio || 0.45) * 100);
    const selfRatio = Math.max(0.1, Math.min(1, (parseFloat(this.selfRatioInput?.value || String(defaultSelfPct)) || defaultSelfPct) / 100));

    const selfConsumedUnits = Math.min(monthlyConsumptionKWh, Math.round(monthlyGenKWh * selfRatio));
    const exportedUnits = systemType === 'offgrid' ? 0 : Math.max(0, monthlyGenKWh - selfConsumedUnits);
    const gridImportedUnits = Math.max(0, monthlyConsumptionKWh - selfConsumedUnits);

    const selfSavings = Math.round(selfConsumedUnits * importTariff);
    const exportCredit = Math.round(exportedUnits * exportTariff);
    const monthlySavings = selfSavings + exportCredit;
    const annualSavings = monthlySavings * 12;
    const postSolarBill = Math.round(fixedCharge + Math.max(0, gridImportedUnits * importTariff - exportCredit));

    const unitCost = capacityKw > 3 ? (cat.costLargePerKWp || 45000) : (cat.costPerKWp || 50000);
    const baseCost = Math.round(capacityKw * unitCost);
    const shares = this.config.costBreakdownShares || {};
    const batteryPerKw = Number(this.config.batteryCostPerKw) || 18000;
    const batteryCost = hasBattery ? Math.round(capacityKw * batteryPerKw) : 0;
    const grossCost = baseCost + batteryCost;

    const subsidyInfo = this.calculateSubsidy(cat, stateName, capacityKw, systemType, rwaHouses, existingResidentialKw);
    const netCost = Math.max(0, grossCost - subsidyInfo.amount);

    const annualOm = Math.round(capacityKw * (Number(this.config.annualOmCostPerKw) ?? 600));
    const netYr1Benefit = Math.max(0, annualSavings - annualOm);
    const paybackYears = netYr1Benefit > 0 ? (netCost / netYr1Benefit).toFixed(1) : '—';
    const annualRoiPct = netCost > 0 ? ((netYr1Benefit / netCost) * 100).toFixed(1) : '0';

    const inflation = Number(this.config.tariffInflationRate) || 0.045;
    const degradation = Number(this.config.annualDegradationRate) || 0.005;
    let total25Energy = 0;
    let total25Gross = 0;
    let total25Om = 0;
    for (let yr = 1; yr <= 25; yr++) {
      const deg = Math.pow(1 - degradation, yr - 1);
      const inf = Math.pow(1 + inflation, yr - 1);
      total25Energy += annualGenKWh * deg;
      total25Gross += annualSavings * deg * inf;
      total25Om += annualOm * inf;
    }
    const lifetimeNet = Math.max(0, total25Gross - total25Om - netCost);

    if (isRwa && this.rwaLimitInfo) {
      this.rwaLimitInfo.textContent = `Max eligible CFA capacity: up to ${subsidyInfo.maxEligibleKw} kW (3 kW/house, max 500 kW overall minus ${existingResidentialKw} kW existing rooftop).`;
    }

    if (this.capacityBadge) this.capacityBadge.textContent = `${capacityKw} kW`;
    if (this.selectedCatOut) this.selectedCatOut.textContent = cat.label;
    if (this.systemSizeOut) this.systemSizeOut.textContent = `${capacityKw} kW (Rec: ${smartRecKw} kW)`;
    if (this.monthlyConsumptionOut) this.monthlyConsumptionOut.textContent = `${monthlyConsumptionKWh.toLocaleString('en-IN')} kWh/mo`;
    if (this.fixedChargeNoteOut) this.fixedChargeNoteOut.textContent = `Fixed charge ₹${fixedCharge.toLocaleString('en-IN')}/mo remains`;
    if (this.dailyGenOut) this.dailyGenOut.textContent = `${dailyGenKWh} kWh`;
    if (this.monthlyGenOut) this.monthlyGenOut.textContent = `~${monthlyGenKWh.toLocaleString('en-IN')} kWh/mo avg`;
    if (this.annualGenOut) this.annualGenOut.textContent = `${annualGenKWh.toLocaleString('en-IN')} kWh/yr`;
    if (this.genSourceLabelOut) this.genSourceLabelOut.textContent = '12-month seasonal estimate';
    if (this.panelCountOut) this.panelCountOut.textContent = `${panelCount.toLocaleString('en-IN')} Units`;
    if (this.roofUsedOut) this.roofUsedOut.textContent = `~${requiredSqFt.toLocaleString('en-IN')} sq.ft (${panelWattage} Wp)`;
    if (this.monthlySavingsOut) this.monthlySavingsOut.textContent = `${this.formatINR(monthlySavings)}/mo`;
    if (this.annualSavingsOut) this.annualSavingsOut.textContent = `${this.formatINR(annualSavings)}/yr`;
    if (this.paybackPeriodOut) this.paybackPeriodOut.textContent = `${paybackYears} Years`;
    if (this.annualRoiOut) this.annualRoiOut.textContent = `~${annualRoiPct}% Yr-1 ROI (after O&M)`;

    if (this.selfSavingsOut) this.selfSavingsOut.textContent = `${this.formatINR(selfSavings)} (${selfConsumedUnits} kWh @ ₹${importTariff})`;
    if (this.exportCreditOut) this.exportCreditOut.textContent = `${this.formatINR(exportCredit)} (${exportedUnits} kWh @ ₹${exportTariff})`;
    if (this.postSolarBillOut) this.postSolarBillOut.textContent = `${this.formatINR(postSolarBill)}/mo (incl. fixed)`;

    if (this.grossCostOut) this.grossCostOut.textContent = this.formatINR(grossCost);
    if (this.incentiveLabelOut) this.incentiveLabelOut.textContent = subsidyInfo.label;
    if (this.subsidyValueOut) {
      this.subsidyValueOut.textContent = subsidyInfo.amount > 0 ? `-${this.formatINR(subsidyInfo.amount)}` : '₹0 (Not Applicable)';
    }
    if (this.subsidyNoteOut) this.subsidyNoteOut.textContent = subsidyInfo.note;
    if (this.subsidyDisclaimerOut && this.config.subsidy?.disclaimer) {
      this.subsidyDisclaimerOut.textContent = this.config.subsidy.disclaimer;
    }
    if (this.netCostOut) this.netCostOut.textContent = this.formatINR(netCost);
    if (this.lifetimeSavingsOut) this.lifetimeSavingsOut.textContent = this.formatINR(lifetimeNet);

    if (this.costBreakdownGrid) {
      const items = [
        ['Solar Modules', Math.round(baseCost * (shares.modules || 0.44))],
        ['Inverter / PCU', Math.round(baseCost * (shares.inverter || 0.14))],
        ['Mounting Structure', Math.round(baseCost * (shares.mountingStructure || 0.1))],
        ['AC/DC Cables', Math.round(baseCost * (shares.cables || 0.06))],
        ['Protection Devices', Math.round(baseCost * (shares.protectionDevices || 0.05))],
        ['Earthing & Lightning', Math.round(baseCost * (shares.earthingLightning || 0.04))],
        ['Install & Commissioning', Math.round(baseCost * (shares.installationCommissioning || 0.12))],
        ['Net Meter & Approvals', Math.round(baseCost * (shares.netMeterOther || 0.05))]
      ];
      if (batteryCost > 0) items.push(['Lithium Battery (BESS)', batteryCost]);
      this.costBreakdownGrid.innerHTML = items
        .map(([k, v]) => `<div><span class="text-[#64748B]">${k}:</span> <strong class="text-[#06265C]">${this.formatINR(v)}</strong></div>`)
        .join('');
    }

    if (this.projectionAssumptionsOut) {
      this.projectionAssumptionsOut.textContent = `25-Yr Indicative Total Generation: ${Math.round(total25Energy).toLocaleString('en-IN')} kWh • Assumptions: ${(degradation * 100).toFixed(2)}%/yr degradation, ${(inflation * 100).toFixed(1)}%/yr tariff escalation, ₹${(Number(this.config.annualOmCostPerKw) ?? 600).toLocaleString('en-IN')}/kW/yr O&M.`;
    }

    if (this.eligibilityBox) this.eligibilityBox.textContent = cat.eligibilityNote;

    this.lastResult = {
      category: cat.label,
      state: stateName,
      capacityKw,
      spaceLabel,
      availSqFt,
      requiredSqFt,
      grossCost: this.formatINR(grossCost),
      subsidy: subsidyInfo.amount > 0 ? this.formatINR(subsidyInfo.amount) : '₹0 (Not Applicable)',
      netCost: this.formatINR(netCost)
    };

    this.updateWhatsAppLink();

    // Optional live NREL PVWatts v8 enhancement when API key is configured on backend
    if (this.config.pvwattsConfigured) {
      clearTimeout(this.pvwattsTimer);
      this.pvwattsTimer = setTimeout(() => this.fetchBackendPvWatts(catKey, stateName, capacityKw), 450);
    }
  }

  async fetchBackendPvWatts(categoryKey, state, capacityKw) {
    try {
      const res = await fetch('/api/calculator/estimate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ categoryKey, state, capacityKw })
      });
      if (!res.ok) return;
      const data = await res.json();
      const est = data?.estimate;
      if (est && est.estimationSource === 'nrel-pvwatts-v8') {
        if (this.dailyGenOut) this.dailyGenOut.textContent = `${est.generation.dailyKwh} kWh`;
        if (this.monthlyGenOut) this.monthlyGenOut.textContent = `${est.generation.monthlyKwh.toLocaleString('en-IN')} kWh/mo avg`;
        if (this.annualGenOut) this.annualGenOut.textContent = `${est.generation.annualKwh.toLocaleString('en-IN')} kWh`;
        if (this.genSourceLabelOut) this.genSourceLabelOut.textContent = 'NREL PVWatts v8 Simulation';
      }
    } catch (_) {}
  }

  updateWhatsAppLink() {
    if (!this.waBtn || !this.lastResult) return;
    const r = this.lastResult;
    const waDigits = window.__JSN_CONTACT__?.waDigits || '919289044454';
    const name = this.leadForm?.elements?.['name']?.value?.trim() || 'Customer';
    const msg = [
      'Hello JSN Renewable Energy, I would like a Solar Proposal:',
      `Name: ${name}`,
      `Category: ${r.category}`,
      `State: ${r.state}`,
      `Capacity: ${r.capacityKw} kW`,
      `Install Area: ${r.spaceLabel}${r.availSqFt > 0 ? ` (~${r.availSqFt.toLocaleString('en-IN')} sq.ft avail., needs ~${r.requiredSqFt.toLocaleString('en-IN')} sq.ft)` : ` (~${r.requiredSqFt.toLocaleString('en-IN')} sq.ft req.)`}`,
      `Est. Cost: ${r.grossCost}`,
      `Est. Subsidy: ${r.subsidy}`,
      `Est. Net Investment: ${r.netCost}`
    ].join('\n');
    this.waBtn.href = `https://wa.me/${waDigits}?text=${encodeURIComponent(msg)}`;
  }

  async handleLeadSubmit(e) {
    e.preventDefault();
    if (!this.lastResult) this.updateCalculation();
    this.leadSuccess?.classList.add('hidden');
    this.leadError?.classList.add('hidden');

    const fd = new FormData(this.leadForm);
    const name = String(fd.get('name') || '').trim();
    const rawPhone = String(fd.get('phone') || '').trim();
    const email = String(fd.get('email') || '').trim();
    const website = String(fd.get('website') || '').trim();
    const turnstileToken = this.leadForm.querySelector('[name="cf-turnstile-response"]')?.value || '';

    const phoneDigits = typeof window.normalizeInPhoneDigits === 'function'
      ? window.normalizeInPhoneDigits(rawPhone)
      : rawPhone.replace(/\D/g, '').slice(-10);
    if (!/^[6-9]\d{9}$/.test(phoneDigits)) {
      if (this.leadError) {
        this.leadError.textContent = 'Please enter a valid 10-digit Indian mobile number (starting with 6–9).';
        this.leadError.classList.remove('hidden');
      }
      return;
    }

    const submitBtn = this.leadForm.querySelector('button[type="submit"]');
    const originalText = submitBtn ? submitBtn.innerHTML : '';
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin"></i> Submitting...';
    }

    const r = this.lastResult;
    const utm = typeof window.jsnGetUtmPayload === 'function' ? window.jsnGetUtmPayload() : {};
    if (typeof window.jsnTrackEvent === 'function') {
      window.jsnTrackEvent('form_submit', { form_name: 'solar_calculator', category: r.category, capacity_kw: r.capacityKw });
    }

    try {
      const res = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          phone: `+91${phoneDigits}`,
          email,
          cityState: r.state,
          requirement: `${r.category} | ${r.capacityKw} kW | ${r.spaceLabel}${r.availSqFt > 0 ? ` ${r.availSqFt} sq.ft` : ''} | Cost: ${r.grossCost} | Subsidy: ${r.subsidy}`,
          monthlyBill: `${r.capacityKw} kW`,
          website,
          turnstileToken,
          source: 'calculator',
          ...utm
        })
      });
      const data = await res.json();
      if (res.ok) {
        const lid = data.lead?.id || '';
        window.location.href = `/thank-you?source=calculator&leadId=${encodeURIComponent(lid)}&category=${encodeURIComponent(r.category)}`;
        return;
      } else if (this.leadError) {
        this.leadError.textContent = data.error || 'Could not submit quote request.';
        this.leadError.classList.remove('hidden');
      }
    } catch (_) {
      if (this.leadError) {
        this.leadError.textContent = 'Network error. Please try again or use WhatsApp Quote.';
        this.leadError.classList.remove('hidden');
      }
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalText;
      }
    }
  }
}

document.addEventListener('DOMContentLoaded', () => {
  window.jsnCalculator = new SolarCalculator();
});
