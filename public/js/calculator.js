/**
 * JSN Renewable Energy — Solar Savings, RWA & PM Surya Ghar Subsidy Calculator
 * Single-source-of-truth configuration injected from backend (#solarConfigData).
 */

class SolarCalculator {
  constructor() {
    const raw = document.getElementById('solarConfigData')?.textContent || '{}';
    this.config = JSON.parse(raw);
    this.categories = new Map((this.config.categories || []).map((c) => [c.key, c]));
    this.specialStates = new Set(this.config.specialStates || []);
    this.lastResult = null;
    this.init();
  }

  init() {
    this.cacheElements();
    if (!this.propertySelect || !this.capacityInput) return;
    this.bindEvents();
    this.updateCalculation();
  }

  cacheElements() {
    this.propertySelect = document.getElementById('calcPropertyType');
    this.stateSelect = document.getElementById('calcState');
    this.standardBox = document.getElementById('calcStandardCapacityBox');
    this.capacityInput = document.getElementById('calcCapacityInput');
    this.capacityBadge = document.getElementById('calcCapacityBadge');
    this.capMinusBtn = document.getElementById('calcCapMinus');
    this.capPlusBtn = document.getElementById('calcCapPlus');
    this.presetBtns = document.querySelectorAll('.calc-cap-preset');

    this.rwaBox = document.getElementById('calcRwaBox');
    this.rwaHousesInput = document.getElementById('calcRwaHouses');
    this.rwaCapacityInput = document.getElementById('calcRwaCapacity');
    this.rwaLimitInfo = document.getElementById('calcRwaLimitInfo');

    this.batteryToggle = document.getElementById('calcBatteryToggle');
    this.eligibilityBox = document.getElementById('calcEligibilityBox');

    // Outputs
    this.selectedCatOut = document.getElementById('calcSelectedCategoryOut');
    this.systemSizeOut = document.getElementById('calcSystemSize');
    this.monthlyGenOut = document.getElementById('calcMonthlyGen');
    this.annualGenOut = document.getElementById('calcAnnualGen');
    this.monthlySavingsOut = document.getElementById('calcMonthlySavings');
    this.annualSavingsOut = document.getElementById('calcAnnualSavings');
    this.roofUsedOut = document.getElementById('calcRoofUsed');
    this.paybackPeriodOut = document.getElementById('calcPaybackPeriod');
    this.annualRoiOut = document.getElementById('calcAnnualRoi');
    this.grossCostOut = document.getElementById('calcGrossCost');
    this.incentiveLabelOut = document.getElementById('calcIncentiveLabel');
    this.subsidyValueOut = document.getElementById('calcSubsidyValue');
    this.subsidyNoteOut = document.getElementById('calcSubsidyNote');
    this.netCostOut = document.getElementById('calcNetCost');
    this.lifetimeSavingsOut = document.getElementById('calcLifetimeSavings');

    // Quote Form
    this.leadForm = document.getElementById('calcLeadForm');
    this.leadSuccess = document.getElementById('calcLeadSuccess');
    this.leadError = document.getElementById('calcLeadError');
    this.waBtn = document.getElementById('calcWhatsAppBtn');
  }

  bindEvents() {
    this.propertySelect.addEventListener('change', () => this.updateCalculation());
    this.stateSelect.addEventListener('change', () => this.updateCalculation());
    this.batteryToggle?.addEventListener('change', () => this.updateCalculation());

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

    if (this.leadForm) {
      this.leadForm.addEventListener('submit', (e) => this.handleLeadSubmit(e));
    }
  }

  formatINR(num) {
    if (num >= 10000000) return `₹${(num / 10000000).toFixed(2)} Cr`;
    if (num >= 100000) return `₹${(num / 100000).toFixed(2)} Lakh`;
    return `₹${Math.round(num).toLocaleString('en-IN')}`;
  }

  calculateSubsidy(cat, stateName, capacityKw, rwaHouses) {
    const subCfg = this.config.subsidy || {};
    const isSpecial = this.specialStates.has(stateName);
    const tierCfg = isSpecial ? (subCfg.special || {}) : (subCfg.general || {});

    if (cat.eligibleForResidentialCfa) {
      const t1 = Number(tierCfg.tier1Rate) || 30000;
      const t2 = Number(tierCfg.tier2Rate) || 18000;
      const maxCfa = Number(tierCfg.maxCfa) || 78000;
      const raw = t1 * Math.min(capacityKw, 2) + t2 * Math.min(Math.max(capacityKw - 2, 0), 1);
      const cfa = Math.min(maxCfa, Math.round(raw));
      return {
        amount: cfa,
        label: isSpecial ? 'Est. PM Surya Ghar CFA (Special)' : 'Est. PM Surya Ghar CFA',
        note: 'Indicative central subsidy, subject to MNRE & DISCOM approval'
      };
    }

    if (cat.eligibleForRwaCfa) {
      const perKw = Number(tierCfg.rwaRatePerKw) || 18000;
      const maxCap = Number(subCfg.rwaMaxCapacityKw) || 500;
      const kwPerHouse = Number(subCfg.rwaKwPerHouse) || 3;
      const maxEligibleKw = Math.min(maxCap, Math.max(1, rwaHouses) * kwPerHouse);
      const eligibleKw = Math.min(capacityKw, maxEligibleKw);
      const cfa = Math.round(perKw * eligibleKw);
      return {
        amount: cfa,
        maxEligibleKw,
        label: isSpecial ? 'Est. RWA Common CFA (Special)' : 'Est. RWA Common CFA',
        note: `Indicative CFA on ${eligibleKw} kW (max ${maxEligibleKw} kW limit), subject to approval`
      };
    }

    if (cat.isKusum) {
      return {
        amount: 0,
        label: 'PM Surya Ghar CFA',
        note: 'Separate agricultural scheme (PM-KUSUM); residential CFA not applied'
      };
    }

    return {
      amount: 0,
      label: 'PM Surya Ghar CFA',
      note: 'Not applicable to this customer category'
    };
  }

  updateCalculation() {
    const catKey = this.propertySelect.value;
    const cat = this.categories.get(catKey) || this.categories.values().next().value;
    const stateName = this.stateSelect.value;
    const hasBattery = Boolean(this.batteryToggle?.checked);
    const isRwa = Boolean(cat.eligibleForRwaCfa);

    this.standardBox?.classList.toggle('hidden', isRwa);
    this.rwaBox?.classList.toggle('hidden', !isRwa);

    let capacityKw = Math.max(1, parseFloat(this.capacityInput.value) || 1);
    let rwaHouses = 40;
    if (isRwa) {
      rwaHouses = Math.max(1, parseInt(this.rwaHousesInput?.value || '40', 10));
      capacityKw = Math.max(1, parseFloat(this.rwaCapacityInput?.value || '60'));
    }

    // Highlight active preset button
    this.presetBtns.forEach((btn) => {
      const match = !isRwa && parseFloat(btn.dataset.capPreset) === capacityKw;
      btn.classList.toggle('bg-[#06265C]', match);
      btn.classList.toggle('text-white', match);
      btn.classList.toggle('border-[#06265C]', match);
    });

    const yieldPerKwYear = Number(this.config.yieldPerKwYear) || 1400;
    const sqFtPerKw = Number(this.config.sqFtPerKw) || 100;
    const batteryPerKw = Number(this.config.batteryCostPerKw) || 18000;
    const inflation = Number(this.config.tariffInflationRate) || 0.045;
    const degradation = Number(this.config.annualDegradationRate) || 0.005;

    const annualGenKWh = Math.round(capacityKw * yieldPerKwYear * (cat.efficiencyFactor || 1));
    const monthlyGenKWh = Math.round(annualGenKWh / 12);
    const monthlySavings = Math.round(monthlyGenKWh * (cat.tariffPerKWh || 8));
    const annualSavings = monthlySavings * 12;

    const unitCost = capacityKw > 3 ? (cat.costLargePerKWp || 45000) : (cat.costPerKWp || 50000);
    let grossCost = Math.round(capacityKw * unitCost);
    if (hasBattery) grossCost += Math.round(capacityKw * batteryPerKw);

    const subsidyInfo = this.calculateSubsidy(cat, stateName, capacityKw, rwaHouses);
    const netCost = Math.max(0, grossCost - subsidyInfo.amount);

    const paybackYears = annualSavings > 0 ? (netCost / annualSavings).toFixed(1) : '—';
    const annualRoiPct = netCost > 0 ? Math.round((annualSavings / netCost) * 100) : 0;

    let cumulative = 0;
    for (let yr = 1; yr <= 25; yr++) {
      cumulative += annualSavings * Math.pow(1 + inflation, yr - 1) * Math.pow(1 - degradation, yr - 1);
    }
    const lifetimeNet = Math.max(0, cumulative - netCost);

    if (isRwa && this.rwaLimitInfo) {
      this.rwaLimitInfo.textContent = `Max eligible CFA capacity: up to ${subsidyInfo.maxEligibleKw} kW (3 kW/house, max 500 kW). Common facilities only; excludes individual rooftop installations.`;
    }

    if (this.capacityBadge) this.capacityBadge.textContent = `${capacityKw} kW`;
    if (this.selectedCatOut) this.selectedCatOut.textContent = cat.label;
    if (this.systemSizeOut) this.systemSizeOut.textContent = `${capacityKw} kW`;
    if (this.monthlyGenOut) this.monthlyGenOut.textContent = `${monthlyGenKWh.toLocaleString('en-IN')} kWh`;
    if (this.annualGenOut) this.annualGenOut.textContent = `${annualGenKWh.toLocaleString('en-IN')} kWh/yr`;
    if (this.monthlySavingsOut) this.monthlySavingsOut.textContent = this.formatINR(monthlySavings);
    if (this.annualSavingsOut) this.annualSavingsOut.textContent = this.formatINR(annualSavings);
    if (this.roofUsedOut) this.roofUsedOut.textContent = `~${Math.round(capacityKw * sqFtPerKw).toLocaleString('en-IN')} sq.ft roof`;
    if (this.paybackPeriodOut) this.paybackPeriodOut.textContent = `${paybackYears} Years`;
    if (this.annualRoiOut) this.annualRoiOut.textContent = `~${annualRoiPct}% Annual ROI`;

    if (this.grossCostOut) this.grossCostOut.textContent = this.formatINR(grossCost);
    if (this.incentiveLabelOut) this.incentiveLabelOut.textContent = subsidyInfo.label;
    if (this.subsidyValueOut) {
      this.subsidyValueOut.textContent = subsidyInfo.amount > 0 ? `-${this.formatINR(subsidyInfo.amount)}` : '₹0 (Not Applicable)';
    }
    if (this.subsidyNoteOut) this.subsidyNoteOut.textContent = subsidyInfo.note;
    if (this.netCostOut) this.netCostOut.textContent = this.formatINR(netCost);
    if (this.lifetimeSavingsOut) this.lifetimeSavingsOut.textContent = this.formatINR(lifetimeNet);
    if (this.eligibilityBox) this.eligibilityBox.textContent = cat.eligibilityNote;

    this.lastResult = {
      category: cat.label,
      state: stateName,
      capacityKw,
      grossCost: this.formatINR(grossCost),
      subsidy: subsidyInfo.amount > 0 ? this.formatINR(subsidyInfo.amount) : '₹0 (Not Applicable)',
      netCost: this.formatINR(netCost)
    };

    this.updateWhatsAppLink();
  }

  updateWhatsAppLink() {
    if (!this.waBtn || !this.lastResult) return;
    const r = this.lastResult;
    const name = this.leadForm?.elements?.['name']?.value?.trim() || 'Customer';
    const msg = [
      `Hello JSN Renewable Energy, I would like a Solar Proposal:`,
      `Name: ${name}`,
      `Category: ${r.category}`,
      `State: ${r.state}`,
      `Capacity: ${r.capacityKw} kW`,
      `Est. Cost: ${r.grossCost}`,
      `Est. Subsidy: ${r.subsidy}`,
      `Est. Net Investment: ${r.netCost}`
    ].join('\n');
    this.waBtn.href = `https://wa.me/919289044454?text=${encodeURIComponent(msg)}`;
  }

  async handleLeadSubmit(e) {
    e.preventDefault();
    if (!this.lastResult) return;
    const f = this.leadForm;
    const btn = f.querySelector('button[type="submit"]');
    const orig = btn.innerHTML;

    this.leadSuccess?.classList.add('hidden');
    this.leadError?.classList.add('hidden');

    const rawPhone = f.elements['phone']?.value || '';
    const clean10 = window.normalizeInPhoneDigits ? window.normalizeInPhoneDigits(rawPhone) : rawPhone.replace(/\D/g, '');
    if (!/^[6-9]\d{9}$/.test(clean10)) {
      if (this.leadError) {
        this.leadError.textContent = 'Please enter a valid 10-digit Indian mobile number (starting with 6–9).';
        this.leadError.classList.remove('hidden');
      }
      return;
    }

    btn.disabled = true;
    btn.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin"></i> Saving Quote...';

    const r = this.lastResult;
    try {
      const res = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: f.elements['name'].value,
          phone: `+91${clean10}`,
          email: f.elements['email'].value,
          cityState: r.state,
          requirement: `${r.category} | ${r.capacityKw} kW | Cost: ${r.grossCost} | Subsidy: ${r.subsidy} | Net: ${r.netCost}`,
          monthlyBill: `${r.capacityKw} kW`,
          source: 'pm-surya-ghar-calculator'
        })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        this.updateWhatsAppLink();
        f.reset();
        if (this.leadSuccess) {
          this.leadSuccess.textContent = data.message || 'Quote request saved! Our team will contact you shortly.';
          this.leadSuccess.classList.remove('hidden');
        }
      } else if (this.leadError) {
        this.leadError.textContent = data.error || 'Could not submit quote.';
        this.leadError.classList.remove('hidden');
      }
    } catch (_) {
      if (this.leadError) {
        this.leadError.textContent = 'Network error. Please try again.';
        this.leadError.classList.remove('hidden');
      }
    } finally {
      btn.disabled = false;
      btn.innerHTML = orig;
    }
  }
}

document.addEventListener('DOMContentLoaded', () => {
  window.solarCalc = new SolarCalculator();
});
