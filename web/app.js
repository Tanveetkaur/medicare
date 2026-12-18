(function (global) {
  const {
    loadPatients,
    savePatients,
    resetPatients,
    parseCsv,
    toCsv,
    normalizeRecord,
    formatINR,
    formatINRCompact,
  } = global.MedCare.data;

  const {
    renderDonutChart,
    renderStackedHorizontalBars,
    renderGroupedBars,
    renderHorizontalBars,
  } = global.MedCare.charts;

  const CLINICAL_COLORS = {
    "Relieved": "#059669",
    "Stable - Admitted": "#0284c7",
    "Serious in Bed": "#dc2626",
    "Critical - ICU": "#7f1d1d",
  };

  const FINANCIAL_COLORS = {
    "Critical Deficit": "#dc2626",
    "Partially Paid": "#d97706",
    "Aid Approved": "#2563eb",
    "Fully Paid": "#059669",
  };

  const PRIORITY_ORDER = { Urgent: 1, High: 2, Moderate: 3, None: 4 };

  const state = {
    patients: loadPatients(),
    activeTab: "overview",
    search: "",
    clinical: "ALL",
    diagnosis: "ALL",
    incomeSource: "ALL",
    helpFilter: "ALL",
    financialStatus: "ALL",
    adjustmentPlan: "ALL",
    sortBy: "SeverityScore",
    sortDir: "desc",
  };

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function clinicalBadge(status) {
    if (status === "Relieved") return '<span class="badge badge-relieved">Relieved</span>';
    if (status === "Critical - ICU") return '<span class="badge badge-critical">Critical · ICU</span>';
    if (status === "Serious in Bed") return '<span class="badge badge-serious">Serious in Bed</span>';
    return '<span class="badge badge-stable">Stable · Admitted</span>';
  }

  function financialBadge(status) {
    if (status === "Fully Paid") return '<span class="badge badge-relieved">Fully Paid</span>';
    if (status === "Critical Deficit") return '<span class="badge badge-serious">Critical Deficit</span>';
    if (status === "Aid Approved") return '<span class="badge badge-stable">Aid Approved</span>';
    return '<span class="badge badge-warning">Partially Paid</span>';
  }

  function priorityBadge(priority) {
    if (priority === "Urgent") return '<span class="badge badge-critical">Urgent</span>';
    if (priority === "High") return '<span class="badge badge-serious">High</span>';
    if (priority === "Moderate") return '<span class="badge badge-warning">Moderate</span>';
    return '<span class="badge badge-neutral">None</span>';
  }

  function getFilteredPatients() {
    const q = state.search.trim().toLowerCase();
    return state.patients.filter((p) => {
      if (q) {
        const hay = [
          p.PatientID,
          p.PatientName,
          p.PrimaryDiagnosis,
          p.AttendingDoctor,
          p.WardBed,
          p.CityDistrict,
          p.FamilyIncomeSource,
          p.AdjustmentPlan,
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }

      if (state.clinical !== "ALL") {
        if (state.clinical === "SERIOUS_ALL") {
          if (p.IsSeriousInBed !== "Yes") return false;
        } else if (p.ClinicalStatus !== state.clinical) {
          return false;
        }
      }

      if (state.diagnosis !== "ALL" && p.PrimaryDiagnosis !== state.diagnosis) return false;
      if (state.incomeSource !== "ALL" && p.FamilyIncomeSource !== state.incomeSource) return false;
      if (state.financialStatus !== "ALL" && p.FinancialStatus !== state.financialStatus) return false;
      if (state.adjustmentPlan !== "ALL" && p.AdjustmentPlan !== state.adjustmentPlan) return false;

      if (state.helpFilter === "YES" && p.NeedsFinancialHelp !== "Yes") return false;
      if (state.helpFilter === "NO" && p.NeedsFinancialHelp !== "No") return false;
      if (state.helpFilter === "URGENT" && p.FinancialHelpPriority !== "Urgent") return false;
      if (
        state.helpFilter === "HIGH_URGENT" &&
        p.FinancialHelpPriority !== "Urgent" &&
        p.FinancialHelpPriority !== "High"
      ) {
        return false;
      }

      return true;
    });
  }

  function populateSlicerOptions() {
    const diagSelect = document.getElementById("filterDiagnosis");
    const incSelect = document.getElementById("filterIncome");

    const diagnoses = [...new Set(state.patients.map((p) => p.PrimaryDiagnosis).filter(Boolean))].sort();
    const incomes = [...new Set(state.patients.map((p) => p.FamilyIncomeSource).filter(Boolean))].sort();

    diagSelect.innerHTML =
      '<option value="ALL">All Diseases</option>' +
      diagnoses.map((d) => `<option value="${escapeHtml(d)}">${escapeHtml(d)}</option>`).join("");
    diagSelect.value = diagnoses.includes(state.diagnosis) ? state.diagnosis : "ALL";

    incSelect.innerHTML =
      '<option value="ALL">All Income Sources</option>' +
      incomes.map((i) => `<option value="${escapeHtml(i)}">${escapeHtml(i)}</option>`).join("");
    incSelect.value = incomes.includes(state.incomeSource) ? state.incomeSource : "ALL";
  }

  function renderActiveFilterChips() {
    const bar = document.getElementById("activeFiltersBar");
    const chips = [];
    if (state.clinical !== "ALL") {
      chips.push({ label: `Clinical: ${state.clinical === "SERIOUS_ALL" ? "Serious in Bed (All)" : state.clinical}`, key: "clinical" });
    }
    if (state.diagnosis !== "ALL") chips.push({ label: `Disease: ${state.diagnosis}`, key: "diagnosis" });
    if (state.incomeSource !== "ALL") chips.push({ label: `Income: ${state.incomeSource}`, key: "incomeSource" });
    if (state.financialStatus !== "ALL") chips.push({ label: `Financial: ${state.financialStatus}`, key: "financialStatus" });
    if (state.adjustmentPlan !== "ALL") chips.push({ label: `Adjustment: ${state.adjustmentPlan}`, key: "adjustmentPlan" });
    if (state.helpFilter !== "ALL") chips.push({ label: `Help: ${state.helpFilter}`, key: "helpFilter" });

    if (!chips.length) {
      bar.classList.add("hidden");
      bar.innerHTML = "";
      return;
    }

    bar.classList.remove("hidden");
    bar.innerHTML =
      '<span style="font-size:12px;color:#475569;font-weight:600;">Active filters:</span>' +
      chips
        .map(
          (c) =>
            `<span class="filter-chip">${escapeHtml(c.label)} <button type="button" data-clear-key="${c.key}" aria-label="Remove filter">×</button></span>`
        )
        .join("");

    bar.querySelectorAll("[data-clear-key]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state[btn.dataset.clearKey] = "ALL";
        syncSlicerInputs();
        renderAll();
      });
    });
  }

  function syncSlicerInputs() {
    document.getElementById("filterSearch").value = state.search;
    document.getElementById("filterClinical").value = state.clinical;
    document.getElementById("filterDiagnosis").value = state.diagnosis;
    document.getElementById("filterIncome").value = state.incomeSource;
    document.getElementById("filterHelp").value = state.helpFilter;
  }

  function renderKpis(rows) {
    const total = rows.length;
    const relieved = rows.filter((p) => p.IsRelieved === "Yes").length;
    const seriousAll = rows.filter((p) => p.IsSeriousInBed === "Yes").length;
    const criticalIcu = rows.filter((p) => p.ClinicalStatus === "Critical - ICU").length;
    const totalReq = rows.reduce((s, p) => s + p.TotalRequiredINR, 0);
    const totalPaid = rows.reduce((s, p) => s + p.AmountPaidINR, 0);
    const totalIns = rows.reduce((s, p) => s + p.InsuranceCoveredINR, 0);
    const totalPend = rows.reduce((s, p) => s + p.PendingAmountINR, 0);
    const helpRows = rows.filter((p) => p.NeedsFinancialHelp === "Yes");
    const urgentCount = helpRows.filter((p) => p.FinancialHelpPriority === "Urgent").length;
    const recAid = helpRows.reduce((s, p) => s + p.RecommendedAidINR, 0);

    const recPct = total ? ((relieved / total) * 100).toFixed(1) : "0.0";
    const pendPct = totalReq ? ((totalPend / totalReq) * 100).toFixed(1) : "0.0";

    document.getElementById("kpiTotal").textContent = total;
    document.getElementById("kpiTotalSub").textContent = `Out of ${state.patients.length} total records`;
    document.getElementById("kpiRelieved").textContent = relieved;
    document.getElementById("kpiRelievedSub").textContent = `${recPct}% relieved from disease`;
    document.getElementById("kpiSerious").textContent = seriousAll;
    document.getElementById("kpiSeriousSub").textContent = `${criticalIcu} critical in ICU · ${seriousAll - criticalIcu} bedridden`;
    document.getElementById("kpiRequired").textContent = formatINRCompact(totalReq);
    document.getElementById("kpiPaidSub").textContent = `${formatINRCompact(totalPaid)} paid · ${formatINRCompact(totalIns)} insured`;
    document.getElementById("kpiPending").textContent = formatINRCompact(totalPend);
    document.getElementById("kpiPendingSub").textContent = `${pendPct}% pending (${formatINR(totalPend)})`;
    document.getElementById("kpiHelpCount").textContent = helpRows.length;
    document.getElementById("kpiHelpSub").textContent = `${urgentCount} urgent · ${formatINRCompact(recAid)} aid needed`;

    // Tab pills
    document.getElementById("pillTotal").textContent = total;
    document.getElementById("pillSerious").textContent = seriousAll;
    document.getElementById("pillPending").textContent = formatINRCompact(totalPend);
    document.getElementById("pillAid").textContent = helpRows.length;
  }

  function renderOverviewChartsAndWatchlist(rows) {
    // 1. Clinical Donut
    const statuses = ["Relieved", "Serious in Bed", "Critical - ICU", "Stable - Admitted"];
    const donutItems = statuses.map((st) => ({
      label: st,
      value: rows.filter((p) => p.ClinicalStatus === st).length,
      color: CLINICAL_COLORS[st],
      active: state.clinical === st,
      dimmed: state.clinical !== "ALL" && state.clinical !== "SERIOUS_ALL" && state.clinical !== st,
    }));

    renderDonutChart(
      document.getElementById("chartClinicalDonut"),
      document.getElementById("legendClinicalDonut"),
      donutItems,
      "Patients",
      rows.length,
      (clickedStatus) => {
        state.clinical = state.clinical === clickedStatus ? "ALL" : clickedStatus;
        syncSlicerInputs();
        renderAll();
      }
    );

    // 2. Disease Stacked Horizontal Bars
    const diagMap = new Map();
    rows.forEach((p) => {
      if (!diagMap.has(p.PrimaryDiagnosis)) {
        diagMap.set(p.PrimaryDiagnosis, {
          label: p.PrimaryDiagnosis,
          total: 0,
          counts: { "Relieved": 0, "Stable - Admitted": 0, "Serious in Bed": 0, "Critical - ICU": 0 },
        });
      }
      const entry = diagMap.get(p.PrimaryDiagnosis);
      entry.total += 1;
      entry.counts[p.ClinicalStatus] = (entry.counts[p.ClinicalStatus] || 0) + 1;
    });

    const diagRows = [...diagMap.values()]
      .sort((a, b) => b.total - a.total)
      .map((d) => ({
        ...d,
        active: state.diagnosis === d.label,
        dimmed: state.diagnosis !== "ALL" && state.diagnosis !== d.label,
      }));

    renderStackedHorizontalBars(
      document.getElementById("chartDiseaseStacked"),
      document.getElementById("legendDiseaseStacked"),
      diagRows,
      [
        { key: "Relieved", label: "Relieved", color: CLINICAL_COLORS["Relieved"] },
        { key: "Stable - Admitted", label: "Stable - Admitted", color: CLINICAL_COLORS["Stable - Admitted"] },
        { key: "Serious in Bed", label: "Serious in Bed", color: CLINICAL_COLORS["Serious in Bed"] },
        { key: "Critical - ICU", label: "Critical - ICU", color: CLINICAL_COLORS["Critical - ICU"] },
      ],
      (diag) => {
        state.diagnosis = state.diagnosis === diag ? "ALL" : diag;
        syncSlicerInputs();
        renderAll();
      }
    );

    // 3. Serious in Bed Watchlist Cards
    const seriousRows = rows
      .filter((p) => p.IsSeriousInBed === "Yes")
      .sort((a, b) => b.SeverityScore - a.SeverityScore || b.PendingAmountINR - a.PendingAmountINR);

    const wrap = document.getElementById("overviewSeriousCards");
    if (!seriousRows.length) {
      wrap.innerHTML = '<div style="color:#64748b;padding:12px;">No Serious in Bed patients under the current filter.</div>';
      return;
    }

    wrap.innerHTML = seriousRows
      .slice(0, 9)
      .map(
        (p) => `
      <div class="watch-card ${p.FinancialHelpPriority === "Urgent" ? "aid-urgent" : "aid-high"}">
        <div class="watch-card-top">
          <div>
            <strong>${escapeHtml(p.PatientName)}</strong>
            <span style="font-size:12px;color:#64748b;">(${escapeHtml(p.PatientID)} · ${p.Age}y)</span>
            <div style="font-size:12px;color:#334155;margin-top:2px;">${escapeHtml(p.PrimaryDiagnosis)} · <strong>${escapeHtml(p.WardBed)}</strong></div>
          </div>
          ${clinicalBadge(p.ClinicalStatus)}
        </div>
        <div class="watch-meta">
          <div>Required: <strong class="tabular">${formatINR(p.TotalRequiredINR)}</strong></div>
          <div>Pending: <strong class="tabular" style="color:#b91c1c;">${formatINR(p.PendingAmountINR)}</strong></div>
          <div>Income: <strong>${escapeHtml(p.FamilyIncomeSource)}</strong></div>
          <div>Monthly: <strong class="tabular">${formatINR(p.MonthlyFamilyIncomeINR)}</strong></div>
        </div>
        <div class="watch-notes">
          <strong>Adjustment:</strong> ${escapeHtml(p.AdjustmentPlan)}<br/>
          <strong>Aid Priority:</strong> ${escapeHtml(p.FinancialHelpPriority)} (${formatINR(p.RecommendedAidINR)} suggested)
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <span style="font-size:11.5px;color:#64748b;">${escapeHtml(p.AttendingDoctor)}</span>
          <button class="btn btn-outline btn-sm" data-inspect-id="${escapeHtml(p.PatientID)}" type="button">Inspect Case</button>
        </div>
      </div>`
      )
      .join("");
  }

  function renderSeriousTable(rows) {
    const seriousRows = rows
      .filter((p) => p.IsSeriousInBed === "Yes")
      .sort((a, b) => b.SeverityScore - a.SeverityScore || b.PendingAmountINR - a.PendingAmountINR);

    const tbody = document.getElementById("tbodySerious");
    if (!seriousRows.length) {
      tbody.innerHTML = '<tr><td colspan="10" style="text-align:center;color:#64748b;padding:24px;">No serious-in-bed patients match the active filters.</td></tr>';
      return;
    }

    tbody.innerHTML = seriousRows
      .map(
        (p) => `
      <tr class="row-serious">
        <td><strong>${escapeHtml(p.PatientName)}</strong><br/><span style="font-size:11.5px;color:#64748b;">${escapeHtml(p.PatientID)} · ${p.Age}y ${escapeHtml(p.Gender)} · ${escapeHtml(p.CityDistrict)}</span></td>
        <td><strong>${escapeHtml(p.WardBed)}</strong><br/><span style="font-size:11.5px;color:#64748b;">${escapeHtml(p.BedStatus)}</span></td>
        <td><strong>${escapeHtml(p.PrimaryDiagnosis)}</strong><br/><span style="font-size:11.5px;color:#64748b;">${escapeHtml(p.AttendingDoctor)}</span></td>
        <td>${clinicalBadge(p.ClinicalStatus)}</td>
        <td class="tabular"><strong>${p.SeverityScore}/10</strong></td>
        <td class="tabular">${formatINR(p.TotalRequiredINR)}</td>
        <td class="tabular" style="color:#b91c1c;font-weight:700;">${formatINR(p.PendingAmountINR)}</td>
        <td>
          <strong>${escapeHtml(p.FamilyIncomeSource)}</strong> (${formatINR(p.MonthlyFamilyIncomeINR)}/mo)<br/>
          <span style="font-size:11.5px;color:#475569;">Plan: ${escapeHtml(p.AdjustmentPlan)}</span>
        </td>
        <td>${priorityBadge(p.FinancialHelpPriority)}<br/><span style="font-size:11.5px;" class="tabular">Aid: ${formatINR(p.RecommendedAidINR)}</span></td>
        <td><button class="btn btn-outline btn-sm" data-inspect-id="${escapeHtml(p.PatientID)}" type="button">Inspect</button></td>
      </tr>`
      )
      .join("");
  }

  function renderFinanceTab(rows) {
    // 1. Grouped Cost by Disease
    const map = new Map();
    rows.forEach((p) => {
      if (!map.has(p.PrimaryDiagnosis)) {
        map.set(p.PrimaryDiagnosis, { label: p.PrimaryDiagnosis, required: 0, paid: 0, pending: 0 });
      }
      const d = map.get(p.PrimaryDiagnosis);
      d.required += p.TotalRequiredINR;
      d.paid += p.AmountPaidINR;
      d.pending += p.PendingAmountINR;
    });

    const costRows = [...map.values()]
      .sort((a, b) => b.required - a.required)
      .map((r) => ({
        ...r,
        active: state.diagnosis === r.label,
        dimmed: state.diagnosis !== "ALL" && state.diagnosis !== r.label,
      }));

    renderGroupedBars(
      document.getElementById("chartCostByDisease"),
      document.getElementById("legendCostByDisease"),
      costRows,
      [
        { key: "paid", label: "Amount Paid (₹)", color: "#059669" },
        { key: "pending", label: "Pending Balance (₹)", color: "#dc2626" },
      ],
      formatINRCompact,
      (diag) => {
        state.diagnosis = state.diagnosis === diag ? "ALL" : diag;
        syncSlicerInputs();
        renderAll();
      }
    );

    // 2. Financial Status Donut (by Pending Amount, fallback count)
    const finStatuses = ["Critical Deficit", "Partially Paid", "Aid Approved", "Fully Paid"];
    const finItems = finStatuses.map((st) => {
      const subset = rows.filter((p) => p.FinancialStatus === st);
      const pendSum = subset.reduce((s, p) => s + p.PendingAmountINR, 0);
      return {
        label: st,
        value: st === "Fully Paid" ? subset.reduce((s, p) => s + p.AmountPaidINR, 0) : pendSum,
        formatted: st === "Fully Paid" ? `${subset.length} cleared` : formatINRCompact(pendSum) + ` (${subset.length})`,
        color: FINANCIAL_COLORS[st],
        active: state.financialStatus === st,
        dimmed: state.financialStatus !== "ALL" && state.financialStatus !== st,
      };
    });

    const totalPend = rows.reduce((s, p) => s + p.PendingAmountINR, 0);
    renderDonutChart(
      document.getElementById("chartFinancialDonut"),
      document.getElementById("legendFinancialDonut"),
      finItems,
      "Pending Due",
      formatINRCompact(totalPend),
      (clicked) => {
        state.financialStatus = state.financialStatus === clicked ? "ALL" : clicked;
        renderAll();
      }
    );

    // 3. Billing Ledger Table
    const sorted = [...rows].sort((a, b) => b.PendingAmountINR - a.PendingAmountINR);
    const tbody = document.getElementById("tbodyFinance");
    tbody.innerHTML = sorted
      .map((p) => {
        const pct = p.TotalRequiredINR > 0 ? Math.min(100, Math.round((p.AmountPaidINR / p.TotalRequiredINR) * 100)) : 100;
        return `
      <tr class="${p.IsSeriousInBed === "Yes" ? "row-serious" : ""}">
        <td><strong>${escapeHtml(p.PatientName)}</strong><br/><span style="font-size:11.5px;color:#64748b;">${escapeHtml(p.PatientID)}</span></td>
        <td>${clinicalBadge(p.ClinicalStatus)}</td>
        <td>${escapeHtml(p.PrimaryDiagnosis)}</td>
        <td class="tabular">${formatINR(p.TotalRequiredINR)}</td>
        <td class="tabular" style="color:#059669;font-weight:600;">${formatINR(p.AmountPaidINR)}</td>
        <td class="tabular">${formatINR(p.InsuranceCoveredINR)}</td>
        <td class="tabular" style="color:${p.PendingAmountINR > 0 ? "#b91c1c" : "#059669"};font-weight:700;">${formatINR(p.PendingAmountINR)}</td>
        <td>
          <span class="tabular" style="font-size:12px;">${pct}%</span>
          <div class="progress-bar-bg"><div class="progress-bar-fill" style="width:${pct}%"></div></div>
        </td>
        <td>${financialBadge(p.FinancialStatus)}</td>
        <td><button class="btn btn-outline btn-sm" data-inspect-id="${escapeHtml(p.PatientID)}" type="button">Inspect</button></td>
      </tr>`;
      })
      .join("");
  }

  function renderAidTab(rows) {
    // 1. Income Source vs Pending Burden
    const incMap = new Map();
    rows.forEach((p) => {
      if (!incMap.has(p.FamilyIncomeSource)) {
        incMap.set(p.FamilyIncomeSource, { label: p.FamilyIncomeSource, value: 0, count: 0, avgIncomeSum: 0 });
      }
      const entry = incMap.get(p.FamilyIncomeSource);
      entry.value += p.PendingAmountINR;
      entry.count += 1;
      entry.avgIncomeSum += p.MonthlyFamilyIncomeINR;
    });

    const incRows = [...incMap.values()]
      .sort((a, b) => b.value - a.value)
      .map((r) => ({
        ...r,
        tooltip: `Pending: ${formatINR(r.value)} across ${r.count} families (Avg Income: ${formatINR(r.avgIncomeSum / r.count)}/mo)`,
        active: state.incomeSource === r.label,
        dimmed: state.incomeSource !== "ALL" && state.incomeSource !== r.label,
      }));

    renderHorizontalBars(
      document.getElementById("chartIncomePending"),
      incRows,
      formatINRCompact,
      (r) => (r.value > 500000 ? "#dc2626" : r.value > 150000 ? "#d97706" : "#0f766e"),
      (src) => {
        state.incomeSource = state.incomeSource === src ? "ALL" : src;
        syncSlicerInputs();
        renderAll();
      }
    );

    // 2. Adjustment Plan Breakdown
    const adjMap = new Map();
    rows.forEach((p) => {
      if (!adjMap.has(p.AdjustmentPlan)) {
        adjMap.set(p.AdjustmentPlan, { label: p.AdjustmentPlan, value: 0, feas: p.AdjustmentFeasibility, pending: 0 });
      }
      const entry = adjMap.get(p.AdjustmentPlan);
      entry.value += 1;
      entry.pending += p.PendingAmountINR;
    });

    const adjRows = [...adjMap.values()]
      .sort((a, b) => b.value - a.value)
      .map((r) => ({
        ...r,
        tooltip: `${r.value} patients · ${formatINR(r.pending)} pending (${r.feas})`,
        active: state.adjustmentPlan === r.label,
        dimmed: state.adjustmentPlan !== "ALL" && state.adjustmentPlan !== r.label,
      }));

    renderHorizontalBars(
      document.getElementById("chartAdjustmentPlan"),
      adjRows,
      (v) => `${v} patients`,
      (r) =>
        r.feas === "Cannot Adjust Independently"
          ? "#dc2626"
          : r.feas === "Needs EMI / Partial Support"
          ? "#d97706"
          : "#059669",
      (plan) => {
        state.adjustmentPlan = state.adjustmentPlan === plan ? "ALL" : plan;
        renderAll();
      }
    );

    // 3. Prioritized Financial Aid Queue Table
    const aidRows = rows
      .filter((p) => p.NeedsFinancialHelp === "Yes" || p.PendingAmountINR > 0)
      .sort(
        (a, b) =>
          (PRIORITY_ORDER[a.FinancialHelpPriority] || 9) - (PRIORITY_ORDER[b.FinancialHelpPriority] || 9) ||
          b.PendingAmountINR - a.PendingAmountINR
      );

    const tbody = document.getElementById("tbodyAid");
    if (!aidRows.length) {
      tbody.innerHTML = '<tr><td colspan="10" style="text-align:center;color:#64748b;padding:24px;">No patients currently need financial help under this filter.</td></tr>';
      return;
    }

    tbody.innerHTML = aidRows
      .map((p) => {
        const monthsBurden =
          p.MonthlyFamilyIncomeINR > 0
            ? (p.PendingAmountINR / p.MonthlyFamilyIncomeINR).toFixed(1) + " mos"
            : "∞ (No Income)";
        return `
      <tr class="${p.FinancialHelpPriority === "Urgent" ? "row-serious" : ""}">
        <td>${priorityBadge(p.FinancialHelpPriority)}<br/><span style="font-size:11px;color:#64748b;">Need: ${escapeHtml(p.NeedsFinancialHelp)}</span></td>
        <td><strong>${escapeHtml(p.PatientName)}</strong> (${escapeHtml(p.PatientID)})<br/>${clinicalBadge(p.ClinicalStatus)}</td>
        <td><strong>${escapeHtml(p.FamilyIncomeSource)}</strong><br/><span style="font-size:11.5px;color:#64748b;">${p.EarningMembersCount} earner · ${p.DependentsCount} dep.</span></td>
        <td class="tabular">${formatINR(p.MonthlyFamilyIncomeINR)}</td>
        <td class="tabular" style="color:#b91c1c;font-weight:700;">${formatINR(p.PendingAmountINR)}</td>
        <td class="tabular"><strong>${monthsBurden}</strong></td>
        <td>
          <strong>${escapeHtml(p.AdjustmentPlan)}</strong><br/>
          <span style="font-size:11.5px;color:${p.AdjustmentFeasibility === "Cannot Adjust Independently" ? "#b91c1c" : "#475569"};">${escapeHtml(p.AdjustmentFeasibility)}</span>
        </td>
        <td class="tabular" style="color:#0f766e;font-weight:700;">${formatINR(p.RecommendedAidINR)}</td>
        <td style="max-width:240px;font-size:12px;color:#334155;">${escapeHtml(p.SocialWorkerNotes)}</td>
        <td><button class="btn btn-outline btn-sm" data-inspect-id="${escapeHtml(p.PatientID)}" type="button">Inspect</button></td>
      </tr>`;
      })
      .join("");
  }

  function renderDirectoryTab(rows) {
    const sorted = [...rows].sort((a, b) => {
      const key = state.sortBy;
      const va = a[key];
      const vb = b[key];
      let cmp = 0;
      if (typeof va === "number" && typeof vb === "number") {
        cmp = va - vb;
      } else {
        cmp = String(va || "").localeCompare(String(vb || ""));
      }
      return state.sortDir === "asc" ? cmp : -cmp;
    });

    const tbody = document.getElementById("tbodyDirectory");
    tbody.innerHTML = sorted
      .map(
        (p) => `
      <tr class="${p.IsSeriousInBed === "Yes" ? "row-serious" : ""}">
        <td><strong>${escapeHtml(p.PatientID)}</strong></td>
        <td><strong>${escapeHtml(p.PatientName)}</strong><br/><span style="font-size:11.5px;color:#64748b;">${p.Age}y ${escapeHtml(p.Gender)} · ${escapeHtml(p.CityDistrict)}</span></td>
        <td>${escapeHtml(p.PrimaryDiagnosis)}<br/><span style="font-size:11.5px;color:#64748b;">${escapeHtml(p.WardBed)}</span></td>
        <td>${clinicalBadge(p.ClinicalStatus)}</td>
        <td class="tabular">${formatINR(p.TotalRequiredINR)}</td>
        <td class="tabular" style="color:${p.PendingAmountINR > 0 ? "#b91c1c" : "#059669"};font-weight:700;">${formatINR(p.PendingAmountINR)}</td>
        <td>${escapeHtml(p.FamilyIncomeSource)}</td>
        <td class="tabular">${formatINR(p.MonthlyFamilyIncomeINR)}</td>
        <td><span style="font-size:12px;">${escapeHtml(p.AdjustmentFeasibility)}</span></td>
        <td>${priorityBadge(p.FinancialHelpPriority)}</td>
        <td style="white-space:nowrap;">
          <button class="btn btn-outline btn-sm" data-inspect-id="${escapeHtml(p.PatientID)}" type="button">Inspect</button>
          <button class="btn btn-outline btn-sm" data-edit-id="${escapeHtml(p.PatientID)}" type="button">Edit</button>
        </td>
      </tr>`
      )
      .join("");
  }

  function openDrawer(patientId) {
    const p = state.patients.find((x) => x.PatientID === patientId);
    if (!p) return;

    document.getElementById("drawerTitle").textContent = `${p.PatientName} (${p.PatientID})`;
    document.getElementById("drawerSubtitle").textContent = `${p.Age}y ${p.Gender} · ${p.CityDistrict} · Admitted ${p.AdmissionDate || "N/A"}`;

    const monthsBurden =
      p.MonthlyFamilyIncomeINR > 0 ? (p.PendingAmountINR / p.MonthlyFamilyIncomeINR).toFixed(1) + " months" : "No steady income";

    document.getElementById("drawerBody").innerHTML = `
      <div class="detail-section">
        <h4>Clinical &amp; Bed Status</h4>
        <div class="detail-kv">
          <div class="k">Status</div><div class="v">${clinicalBadge(p.ClinicalStatus)}</div>
          <div class="k">Bed / Ward</div><div class="v">${escapeHtml(p.WardBed)} (${escapeHtml(p.BedStatus)})</div>
          <div class="k">Diagnosis</div><div class="v">${escapeHtml(p.PrimaryDiagnosis)}</div>
          <div class="k">Attending Doctor</div><div class="v">${escapeHtml(p.AttendingDoctor)}</div>
          <div class="k">Severity Score</div><div class="v tabular">${p.SeverityScore} / 10</div>
        </div>
      </div>
      <div class="detail-section">
        <h4>Treatment Cost &amp; Pending Balance</h4>
        <div class="detail-kv">
          <div class="k">Total Required</div><div class="v tabular">${formatINR(p.TotalRequiredINR)}</div>
          <div class="k">Amount Paid</div><div class="v tabular" style="color:#059669;">${formatINR(p.AmountPaidINR)}</div>
          <div class="k">Insurance / Govt</div><div class="v tabular">${formatINR(p.InsuranceCoveredINR)}</div>
          <div class="k">Pending Balance</div><div class="v tabular" style="color:#b91c1c;">${formatINR(p.PendingAmountINR)}</div>
          <div class="k">Financial Status</div><div class="v">${financialBadge(p.FinancialStatus)}</div>
        </div>
      </div>
      <div class="detail-section">
        <h4>Family Income &amp; Cost Adjustment Plan</h4>
        <div class="detail-kv">
          <div class="k">Income Source</div><div class="v">${escapeHtml(p.FamilyIncomeSource)}</div>
          <div class="k">Monthly Income</div><div class="v tabular">${formatINR(p.MonthlyFamilyIncomeINR)}</div>
          <div class="k">Household</div><div class="v">${p.EarningMembersCount} earner(s), ${p.DependentsCount} dependent(s)</div>
          <div class="k">Income Burden</div><div class="v">${monthsBurden} of total family income</div>
          <div class="k">Adjustment Plan</div><div class="v">${escapeHtml(p.AdjustmentPlan)}</div>
          <div class="k">Feasibility</div><div class="v">${escapeHtml(p.AdjustmentFeasibility)}</div>
        </div>
      </div>
      <div class="detail-section">
        <h4>Financial Help Assessment</h4>
        <div class="detail-kv">
          <div class="k">Needs Help?</div><div class="v">${escapeHtml(p.NeedsFinancialHelp)} (${priorityBadge(p.FinancialHelpPriority)})</div>
          <div class="k">Recommended Aid</div><div class="v tabular" style="color:#0f766e;">${formatINR(p.RecommendedAidINR)}</div>
        </div>
        <p style="margin:10px 0 0;padding:10px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:6px;font-size:13px;">
          ${escapeHtml(p.SocialWorkerNotes || "No additional notes.")}
        </p>
      </div>
    `;

    const footer = document.getElementById("drawerFooter");
    footer.innerHTML = "";

    if (p.ClinicalStatus !== "Relieved") {
      const btnRelieve = document.createElement("button");
      btnRelieve.className = "btn btn-outline";
      btnRelieve.textContent = "Mark Relieved";
      btnRelieve.onclick = () => {
        p.ClinicalStatus = "Relieved";
        p.BedStatus = "Discharged";
        p.WardBed = "Discharged";
        p.SeverityScore = 1;
        p.DischargeOrExpectedDate = new Date().toISOString().slice(0, 10);
        Object.assign(p, normalizeRecord(p));
        savePatients(state.patients);
        openDrawer(p.PatientID);
        renderAll();
      };
      footer.appendChild(btnRelieve);
    }

    if (p.PendingAmountINR > 0) {
      const btnPay = document.createElement("button");
      btnPay.className = "btn btn-outline";
      btnPay.textContent = "Record ₹25,000 Payment";
      btnPay.onclick = () => {
        p.AmountPaidINR = Math.min(p.TotalRequiredINR, p.AmountPaidINR + 25000);
        Object.assign(p, normalizeRecord(p));
        if (p.PendingAmountINR === 0) {
          p.FinancialStatus = "Fully Paid";
          p.NeedsFinancialHelp = "No";
          p.FinancialHelpPriority = "None";
          p.RecommendedAidINR = 0;
        }
        savePatients(state.patients);
        openDrawer(p.PatientID);
        renderAll();
      };
      footer.appendChild(btnPay);
    }

    const btnEdit = document.createElement("button");
    btnEdit.className = "btn btn-primary";
    btnEdit.textContent = "Edit Full Record";
    btnEdit.onclick = () => {
      closeDrawer();
      openPatientModal(p.PatientID);
    };
    footer.appendChild(btnEdit);

    document.getElementById("drawerBackdrop").classList.add("open");
  }

  function closeDrawer() {
    document.getElementById("drawerBackdrop").classList.remove("open");
  }

  function openPatientModal(patientId) {
    const isEdit = Boolean(patientId);
    const p = isEdit
      ? state.patients.find((x) => x.PatientID === patientId)
      : {
          PatientID: `PAT-${1001 + state.patients.length}`,
          PatientName: "",
          Age: 45,
          Gender: "Male",
          CityDistrict: "Bengaluru",
          AdmissionDate: new Date().toISOString().slice(0, 10),
          WardBed: "General-101",
          PrimaryDiagnosis: "",
          AttendingDoctor: "Dr. Ananya Rao",
          ClinicalStatus: "Serious in Bed",
          BedStatus: "Bedridden - Serious",
          SeverityScore: 7,
          TotalRequiredINR: 200000,
          AmountPaidINR: 50000,
          InsuranceCoveredINR: 0,
          FinancialStatus: "Critical Deficit",
          FamilyIncomeSource: "Daily Wage Labor",
          MonthlyFamilyIncomeINR: 10000,
          EarningMembersCount: 1,
          DependentsCount: 3,
          AdjustmentPlan: "Hospital Installment Plan",
          AdjustmentFeasibility: "Needs EMI / Partial Support",
          NeedsFinancialHelp: "Yes",
          FinancialHelpPriority: "High",
          RecommendedAidINR: 100000,
          SocialWorkerNotes: "",
        };

    document.getElementById("modalTitle").textContent = isEdit ? `Edit ${p.PatientName} (${p.PatientID})` : "Add New Patient Record";
    document.getElementById("fEditingId").value = isEdit ? p.PatientID : "";
    document.getElementById("fPatientID").value = p.PatientID;
    document.getElementById("fPatientID").readOnly = isEdit;
    document.getElementById("fPatientName").value = p.PatientName;
    document.getElementById("fAge").value = p.Age;
    document.getElementById("fGender").value = p.Gender;
    document.getElementById("fCityDistrict").value = p.CityDistrict;
    document.getElementById("fAdmissionDate").value = p.AdmissionDate || "";
    document.getElementById("fWardBed").value = p.WardBed;
    document.getElementById("fPrimaryDiagnosis").value = p.PrimaryDiagnosis;
    document.getElementById("fAttendingDoctor").value = p.AttendingDoctor;
    document.getElementById("fClinicalStatus").value = p.ClinicalStatus;
    document.getElementById("fBedStatus").value = p.BedStatus;
    document.getElementById("fSeverityScore").value = p.SeverityScore;
    document.getElementById("fTotalRequiredINR").value = p.TotalRequiredINR;
    document.getElementById("fAmountPaidINR").value = p.AmountPaidINR;
    document.getElementById("fInsuranceCoveredINR").value = p.InsuranceCoveredINR;
    document.getElementById("fFinancialStatus").value = p.FinancialStatus;
    document.getElementById("fFamilyIncomeSource").value = p.FamilyIncomeSource;
    document.getElementById("fMonthlyFamilyIncomeINR").value = p.MonthlyFamilyIncomeINR;
    document.getElementById("fEarningMembersCount").value = p.EarningMembersCount;
    document.getElementById("fDependentsCount").value = p.DependentsCount;
    document.getElementById("fAdjustmentPlan").value = p.AdjustmentPlan;
    document.getElementById("fAdjustmentFeasibility").value = p.AdjustmentFeasibility;
    document.getElementById("fNeedsFinancialHelp").value = p.NeedsFinancialHelp;
    document.getElementById("fFinancialHelpPriority").value = p.FinancialHelpPriority;
    document.getElementById("fRecommendedAidINR").value = p.RecommendedAidINR;
    document.getElementById("fSocialWorkerNotes").value = p.SocialWorkerNotes;

    document.getElementById("modalBackdrop").classList.add("open");
  }

  function closePatientModal() {
    document.getElementById("modalBackdrop").classList.remove("open");
  }

  function switchTab(tabName) {
    state.activeTab = tabName;
    document.querySelectorAll(".tab-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.tab === tabName);
    });
    document.querySelectorAll(".tab-panel").forEach((panel) => {
      panel.classList.toggle("hidden", panel.id !== `tab-${tabName}`);
    });
  }

  function renderAll() {
    populateSlicerOptions();
    renderActiveFilterChips();
    const rows = getFilteredPatients();
    renderKpis(rows);
    renderOverviewChartsAndWatchlist(rows);
    renderSeriousTable(rows);
    renderFinanceTab(rows);
    renderAidTab(rows);
    renderDirectoryTab(rows);
  }

  function bindEvents() {
    // Tabs
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => switchTab(btn.dataset.tab));
    });

    document.getElementById("btnViewAllSerious").addEventListener("click", () => switchTab("serious"));

    // Slicers
    document.getElementById("filterSearch").addEventListener("input", (e) => {
      state.search = e.target.value;
      renderAll();
    });
    document.getElementById("filterClinical").addEventListener("change", (e) => {
      state.clinical = e.target.value;
      renderAll();
    });
    document.getElementById("filterDiagnosis").addEventListener("change", (e) => {
      state.diagnosis = e.target.value;
      renderAll();
    });
    document.getElementById("filterIncome").addEventListener("change", (e) => {
      state.incomeSource = e.target.value;
      renderAll();
    });
    document.getElementById("filterHelp").addEventListener("change", (e) => {
      state.helpFilter = e.target.value;
      renderAll();
    });

    document.getElementById("btnClearFilters").addEventListener("click", () => {
      state.search = "";
      state.clinical = "ALL";
      state.diagnosis = "ALL";
      state.incomeSource = "ALL";
      state.helpFilter = "ALL";
      state.financialStatus = "ALL";
      state.adjustmentPlan = "ALL";
      syncSlicerInputs();
      renderAll();
    });

    // KPI click actions
    document.querySelectorAll(".kpi-card").forEach((card) => {
      card.addEventListener("click", () => {
        const f = card.dataset.kpiFilter;
        const t = card.dataset.kpiTab;
        if (f === "ALL") {
          state.clinical = "ALL";
          state.helpFilter = "ALL";
        } else if (f === "Relieved" || f === "SERIOUS_ALL") {
          state.clinical = state.clinical === f ? "ALL" : f;
          if (f === "SERIOUS_ALL") switchTab("serious");
        } else if (f === "HELP_YES") {
          state.helpFilter = state.helpFilter === "YES" ? "ALL" : "YES";
          switchTab("aid");
        }
        if (t) switchTab(t);
        syncSlicerInputs();
        renderAll();
      });
    });

    // Table sorting in Directory
    document.querySelectorAll("th[data-sort]").forEach((th) => {
      th.addEventListener("click", () => {
        const col = th.dataset.sort;
        if (state.sortBy === col) {
          state.sortDir = state.sortDir === "asc" ? "desc" : "asc";
        } else {
          state.sortBy = col;
          state.sortDir = "desc";
        }
        renderAll();
      });
    });

    // Event delegation for Inspect / Edit buttons
    document.addEventListener("click", (e) => {
      const insp = e.target.closest("[data-inspect-id]");
      if (insp) {
        openDrawer(insp.dataset.inspectId);
        return;
      }
      const ed = e.target.closest("[data-edit-id]");
      if (ed) {
        openPatientModal(ed.dataset.editId);
      }
    });

    // Drawer & Modal
    document.getElementById("btnCloseDrawer").addEventListener("click", closeDrawer);
    document.getElementById("drawerBackdrop").addEventListener("click", (e) => {
      if (e.target.id === "drawerBackdrop") closeDrawer();
    });

    document.getElementById("btnAddPatient").addEventListener("click", () => openPatientModal(null));
    document.getElementById("btnCloseModal").addEventListener("click", closePatientModal);
    document.getElementById("btnCancelModal").addEventListener("click", closePatientModal);

    document.getElementById("patientForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const editingId = document.getElementById("fEditingId").value;
      const record = normalizeRecord({
        PatientID: document.getElementById("fPatientID").value.trim(),
        PatientName: document.getElementById("fPatientName").value.trim(),
        Age: document.getElementById("fAge").value,
        Gender: document.getElementById("fGender").value,
        CityDistrict: document.getElementById("fCityDistrict").value.trim(),
        AdmissionDate: document.getElementById("fAdmissionDate").value,
        DischargeOrExpectedDate: document.getElementById("fClinicalStatus").value === "Relieved" ? new Date().toISOString().slice(0, 10) : "",
        WardBed: document.getElementById("fWardBed").value.trim(),
        PrimaryDiagnosis: document.getElementById("fPrimaryDiagnosis").value.trim(),
        AttendingDoctor: document.getElementById("fAttendingDoctor").value.trim(),
        ClinicalStatus: document.getElementById("fClinicalStatus").value,
        BedStatus: document.getElementById("fBedStatus").value,
        SeverityScore: document.getElementById("fSeverityScore").value,
        TotalRequiredINR: document.getElementById("fTotalRequiredINR").value,
        AmountPaidINR: document.getElementById("fAmountPaidINR").value,
        InsuranceCoveredINR: document.getElementById("fInsuranceCoveredINR").value,
        FinancialStatus: document.getElementById("fFinancialStatus").value,
        FamilyIncomeSource: document.getElementById("fFamilyIncomeSource").value.trim(),
        MonthlyFamilyIncomeINR: document.getElementById("fMonthlyFamilyIncomeINR").value,
        EarningMembersCount: document.getElementById("fEarningMembersCount").value,
        DependentsCount: document.getElementById("fDependentsCount").value,
        AdjustmentPlan: document.getElementById("fAdjustmentPlan").value.trim(),
        AdjustmentFeasibility: document.getElementById("fAdjustmentFeasibility").value,
        NeedsFinancialHelp: document.getElementById("fNeedsFinancialHelp").value,
        FinancialHelpPriority: document.getElementById("fFinancialHelpPriority").value,
        RecommendedAidINR: document.getElementById("fRecommendedAidINR").value,
        SocialWorkerNotes: document.getElementById("fSocialWorkerNotes").value.trim(),
      });

      if (editingId) {
        const idx = state.patients.findIndex((x) => x.PatientID === editingId);
        if (idx >= 0) state.patients[idx] = record;
      } else {
        state.patients.unshift(record);
      }

      savePatients(state.patients);
      closePatientModal();
      renderAll();
    });

    // CSV Import / Export / Print / Reset
    document.getElementById("csvFileInput").addEventListener("change", (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
        const parsed = parseCsv(ev.target.result);
        if (parsed.length > 0) {
          state.patients = parsed;
          savePatients(state.patients);
          document.getElementById("lastSyncText").textContent = `Imported ${parsed.length} rows from ${file.name}`;
          renderAll();
        }
      };
      reader.readAsText(file);
      e.target.value = "";
    });

    document.getElementById("btnExportCsv").addEventListener("click", () => {
      const csv = toCsv(state.patients);
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "patients.csv";
      a.click();
      URL.revokeObjectURL(url);
    });

    document.getElementById("btnPrint").addEventListener("click", () => global.print());

    document.getElementById("btnResetData").addEventListener("click", () => {
      state.patients = resetPatients();
      document.getElementById("lastSyncText").textContent = "Restored default 36-patient dataset";
      renderAll();
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    bindEvents();
    renderAll();
  });
})(window);
