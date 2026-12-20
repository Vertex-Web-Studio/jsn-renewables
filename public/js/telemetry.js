/**
 * JSN Renewable Live SCADA Telemetry & Sun Simulator Engine
 */

class TelemetrySystem {
  constructor() {
    this.fleetBaseMW = 48.72;
    this.todayYieldBaseKWh = 284910;
    this.lifetimeBaseGWh = 1.842;
    this.telemetryTimer = null;
    this.sparklineChart = null;
    this.weatherFactor = 1.0; // 1.0 Clear, 0.65 Cloudy, 0.25 Overcast
    this.timeOfDayHours = 13.5; // default 1:30 PM

    this.init();
  }

  init() {
    this.initTelemetryPusher();
    this.initSparkline();
    this.initSunSimulator();
    this.initBeforeAfterSlider();
  }

  /* ---------------- SCADA LIVE FEED ---------------- */
  initTelemetryPusher() {
    const liveMWEl = document.getElementById('scadaLiveMW');
    const liveYieldEl = document.getElementById('scadaTodayYield');
    const liveLifetimeEl = document.getElementById('scadaLifetime');
    const liveFreqEl = document.getElementById('scadaGridFreq');
    const liveTempEl = document.getElementById('scadaPanelTemp');

    if (!liveMWEl) return;

    this.telemetryTimer = setInterval(() => {
      // Small realistic fluctuations
      const deltaMW = (Math.random() - 0.48) * 0.18;
      const currentMW = Math.max(12, this.fleetBaseMW + deltaMW);
      this.fleetBaseMW = currentMW;

      // Increment yield slightly
      this.todayYieldBaseKWh += Math.round(Math.random() * 8 + 4);

      // Grid freq between 49.98 and 50.03 Hz
      const freq = (50.00 + (Math.random() * 0.04 - 0.02)).toFixed(2);
      const pTemp = (44.5 + (Math.random() * 1.5 - 0.7)).toFixed(1);

      liveMWEl.textContent = `${currentMW.toFixed(2)} MW`;
      if (liveYieldEl) liveYieldEl.textContent = `${this.todayYieldBaseKWh.toLocaleString()} kWh`;
      if (liveLifetimeEl) liveLifetimeEl.textContent = `${this.lifetimeBaseGWh.toFixed(3)} GWh`;
      if (liveFreqEl) liveFreqEl.textContent = `${freq} Hz`;
      if (liveTempEl) liveTempEl.textContent = `${pTemp}°C`;

      // Update sparkline
      if (this.sparklineChart) {
        const data = this.sparklineChart.data.datasets[0].data;
        data.shift();
        data.push(parseFloat(currentMW.toFixed(2)));
        this.sparklineChart.update('none');
      }
    }, 2200);
  }

  initSparkline() {
    const ctx = document.getElementById('telemetrySparkline');
    if (!ctx || typeof Chart === 'undefined') return;

    const initialData = [46.2, 47.1, 47.8, 48.2, 48.5, 48.3, 48.7, 48.9, 48.6, 48.8, 48.72];
    const labels = initialData.map((_, i) => `${i * 2}s ago`);

    this.sparklineChart = new Chart(ctx, {
      type: 'line',
      data: {
        labels: labels,
        datasets: [{
          data: initialData,
          borderColor: '#00d2ff',
          backgroundColor: 'rgba(0, 210, 255, 0.12)',
          fill: true,
          tension: 0.4,
          borderWidth: 2,
          pointRadius: 0
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false }, tooltip: { enabled: false } },
        scales: {
          x: { display: false },
          y: {
            display: false,
            min: 44,
            max: 52
          }
        }
      }
    });
  }

  /* ---------------- SUN SIMULATOR (CRAZY FEATURE 2) ---------------- */
  initSunSimulator() {
    const sunSlider = document.getElementById('sunTimeSlider');
    const timeDisplay = document.getElementById('sunTimeDisplay');
    const irradianceDisplay = document.getElementById('sunIrradianceDisplay');
    const outputPowerDisplay = document.getElementById('sunOutputPower');
    const sunElevationDisplay = document.getElementById('sunElevationDisplay');
    const sunIcon = document.getElementById('sunMovingIcon');

    if (!sunSlider) return;

    const updateSun = () => {
      const val = parseFloat(sunSlider.value); // 0 to 24
      this.timeOfDayHours = val;

      const hrs = Math.floor(val);
      const mins = Math.round((val - hrs) * 60);
      const timeStr = `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}`;
      if (timeDisplay) timeDisplay.textContent = timeStr;

      // Sun calculation: rises at 6am, peaks at 12pm, sets at 18pm
      let elevationDeg = 0;
      let rawIrradiance = 0; // W/m2

      if (val >= 6 && val <= 18) {
        // Solar elevation: sin curve between 6 and 18
        const angleRad = ((val - 6) / 12) * Math.PI;
        elevationDeg = Math.sin(angleRad) * 78; // max 78 deg elevation
        rawIrradiance = Math.sin(angleRad) * 1020 * this.weatherFactor;
      } else {
        elevationDeg = 0;
        rawIrradiance = 0;
      }

      // 100 kW reference installation output
      const peakKw = 100;
      // Inverter efficiency ~ 98.2%, bifacial rear gain ~ 15%
      const currentKw = ((rawIrradiance / 1000) * peakKw * 1.15 * 0.98).toFixed(1);

      if (irradianceDisplay) irradianceDisplay.textContent = `${Math.round(rawIrradiance)} W/m²`;
      if (outputPowerDisplay) outputPowerDisplay.textContent = `${currentKw} kW`;
      if (sunElevationDisplay) sunElevationDisplay.textContent = `${Math.round(elevationDeg)}°`;

      // Visual movement of sun icon across sky arc
      if (sunIcon) {
        const percent = ((val - 6) / 12) * 100;
        const clampedPercent = Math.max(0, Math.min(100, percent));
        sunIcon.style.left = `${clampedPercent}%`;
        const arcY = Math.sin((clampedPercent / 100) * Math.PI) * 45;
        sunIcon.style.bottom = `${arcY + 10}px`;
        sunIcon.style.opacity = (val >= 5.8 && val <= 18.2) ? '1' : '0.2';
      }
    };

    sunSlider.addEventListener('input', updateSun);
    updateSun();

    // Weather condition pills
    const weatherPills = document.querySelectorAll('.weather-condition-btn');
    weatherPills.forEach(btn => {
      btn.addEventListener('click', () => {
        weatherPills.forEach(b => b.classList.remove('bg-cyan-500/20', 'border-cyan-400', 'text-cyan-400'));
        btn.classList.add('bg-cyan-500/20', 'border-cyan-400', 'text-cyan-400');
        this.weatherFactor = parseFloat(btn.dataset.factor || '1.0');
        updateSun();
      });
    });
  }

  /* ---------------- BEFORE & AFTER ROOF SLIDER ---------------- */
  initBeforeAfterSlider() {
    const container = document.getElementById('roofComparisonBox');
    const beforeLayer = document.getElementById('roofBeforeLayer');
    const handle = document.getElementById('roofComparisonHandle');

    if (!container || !beforeLayer || !handle) return;

    let isDragging = false;

    const setPosition = (xPos) => {
      const rect = container.getBoundingClientRect();
      let offsetX = xPos - rect.left;
      if (offsetX < 0) offsetX = 0;
      if (offsetX > rect.width) offsetX = rect.width;
      const percentage = (offsetX / rect.width) * 100;

      beforeLayer.style.width = `${percentage}%`;
      handle.style.left = `${percentage}%`;
    };

    const onMove = (e) => {
      if (!isDragging) return;
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      setPosition(clientX);
    };

    const startDrag = () => { isDragging = true; };
    const stopDrag = () => { isDragging = false; };

    handle.addEventListener('mousedown', startDrag);
    container.addEventListener('mousedown', (e) => { startDrag(); onMove(e); });
    window.addEventListener('mouseup', stopDrag);
    window.addEventListener('mousemove', onMove);

    handle.addEventListener('touchstart', startDrag, { passive: true });
    container.addEventListener('touchstart', (e) => { startDrag(); onMove(e); }, { passive: true });
    window.addEventListener('touchend', stopDrag);
    window.addEventListener('touchmove', onMove, { passive: true });
  }
}

document.addEventListener('DOMContentLoaded', () => {
  window.telemetrySystem = new TelemetrySystem();
});
