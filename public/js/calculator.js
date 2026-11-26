/**
 * JSN Renewable Solar ROI & Savings Calculator Engine
 * Graph-free engineering & financial estimator aligned with Indian solar EPC benchmarks.
 */

class SolarCalculator {
  constructor() {
    this.currency = 'INR';
    this.currencySymbols = { INR: '₹', USD: '$', EUR: '€' };
    this.rates = {
      INR: {
        billMin: 3000,
        billMax: 300000,
        billDefault: 18000,
        billStep: 1000,
        batteryPerKWp: 18000,
        categories: {
          residential: { tariffPerKWh: 7.5, costPerKWp: 54000, costLargePerKWp: 49000, efficiencyFactor: 1.0, incentiveLabel: 'PM Surya Ghar Subsidy' },
          commercial: { tariffPerKWh: 9.5, costPerKWp: 48000, costLargePerKWp: 45000, efficiencyFactor: 1.04, incentiveLabel: 'AD Tax Benefit (40%)' },
          industrial: { tariffPerKWh: 8.5, costPerKWp: 44000, costLargePerKWp: 41000, efficiencyFactor: 1.08, incentiveLabel: 'AD Tax Benefit (40%)' }
        }
      },
      USD: {
        billMin: 80,
        billMax: 5000,
        billDefault: 280,
        billStep: 20,
        batteryPerKWp: 550,
        categories: {
          residential: { tariffPerKWh: 0.18, costPerKWp: 1800, costLargePerKWp: 1650, efficiencyFactor: 1.0, incentiveLabel: 'Federal ITC (30%)' },
          commercial: { tariffPerKWh: 0.16, costPerKWp: 1650, costLargePerKWp: 1500, efficiencyFactor: 1.04, incentiveLabel: 'ITC + MACRS Benefit' },
          industrial: { tariffPerKWh: 0.14, costPerKWp: 1500, costLargePerKWp: 1380, efficiencyFactor: 1.08, incentiveLabel: 'ITC + MACRS Benefit' }
        }
      },
      EUR: {
        billMin: 70,
        billMax: 4500,
        billDefault: 240,
        billStep: 20,
        batteryPerKWp: 500,
        categories: {
          residential: { tariffPerKWh: 0.26, costPerKWp: 1650, costLargePerKWp: 1500, efficiencyFactor: 1.0, incentiveLabel: 'Solar Rebate Est.' },
          commercial: { tariffPerKWh: 0.22, costPerKWp: 1500, costLargePerKWp: 1380, efficiencyFactor: 1.04, incentiveLabel: 'Tax Depreciation Est.' },
          industrial: { tariffPerKWh: 0.19, costPerKWp: 1380, costLargePerKWp: 1250, efficiencyFactor: 1.08, incentiveLabel: 'Tax Depreciation Est.' }
        }
      }
    };

    this.init();
  }

  init() {
    this.cacheElements();
    if (!this.billSlider) return;

    const section = document.getElementById('calculator');
    this.yieldPerKwYear = parseFloat(section?.dataset.yieldPerKw) || 1400;
    this.sqFtPerKw = parseFloat(section?.dataset.sqftPerKw) || 100;

    this.bindEvents();
    this.updateCalculation();
  }

  cacheElements() {
    this.billSlider = document.getElementById('calcBillSlider');
    this.billValueDisplay = document.getElementById('calcBillDisplay');
    this.roofSlider = document.getElementById('calcRoofSlider');
    this.roofValueDisplay = document.getElementById('calcRoofDisplay');
    this.propertySelect = document.getElementById('calcPropertyType');
    this.batteryToggle = document.getElementById('calcBatteryToggle');
    this.currencySelect = document.getElementById('calcCurrency');

    // Outputs
    this.systemSizeOut = document.getElementById('calcSystemSize');
    this.roofUsedOut = document.getElementById('calcRoofUsed');
    this.roofWarningEl = document.getElementById('calcRoofWarning');
    this.monthlySavingsOut = document.getElementById('calcMonthlySavings');
    this.annualSavingsOut = document.getElementById('calcAnnualSavings');
    this.annualGenOut = document.getElementById('calcAnnualGen');
    this.paybackPeriodOut = document.getElementById('calcPaybackPeriod');
    this.annualRoiOut = document.getElementById('calcAnnualRoi');
    this.grossCostOut = document.getElementById('calcGrossCost');
    this.incentiveLabelOut = document.getElementById('calcIncentiveLabel');
    this.subsidyValueOut = document.getElementById('calcSubsidyValue');
    this.netCostOut = document.getElementById('calcNetCost');
    this.lifetimeSavingsOut = document.getElementById('calcLifetimeSavings');
    this.co2OffsetOut = document.getElementById('calcCo2Offset');
    this.treesPlantedOut = document.getElementById('calcTreesPlanted');
  }

  bindEvents() {
    this.billSlider.addEventListener('input', () => this.updateCalculation());
    this.roofSlider.addEventListener('input', () => this.updateCalculation());
    this.propertySelect.addEventListener('change', () => this.updateCalculation());
    this.batteryToggle.addEventListener('change', () => this.updateCalculation());

    if (this.currencySelect) {
      this.currencySelect.addEventListener('change', (e) => {
        this.setCurrency(e.target.value);
      });
    }

    const claimBtn = document.getElementById('calcClaimBtn');
    if (claimBtn) {
      claimBtn.addEventListener('click', () => {
        const modal = document.getElementById('quoteModal');
        if (modal) {
          modal.classList.remove('hidden');
          const quoteBillInput = document.getElementById('quoteBillInput');
          if (quoteBillInput) quoteBillInput.value = this.billSlider.value;
        } else {
          const bill = encodeURIComponent(this.billSlider.value);
          const cat = encodeURIComponent(this.propertySelect.value);
          window.location.href = `/contact?bill=${bill}&category=${cat}`;
        }
      });
    }
  }

  setCurrency(curr) {
    if (!this.rates[curr]) return;
    this.currency = curr;
    const cfg = this.rates[curr];
    this.billSlider.min = cfg.billMin;
    this.billSlider.max = cfg.billMax;
    this.billSlider.step = cfg.billStep;
    this.billSlider.value = cfg.billDefault;
    this.updateCalculation();
  }

  formatMoney(num) {
    const symbol = this.currencySymbols[this.currency];
    if (this.currency === 'INR') {
      if (num >= 10000000) return `${symbol}${(num / 10000000).toFixed(2)} Cr`;
      if (num >= 100000) return `${symbol}${(num / 100000).toFixed(2)} Lakh`;
      return `${symbol}${Math.round(num).toLocaleString('en-IN')}`;
    }
    return `${symbol}${Math.round(num).toLocaleString('en-US')}`;
  }

  calculateIncentive(propType, kWp, baseCapex) {
    if (this.currency === 'INR') {
      if (propType === 'residential') {
        // PM Surya Ghar Muft Bijli Yojana: ₹30k/kW up to 2 kW + ₹18k for 3rd kW (max ₹78,000)
        if (kWp <= 2) return Math.round(kWp * 30000);
        if (kWp <= 3) return Math.round(60000 + (kWp - 2) * 18000);
        return 78000;
      }
      // Commercial & Industrial: 40% Accelerated Depreciation effective tax shield (~12% of capex)
      return Math.round(baseCapex * 0.12);
    }
    return Math.round(baseCapex * (propType === 'residential' ? 0.30 : 0.35));
  }

  updateCalculation() {
    const bill = parseFloat(this.billSlider.value) || 0;
    const roofArea = parseFloat(this.roofSlider.value) || 0;
    const propType = this.propertySelect.value in this.rates[this.currency].categories
      ? this.propertySelect.value
      : 'commercial';
    const hasBattery = this.batteryToggle.checked;

    const currCfg = this.rates[this.currency];
    const catCfg = currCfg.categories[propType];

    this.billValueDisplay.textContent = this.formatMoney(bill);
    this.roofValueDisplay.textContent = `${roofArea.toLocaleString('en-IN')} sq.ft`;

    // Generation & sizing aligned with engineering basis (~1400 kWh/kWp/yr, ~100 sq.ft/kWp)
    const monthlyYieldPerKWp = (this.yieldPerKwYear / 12) * catCfg.efficiencyFactor;
    const monthlyUnits = bill / catCfg.tariffPerKWh;
    const neededSystemKWp = monthlyUnits / monthlyYieldPerKWp;
    const maxSystemByRoof = roofArea / this.sqFtPerKw;

    const roofLimited = neededSystemKWp > maxSystemByRoof;
    const recommendedKWp = Math.max(1, Math.round(Math.min(neededSystemKWp, maxSystemByRoof) * 10) / 10);
    const requiredRoofSqFt = Math.round(recommendedKWp * this.sqFtPerKw);

    if (this.roofWarningEl) {
      this.roofWarningEl.classList.toggle('hidden', !roofLimited);
    }

    // Generation & bill savings (capped at 92% of bill due to fixed DISCOM charges)
    const annualGenKWh = Math.round(recommendedKWp * this.yieldPerKwYear * catCfg.efficiencyFactor);
    const genMonthlyKWh = annualGenKWh / 12;
    const rawSavingsMonthly = Math.min(bill * 0.92, genMonthlyKWh * catCfg.tariffPerKWh);
    const annualSavings = rawSavingsMonthly * 12;

    // Capital cost, incentive, and net investment
    const unitCost = recommendedKWp > 3 ? catCfg.costLargePerKWp : catCfg.costPerKWp;
    let baseCapex = recommendedKWp * unitCost;
    if (hasBattery) baseCapex += recommendedKWp * currCfg.batteryPerKWp;

    const incentiveAmount = this.calculateIncentive(propType, recommendedKWp, baseCapex);
    const netCost = Math.max(0, baseCapex - incentiveAmount);

    // Payback & First-Year ROI
    const paybackYears = annualSavings > 0 ? (netCost / annualSavings).toFixed(1) : '—';
    const annualRoiPct = netCost > 0 ? ((annualSavings / netCost) * 100).toFixed(0) : '0';

    // 25-Year cumulative net savings (4.5% tariff escalation, 0.5% annual degradation)
    let cumulativeSavings = 0;
    for (let yr = 1; yr <= 25; yr++) {
      const inflationMult = Math.pow(1.045, yr - 1);
      const degradationMult = Math.pow(0.995, yr - 1);
      cumulativeSavings += annualSavings * inflationMult * degradationMult;
    }
    const lifetimeNetProfit = Math.max(0, cumulativeSavings - netCost);

    // Environmental impact (0.82 kg CO2/kWh India grid factor; ~22 kg CO2/tree/yr)
    const co2TonsAnnual = ((annualGenKWh * 0.82) / 1000).toFixed(1);
    const treesEquivalent = Math.round(parseFloat(co2TonsAnnual) * 45);

    // Render outputs
    this.systemSizeOut.textContent = `${recommendedKWp.toFixed(1)} kWp`;
    if (this.roofUsedOut) this.roofUsedOut.textContent = `~${requiredRoofSqFt.toLocaleString('en-IN')} sq.ft roof`;
    this.monthlySavingsOut.textContent = this.formatMoney(rawSavingsMonthly);
    this.annualSavingsOut.textContent = this.formatMoney(annualSavings);
    if (this.annualGenOut) this.annualGenOut.textContent = `~${annualGenKWh.toLocaleString('en-IN')} kWh/yr`;
    this.paybackPeriodOut.textContent = `${paybackYears} Years`;
    if (this.annualRoiOut) this.annualRoiOut.textContent = `~${annualRoiPct}% Annual ROI`;

    if (this.grossCostOut) this.grossCostOut.textContent = this.formatMoney(baseCapex);
    if (this.incentiveLabelOut) this.incentiveLabelOut.textContent = catCfg.incentiveLabel;
    if (this.subsidyValueOut) this.subsidyValueOut.textContent = `-${this.formatMoney(incentiveAmount)}`;
    if (this.netCostOut) this.netCostOut.textContent = this.formatMoney(netCost);

    this.lifetimeSavingsOut.textContent = this.formatMoney(lifetimeNetProfit);
    this.co2OffsetOut.textContent = `${co2TonsAnnual} Tons/yr`;
    this.treesPlantedOut.textContent = `${treesEquivalent.toLocaleString('en-IN')} Trees/yr`;
  }
}

document.addEventListener('DOMContentLoaded', () => {
  window.solarCalc = new SolarCalculator();
});
