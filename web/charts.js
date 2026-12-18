(function (global) {
  const MedCare = (global.MedCare = global.MedCare || {});

  const SVG_NS = "http://www.w3.org/2000/svg";

  function el(tag, attrs = {}, textContent) {
    const node = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) {
      node.setAttribute(k, String(v));
    }
    if (textContent !== undefined) node.textContent = textContent;
    return node;
  }

  let tooltipEl = null;
  function getTooltip() {
    if (!tooltipEl) {
      tooltipEl = document.getElementById("chart-tooltip");
    }
    return tooltipEl;
  }

  function showTooltip(evt, html) {
    const tip = getTooltip();
    if (!tip) return;
    tip.innerHTML = html;
    tip.style.display = "block";
    const x = Math.min(evt.clientX + 14, global.innerWidth - 270);
    const y = Math.min(evt.clientY + 14, global.innerHeight - 100);
    tip.style.left = x + "px";
    tip.style.top = y + "px";
  }

  function hideTooltip() {
    const tip = getTooltip();
    if (tip) tip.style.display = "none";
  }

  function clearNode(node) {
    while (node.firstChild) node.removeChild(node.firstChild);
  }

  function renderDonutChart(containerEl, legendEl, items, centerLabel, centerValue, onSelect) {
    clearNode(containerEl);
    if (legendEl) clearNode(legendEl);

    const total = items.reduce((acc, it) => acc + it.value, 0);
    if (total === 0) {
      containerEl.innerHTML = '<div style="padding:36px;text-align:center;color:#64748b;">No matching records</div>';
      return;
    }

    const size = 230;
    const cx = size / 2;
    const cy = size / 2;
    const r = 82;
    const strokeW = 30;
    const circumference = 2 * Math.PI * r;

    const svg = el("svg", {
      viewBox: `0 0 ${size} ${size}`,
      width: "220",
      height: "220",
      style: "display:block;margin:0 auto;",
    });

    let offset = 0;
    items.forEach((item) => {
      if (item.value <= 0) return;
      const frac = item.value / total;
      const segLen = frac * circumference;
      const pct = ((frac * 100).toFixed(1)) + "%";

      const circle = el("circle", {
        cx,
        cy,
        r,
        fill: "none",
        stroke: item.color,
        "stroke-width": item.active ? strokeW + 5 : strokeW,
        "stroke-dasharray": `${segLen} ${circumference - segLen}`,
        "stroke-dashoffset": -offset,
        transform: `rotate(-90 ${cx} ${cy})`,
        class: "svg-clickable",
        opacity: item.dimmed ? "0.35" : "1",
      });

      circle.addEventListener("mousemove", (e) => {
        showTooltip(
          e,
          `<strong>${item.label}</strong><br/>${item.formatted || item.value} (${pct})<br/><span style="color:#94a3b8">Click to filter</span>`
        );
      });
      circle.addEventListener("mouseleave", hideTooltip);
      circle.addEventListener("click", () => {
        hideTooltip();
        if (onSelect) onSelect(item.label);
      });

      svg.appendChild(circle);
      offset += segLen;
    });

    const centerValText = el(
      "text",
      {
        x: cx,
        y: cy - 2,
        "text-anchor": "middle",
        "font-size": "22",
        "font-weight": "800",
        fill: "#0f172a",
      },
      String(centerValue)
    );
    const centerSubText = el(
      "text",
      {
        x: cx,
        y: cy + 18,
        "text-anchor": "middle",
        "font-size": "11",
        "font-weight": "600",
        fill: "#64748b",
      },
      centerLabel
    );
    svg.appendChild(centerValText);
    svg.appendChild(centerSubText);
    containerEl.appendChild(svg);

    if (legendEl) {
      items.forEach((item) => {
        const div = document.createElement("div");
        div.className = "legend-item";
        if (item.active) div.style.fontWeight = "700";
        div.innerHTML = `<span class="legend-dot" style="background:${item.color}"></span><span>${item.label}: <strong>${item.formatted || item.value}</strong></span>`;
        div.addEventListener("click", () => onSelect && onSelect(item.label));
        legendEl.appendChild(div);
      });
    }
  }

  function renderStackedHorizontalBars(containerEl, legendEl, rows, series, onSelectRow) {
    clearNode(containerEl);
    if (legendEl) clearNode(legendEl);

    if (!rows.length) {
      containerEl.innerHTML = '<div style="padding:36px;text-align:center;color:#64748b;">No matching records</div>';
      return;
    }

    const maxTotal = Math.max(1, ...rows.map((r) => r.total));
    const width = 620;
    const labelW = 195;
    const rightPad = 48;
    const barAreaW = width - labelW - rightPad;
    const rowH = 30;
    const topPad = 8;
    const height = topPad + rows.length * rowH + 8;

    const svg = el("svg", {
      viewBox: `0 0 ${width} ${height}`,
      width: "100%",
      height: height,
      style: "min-width:460px;display:block;",
    });

    rows.forEach((row, idx) => {
      const y = topPad + idx * rowH;

      const label = el(
        "text",
        {
          x: labelW - 10,
          y: y + 17,
          "text-anchor": "end",
          "font-size": "12",
          "font-weight": row.active ? "700" : "600",
          fill: row.active ? "#0f766e" : "#334155",
          class: "svg-clickable",
        },
        row.label.length > 26 ? row.label.slice(0, 24) + "…" : row.label
      );
      label.addEventListener("click", () => onSelectRow && onSelectRow(row.label));
      svg.appendChild(label);

      let xCursor = labelW;
      series.forEach((s) => {
        const val = row.counts[s.key] || 0;
        if (val <= 0) return;
        const w = (val / maxTotal) * barAreaW;
        const rect = el("rect", {
          x: xCursor,
          y: y + 4,
          width: Math.max(2, w),
          height: 18,
          rx: 2,
          fill: s.color,
          class: "svg-clickable",
          opacity: row.dimmed ? "0.35" : "1",
        });

        rect.addEventListener("mousemove", (e) => {
          showTooltip(
            e,
            `<strong>${row.label}</strong><br/>${s.label}: <strong>${val}</strong> (of ${row.total} patients)<br/><span style="color:#94a3b8">Click to filter diagnosis</span>`
          );
        });
        rect.addEventListener("mouseleave", hideTooltip);
        rect.addEventListener("click", () => {
          hideTooltip();
          if (onSelectRow) onSelectRow(row.label);
        });

        svg.appendChild(rect);
        xCursor += w;
      });

      const totalTxt = el(
        "text",
        {
          x: xCursor + 7,
          y: y + 17,
          "font-size": "12",
          "font-weight": "700",
          fill: "#0f172a",
        },
        String(row.total)
      );
      svg.appendChild(totalTxt);
    });

    containerEl.appendChild(svg);

    if (legendEl) {
      series.forEach((s) => {
        const div = document.createElement("div");
        div.className = "legend-item";
        div.innerHTML = `<span class="legend-dot" style="background:${s.color}"></span><span>${s.label}</span>`;
        legendEl.appendChild(div);
      });
    }
  }

  function renderGroupedBars(containerEl, legendEl, rows, metrics, formatVal, onSelectRow) {
    clearNode(containerEl);
    if (legendEl) clearNode(legendEl);

    if (!rows.length) {
      containerEl.innerHTML = '<div style="padding:36px;text-align:center;color:#64748b;">No matching records</div>';
      return;
    }

    const maxVal = Math.max(
      1,
      ...rows.flatMap((r) => metrics.map((m) => r[m.key] || 0))
    );

    const width = 680;
    const labelW = 185;
    const rightPad = 78;
    const barAreaW = width - labelW - rightPad;
    const rowH = 38;
    const height = rows.length * rowH + 14;

    const svg = el("svg", {
      viewBox: `0 0 ${width} ${height}`,
      width: "100%",
      height: height,
      style: "min-width:480px;display:block;",
    });

    rows.forEach((row, idx) => {
      const y = 6 + idx * rowH;
      const label = el(
        "text",
        {
          x: labelW - 10,
          y: y + 21,
          "text-anchor": "end",
          "font-size": "12",
          "font-weight": row.active ? "700" : "600",
          fill: row.active ? "#0f766e" : "#334155",
          class: "svg-clickable",
        },
        row.label.length > 24 ? row.label.slice(0, 22) + "…" : row.label
      );
      label.addEventListener("click", () => onSelectRow && onSelectRow(row.label));
      svg.appendChild(label);

      metrics.forEach((m, mIdx) => {
        const val = row[m.key] || 0;
        const w = (val / maxVal) * barAreaW;
        const barY = y + 4 + mIdx * 11;
        const rect = el("rect", {
          x: labelW,
          y: barY,
          width: Math.max(val > 0 ? 3 : 0, w),
          height: 9,
          rx: 2,
          fill: m.color,
          class: "svg-clickable",
          opacity: row.dimmed ? "0.35" : "1",
        });

        rect.addEventListener("mousemove", (e) => {
          showTooltip(
            e,
            `<strong>${row.label}</strong><br/>${m.label}: <strong>${formatVal(val)}</strong>`
          );
        });
        rect.addEventListener("mouseleave", hideTooltip);
        rect.addEventListener("click", () => {
          hideTooltip();
          if (onSelectRow) onSelectRow(row.label);
        });
        svg.appendChild(rect);
      });

      const pendingVal = row.pending || 0;
      const endX = labelW + (Math.max(...metrics.map((m) => row[m.key] || 0)) / maxVal) * barAreaW + 6;
      const txt = el(
        "text",
        {
          x: endX,
          y: y + 21,
          "font-size": "11",
          "font-weight": "700",
          fill: "#b91c1c",
        },
        formatVal(pendingVal) + " due"
      );
      svg.appendChild(txt);
    });

    containerEl.appendChild(svg);

    if (legendEl) {
      metrics.forEach((m) => {
        const div = document.createElement("div");
        div.className = "legend-item";
        div.innerHTML = `<span class="legend-dot" style="background:${m.color}"></span><span>${m.label}</span>`;
        legendEl.appendChild(div);
      });
    }
  }

  function renderHorizontalBars(containerEl, rows, formatVal, colorFn, onSelectRow) {
    clearNode(containerEl);

    if (!rows.length) {
      containerEl.innerHTML = '<div style="padding:36px;text-align:center;color:#64748b;">No matching records</div>';
      return;
    }

    const maxVal = Math.max(1, ...rows.map((r) => r.value));
    const width = 620;
    const labelW = 215;
    const rightPad = 95;
    const barAreaW = width - labelW - rightPad;
    const rowH = 32;
    const height = rows.length * rowH + 10;

    const svg = el("svg", {
      viewBox: `0 0 ${width} ${height}`,
      width: "100%",
      height: height,
      style: "min-width:460px;display:block;",
    });

    rows.forEach((row, idx) => {
      const y = 4 + idx * rowH;
      const label = el(
        "text",
        {
          x: labelW - 10,
          y: y + 19,
          "text-anchor": "end",
          "font-size": "12",
          "font-weight": row.active ? "700" : "600",
          fill: row.active ? "#0f766e" : "#334155",
          class: "svg-clickable",
        },
        row.label.length > 28 ? row.label.slice(0, 26) + "…" : row.label
      );
      label.addEventListener("click", () => onSelectRow && onSelectRow(row.label));
      svg.appendChild(label);

      const w = (row.value / maxVal) * barAreaW;
      const rect = el("rect", {
        x: labelW,
        y: y + 5,
        width: Math.max(row.value > 0 ? 4 : 0, w),
        height: 18,
        rx: 3,
        fill: colorFn ? colorFn(row) : "#0f766e",
        class: "svg-clickable",
        opacity: row.dimmed ? "0.35" : "1",
      });

      rect.addEventListener("mousemove", (e) => {
        showTooltip(
          e,
          `<strong>${row.label}</strong><br/>${row.tooltip || formatVal(row.value)}<br/><span style="color:#94a3b8">Click to filter</span>`
        );
      });
      rect.addEventListener("mouseleave", hideTooltip);
      rect.addEventListener("click", () => {
        hideTooltip();
        if (onSelectRow) onSelectRow(row.label);
      });
      svg.appendChild(rect);

      const valTxt = el(
        "text",
        {
          x: labelW + w + 7,
          y: y + 19,
          "font-size": "11.5",
          "font-weight": "700",
          fill: "#0f172a",
        },
        formatVal(row.value)
      );
      svg.appendChild(valTxt);
    });

    containerEl.appendChild(svg);
  }

  MedCare.charts = {
    renderDonutChart,
    renderStackedHorizontalBars,
    renderGroupedBars,
    renderHorizontalBars,
  };
})(window);
