/* ==========================================================================
   NEXUS // DYNAMIC WORKBOOK ENGINE
   ========================================================================== */

// --- INITIAL STATE ---
let ledgerData = [
    { id: 1, month: "January", gross: 24500, marketing: 6000, tech: 1800, headcount: 3500 },
    { id: 2, month: "February", gross: 22000, marketing: 5500, tech: 1800, headcount: 3500 },
    { id: 3, month: "March", gross: 28500, marketing: 7000, tech: 1900, headcount: 3500 },
    { id: 4, month: "April", gross: 21500, marketing: 5000, tech: 1800, headcount: 4200 },
    { id: 5, month: "May", gross: 23800, marketing: 5800, tech: 1900, headcount: 4200 },
    { id: 6, month: "June", gross: 26500, marketing: 6200, tech: 2000, headcount: 4200 }
];

// Month name helper for added rows
const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

// Active sheet views
let activeSheet = "summary";

// Chart reference
let ledgerChart = null;

// --- INITIALIZATION ---
document.addEventListener("DOMContentLoaded", () => {
    // 1. Initialise Icons
    lucide.createIcons();

    // 2. Set Header Date
    const dateElement = document.getElementById("current-date");
    const options = { day: '2-digit', month: 'short', year: 'numeric' };
    dateElement.textContent = new Date().toLocaleDateString('en-GB', options);

    // 3. Start Particle Animation
    initParticleCanvas();

    // 4. Initialize Trends Chart
    initChart();

    // 5. Draw Spreadsheet table
    renderLedgerSheet();

    // 6. Calculate Aggregates
    recalculateWorkbook();

    // 7. Setup Event Handlers
    setupEventListeners();
});

// ==========================================================================
// BACKGROUND CANVAS PARTICLE ANIMATION
// ==========================================================================
function initParticleCanvas() {
    const canvas = document.getElementById("particle-canvas");
    const ctx = canvas.getContext("2d");

    let particles = [];
    const particleCount = 60;
    const maxConnectionDistance = 120;

    function resizeCanvas() {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
    }
    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);

    class Particle {
        constructor() {
            this.x = Math.random() * canvas.width;
            this.y = Math.random() * canvas.height;
            this.vx = (Math.random() - 0.5) * 0.4;
            this.vy = (Math.random() - 0.5) * 0.4;
            this.radius = Math.random() * 2 + 1;
        }

        update() {
            this.x += this.vx;
            this.y += this.vy;

            if (this.x < 0 || this.x > canvas.width) this.vx = -this.vx;
            if (this.y < 0 || this.y > canvas.height) this.vy = -this.vy;
        }

        draw() {
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
            ctx.fillStyle = "rgba(5, 217, 232, 0.15)";
            ctx.fill();
        }
    }

    for (let i = 0; i < particleCount; i++) {
        particles.push(new Particle());
    }

    function animate() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        particles.forEach(p => {
            p.update();
            p.draw();
        });

        // Draw connecting lines
        for (let i = 0; i < particles.length; i++) {
            for (let j = i + 1; j < particles.length; j++) {
                const dx = particles[i].x - particles[j].x;
                const dy = particles[i].y - particles[j].y;
                const dist = Math.sqrt(dx * dx + dy * dy);

                if (dist < maxConnectionDistance) {
                    ctx.beginPath();
                    ctx.moveTo(particles[i].x, particles[i].y);
                    ctx.lineTo(particles[j].x, particles[j].y);
                    const alpha = (1 - (dist / maxConnectionDistance)) * 0.06;
                    ctx.strokeStyle = `rgba(5, 217, 232, ${alpha})`;
                    ctx.lineWidth = 1;
                    ctx.stroke();
                }
            }
        }

        requestAnimationFrame(animate);
    }
    animate();
}

// ==========================================================================
// WORKBOOK SHEET NAVIGATION
// ==========================================================================
function switchSheet(sheetName) {
    activeSheet = sheetName;

    // Toggle active sheet content sections
    document.querySelectorAll(".sheet-section").forEach(sec => {
        sec.style.display = "none";
    });
    document.getElementById(`sheet-${sheetName}`).style.display = "block";

    // Toggle active tab buttons styling
    document.querySelectorAll(".sheet-tab").forEach(tab => {
        tab.classList.remove("active");
        if (tab.dataset.sheet === sheetName) tab.classList.add("active");
    });

    // Update Header titles dynamically
    const headerTitle = document.getElementById("active-sheet-title");
    const headerDesc = document.getElementById("active-sheet-desc");

    if (sheetName === "summary") {
        headerTitle.textContent = "Executive Summary";
        headerDesc.textContent = "High-level financial summaries and operational health indicators.";
        // Refresh charts
        renderLedgerChart();
    } else if (sheetName === "ledger") {
        headerTitle.textContent = "Financial Ledger";
        headerDesc.textContent = "Interactive workbook transactions registry. Cell changes sync live with all sheets.";
    } else if (sheetName === "builder") {
        headerTitle.textContent = "Report Compiler";
        headerDesc.textContent = "Configure parameters and compile report artifacts directly from the active workbook.";
    }
}

// ==========================================================================
// SPREADSHEET LEDGER RENDERING & AUTO-RECALCULATE
// ==========================================================================
function renderLedgerSheet() {
    const tbody = document.getElementById("ledger-tbody");
    tbody.innerHTML = "";

    ledgerData.forEach((row, idx) => {
        const netMargin = row.gross - (row.marketing + row.tech + row.headcount);
        const tr = document.createElement("tr");

        tr.innerHTML = `
            <td class="cell-idx">${idx + 1}</td>
            <td><input type="text" class="cell-input" value="${row.month}" data-row="${idx}" data-field="month"></td>
            <td><input type="number" class="cell-input number-input" value="${row.gross}" data-row="${idx}" data-field="gross"></td>
            <td><input type="number" class="cell-input number-input" value="${row.marketing}" data-row="${idx}" data-field="marketing"></td>
            <td><input type="number" class="cell-input number-input" value="${row.tech}" data-row="${idx}" data-field="tech"></td>
            <td><input type="number" class="cell-input number-input" value="${row.headcount}" data-row="${idx}" data-field="headcount"></td>
            <td class="calculated-cell ${netMargin < 0 ? 'negative' : ''}" id="net-${idx}">$${netMargin.toLocaleString('en-US')}</td>
        `;

        tbody.appendChild(tr);
    });

    // Attach change listeners to cells
    document.querySelectorAll(".cell-input").forEach(input => {
        input.addEventListener("change", handleCellChange);
    });
}

function handleCellChange(e) {
    const rowIdx = parseInt(e.target.dataset.row);
    const field = e.target.dataset.field;
    let val = e.target.value;

    if (field !== "month") {
        val = parseFloat(val) || 0;
        e.target.value = val; // clamp value back to numeric format
    }

    // Save to state
    ledgerData[rowIdx][field] = val;

    // Recalculate row's net margin
    const row = ledgerData[rowIdx];
    const rowMargin = row.gross - (row.marketing + row.tech + row.headcount);
    const marginCell = document.getElementById(`net-${rowIdx}`);
    marginCell.textContent = `$${rowMargin.toLocaleString('en-US')}`;
    if (rowMargin < 0) marginCell.classList.add("negative");
    else marginCell.classList.remove("negative");

    // Add Audit Log
    addAuditLog(`Cell edited: Row ${rowIdx + 1}, Field [${field.toUpperCase()}] updated to ${field === 'month' ? val : '$' + val.toLocaleString()}`, "info");

    // Recalculate workbook aggregates
    recalculateWorkbook();
}

function recalculateWorkbook() {
    let sumGross = 0;
    let sumMarketing = 0;
    let sumTech = 0;
    let sumPayroll = 0;
    let sumMargin = 0;

    ledgerData.forEach(row => {
        const net = row.gross - (row.marketing + row.tech + row.headcount);
        sumGross += row.gross;
        sumMarketing += row.marketing;
        sumTech += row.tech;
        sumPayroll += row.headcount;
        sumMargin += net;
    });

    const totalCosts = sumMarketing + sumTech + sumPayroll;
    const efficiency = sumGross > 0 ? ((sumMargin / sumGross) * 100).toFixed(1) : "0.0";

    // Update bottom Sum rows (Spreadsheet footers)
    document.getElementById("sum-gross").textContent = `$${sumGross.toLocaleString('en-US')}`;
    document.getElementById("sum-marketing").textContent = `$${sumMarketing.toLocaleString('en-US')}`;
    document.getElementById("sum-tech").textContent = `$${sumTech.toLocaleString('en-US')}`;
    document.getElementById("sum-payroll").textContent = `$${sumPayroll.toLocaleString('en-US')}`;
    document.getElementById("sum-margin").textContent = `$${sumMargin.toLocaleString('en-US')}`;

    // Update Executive Summary Metrics Cards with Rolling animations
    const prevGross = parseFloat(document.getElementById("kpi-gross").textContent.replace(/,/g, ''));
    animateValue("kpi-gross", prevGross, sumGross, true, false);

    const prevCosts = parseFloat(document.getElementById("kpi-costs").textContent.replace(/,/g, ''));
    animateValue("kpi-costs", prevCosts, totalCosts, true, false);

    const prevMargin = parseFloat(document.getElementById("kpi-margin").textContent.replace(/,/g, ''));
    animateValue("kpi-margin", prevMargin, sumMargin, true, false);

    document.getElementById("ratio-text").textContent = `${efficiency}%`;
    document.getElementById("margin-percentage").textContent = `${efficiency}%`;
    updateEfficiencyCircle(efficiency);

    // Sync charts
    renderLedgerChart();
}

// Roll Animation for numbers
function animateValue(id, start, end, formatCurrency = false, decimal = false) {
    const obj = document.getElementById(id);
    if (!obj) return;
    
    if (start === end) {
        obj.textContent = formatNumberText(end, formatCurrency, decimal);
        return;
    }

    const duration = 1200;
    let startTimestamp = null;

    const step = (timestamp) => {
        if (!startTimestamp) startTimestamp = timestamp;
        const progress = Math.min((timestamp - startTimestamp) / duration, 1);
        const current = start + progress * (end - start);
        obj.textContent = formatNumberText(current, formatCurrency, decimal);
        if (progress < 1) {
            window.requestAnimationFrame(step);
        } else {
            obj.textContent = formatNumberText(end, formatCurrency, decimal);
        }
    };
    window.requestAnimationFrame(step);
}

function formatNumberText(val, isCurrency, isDecimal) {
    if (isNaN(val)) return "0";
    if (isCurrency) {
        return val.toLocaleString('en-US', {
            minimumFractionDigits: isDecimal ? 2 : 0,
            maximumFractionDigits: isDecimal ? 2 : 0
        });
    }
    return val.toLocaleString('en-US', {
        minimumFractionDigits: isDecimal ? 2 : 0,
        maximumFractionDigits: isDecimal ? 2 : 0
    });
}

function updateEfficiencyCircle(percent) {
    const circle = document.getElementById("margin-progress-circle");
    if (!circle) return;

    // Circumference = 251.2
    const circumference = 251.2;
    const cleanPercent = Math.max(0, Math.min(100, parseFloat(percent)));
    const offset = circumference - (cleanPercent / 100) * circumference;
    circle.style.strokeDashoffset = offset;
}

// ==========================================================================
// CHART CONFIGURATIONS (CHART.JS)
// ==========================================================================
function initChart() {
    const ctx = document.getElementById("ledger-trend-chart").getContext("2d");
    ledgerChart = new Chart(ctx, {
        type: 'bar',
        data: { labels: [], datasets: [] },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: { color: '#9094a6', font: { family: 'Inter', size: 11 } }
                }
            },
            scales: {
                x: {
                    grid: { color: 'rgba(255, 255, 255, 0.04)', drawBorder: false },
                    ticks: { color: '#9094a6', font: { family: 'Share Tech Mono', size: 11 } }
                },
                y: {
                    grid: { color: 'rgba(255, 255, 255, 0.04)', drawBorder: false },
                    ticks: { 
                        color: '#9094a6', 
                        font: { family: 'Share Tech Mono', size: 11 },
                        callback: function(value) { return '$' + value.toLocaleString(); }
                    }
                }
            },
            interaction: { intersect: false, mode: 'index' }
        }
    });
}

function renderLedgerChart() {
    if (!ledgerChart) return;

    const labels = ledgerData.map(r => r.month);
    const grossValues = ledgerData.map(r => r.gross);
    const costValues = ledgerData.map(r => r.marketing + r.tech + r.headcount);

    ledgerChart.data.labels = labels;
    ledgerChart.data.datasets = [
        {
            type: 'line',
            label: 'Gross Revenue',
            data: grossValues,
            borderColor: '#05d9e8',
            borderWidth: 3,
            pointBackgroundColor: '#00bfff',
            pointHoverRadius: 6,
            fill: false,
            tension: 0.3
        },
        {
            type: 'bar',
            label: 'Operating Costs',
            data: costValues,
            backgroundColor: 'rgba(255, 42, 109, 0.6)',
            borderColor: '#ff2a6d',
            borderWidth: 1.5,
            borderRadius: 4
        }
    ];

    ledgerChart.update('none');
}

// ==========================================================================
// EXPORTER & LEDGER MODIFICATION ACTIONS
// ==========================================================================
function addLedgerRow() {
    const nextIdx = ledgerData.length;
    // pick month looping
    const monthName = MONTH_NAMES[nextIdx % 12];

    const newRow = {
        id: nextIdx + 1,
        month: monthName,
        gross: 0,
        marketing: 0,
        tech: 0,
        headcount: 0
    };

    ledgerData.push(newRow);
    renderLedgerSheet();
    recalculateWorkbook();
    addAuditLog(`Row added: Created new record node for month [${monthName.toUpperCase()}]`, "success");
    pushToast("Spreadsheet Row Added", `New record for ${monthName} successfully appended.`, "success");
}

function exportLedgerCSV() {
    let csvContent = "Month,Gross Revenue,Marketing Spend,Tech Stack Costs,Headcount Payroll,Net Margin\n";
    
    ledgerData.forEach(row => {
        const net = row.gross - (row.marketing + row.tech + row.headcount);
        csvContent += `"${row.month}",${row.gross},${row.marketing},${row.tech},${row.headcount},${net}\n`;
    });

    // Create download element
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", "NEXUS_FINANCIAL_LEDGER.csv");
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    addAuditLog("Workbook exported as CSV flat data structure.", "system");
    pushToast("CSV Export Started", "Export file compiled. Saving download local cache.", "info");
}

// ==========================================================================
// AUTOMATED REPORT COMPILER LOGIC
// ==========================================================================
function startReportCompilation(e) {
    e.preventDefault();

    const period = document.getElementById("comp-period").value;
    const format = document.getElementById("comp-format").value;
    const template = document.getElementById("comp-template").value;

    const compileBtn = document.getElementById("compile-btn");
    const progressContainer = document.getElementById("progress-container");
    const progressBar = document.getElementById("compiler-progress-bar");
    const progressStatus = document.getElementById("progress-status-text");
    const progressPercent = document.getElementById("progress-percent-val");

    // Clear logs
    const consoleLogs = document.getElementById("compiler-console-logs");
    consoleLogs.innerHTML = "";

    const addConsoleLog = (msg, type = "system") => {
        const log = document.createElement("div");
        log.className = "console-log";
        const time = new Date().toLocaleTimeString('en-US', { hour12: false });
        log.innerHTML = `<span class="log-time">[${time}]</span><span class="log-text ${type}">${msg}</span>`;
        consoleLogs.appendChild(log);
        consoleLogs.scrollTop = consoleLogs.scrollHeight;
    };

    // Begin simulation sequence
    compileBtn.disabled = true;
    progressContainer.style.display = "block";
    
    addConsoleLog("Compiler Task Initiated. Initializing export structures...", "system");

    const steps = [
        { progress: 20, status: "Parsing Schema", log: "Reading worksheets: [Summary, Ledger] schemas...", type: "system" },
        { progress: 45, status: "SQL Aggregation", log: "Calculating rollup formulas. Total gross and margin YTD...", type: "info" },
        { progress: 70, status: "Chart Rendering", log: "Compiling vector charts trend paths. Redrawing canvas layers...", type: "info" },
        { progress: 90, status: "Assembly Compiler", log: `Finalizing vector file layout. Formatting output format: [${format}]...`, type: "success" },
        { progress: 100, status: "Finalized", log: `Compilation success. Document mapped. Opening preview overlay.`, type: "success" }
    ];

    let currentStep = 0;
    const runStep = () => {
        if (currentStep < steps.length) {
            const step = steps[currentStep];
            progressBar.style.width = `${step.progress}%`;
            progressPercent.textContent = `${step.progress}%`;
            progressStatus.textContent = step.status;
            addConsoleLog(step.log, step.type);
            currentStep++;
            setTimeout(runStep, 1000);
        } else {
            // Done
            compileBtn.disabled = false;
            progressContainer.style.display = "none";
            
            // Open Report Modal
            renderModalReport(period, format, template);
            document.getElementById("report-modal-overlay").classList.add("active");
            document.getElementById("report-modal").classList.add("active");

            pushToast("Compilation Complete", "Report compiled and preview loaded.", "success");
            addAuditLog(`Compiled YTD report outputted as ${format} structure.`, "success");
        }
    };

    setTimeout(runStep, 400);
}

function renderModalReport(period, format, template) {
    const container = document.getElementById("pdf-report-view");
    container.innerHTML = "";

    // Calculations
    let totalGross = 0;
    let totalCosts = 0;
    ledgerData.forEach(r => {
        totalGross += r.gross;
        totalCosts += (r.marketing + r.tech + r.headcount);
    });
    const totalMargin = totalGross - totalCosts;
    const marginRatio = totalGross > 0 ? ((totalMargin / totalGross) * 100).toFixed(1) : "0.0";

    const dateStr = new Date().toLocaleDateString('en-US', { day: '2-digit', month: 'long', year: 'numeric' });

    let rowsHTML = "";
    ledgerData.forEach(r => {
        const net = r.gross - (r.marketing + r.tech + r.headcount);
        rowsHTML += `
            <tr>
                <td>${r.month}</td>
                <td style="text-align: right; font-family: monospace;">$${r.gross.toLocaleString()}</td>
                <td style="text-align: right; font-family: monospace;">$${(r.marketing + r.tech + r.headcount).toLocaleString()}</td>
                <td style="text-align: right; font-family: monospace; color: ${net < 0 ? '#ff2a6d' : '#05f096'};">$${net.toLocaleString()}</td>
            </tr>
        `;
    });

    container.innerHTML = `
        <div class="pdf-header">
            <div class="pdf-brand">NEXUS<span>// REPORT</span></div>
            <div class="pdf-meta">
                <div>Document ID: RPT-FY26-${Math.floor(Math.random() * 8999 + 1000)}</div>
                <div>Compiled Date: ${dateStr}</div>
                <div>Format: ${format} File Type</div>
            </div>
        </div>

        <div class="pdf-title-block">
            <h2>FINANCIAL AUDIT STATEMENT</h2>
            <p>Export Node: Local SQL Ledger Cluster // Period: ${period === '6m' ? 'YTD Last 6 Months' : (period === '3m' ? 'Last Quarter (Q2)' : 'Full Fiscal Year (FY26)')}</p>
        </div>

        <div>
            <div class="pdf-section-title">YTD Aggregation Summary</div>
            <div class="pdf-summary-grid">
                <div class="pdf-summary-box">
                    <div class="pdf-box-label">Gross Consolidated Revenue</div>
                    <div class="pdf-box-val">$${totalGross.toLocaleString()}</div>
                </div>
                <div class="pdf-summary-box" style="border-color: rgba(255, 42, 109, 0.2)">
                    <div class="pdf-box-label">Consolidated Operating Costs</div>
                    <div class="pdf-box-val" style="color: var(--neon-rose);">$${totalCosts.toLocaleString()}</div>
                </div>
                <div class="pdf-summary-box" style="border-color: rgba(5, 240, 150, 0.2)">
                    <div class="pdf-box-label">Net Performance Yield</div>
                    <div class="pdf-box-val" style="color: var(--neon-emerald);">$${totalMargin.toLocaleString()} (${marginRatio}%)</div>
                </div>
            </div>
        </div>

        <div>
            <div class="pdf-section-title">Worksheet Ledger Summary Data</div>
            <table class="pdf-table">
                <thead>
                    <tr>
                        <th>Month Period</th>
                        <th style="text-align: right;">Gross Influx</th>
                        <th style="text-align: right;">Cost Outflux</th>
                        <th style="text-align: right;">Net Inflow</th>
                    </tr>
                </thead>
                <tbody>
                    ${rowsHTML}
                    <tr class="total-row">
                        <td>AGGREGATED TOTALS</td>
                        <td style="text-align: right; font-family: monospace;">$${totalGross.toLocaleString()}</td>
                        <td style="text-align: right; font-family: monospace;">$${totalCosts.toLocaleString()}</td>
                        <td style="text-align: right; font-family: monospace; color: ${totalMargin < 0 ? '#ff2a6d' : '#05f096'};">$${totalMargin.toLocaleString()}</td>
                    </tr>
                </tbody>
            </table>
        </div>

        <div class="pdf-watermark">
            CONFIDENTIAL // NEXUS REPORTING ENGINE SECURE NODE AUTOMATION SYSTEM v4.1
        </div>
    `;
}

// ==========================================================================
// TOAST NOTIFICATIONS & AUDIT LOGGER
// ==========================================================================
function pushToast(title, message, type = "success") {
    const container = document.getElementById("toast-container");
    const toast = document.createElement("div");
    toast.className = `toast ${type}`;
    
    const icon = type === "success" ? "check-circle" : "info";
    
    toast.innerHTML = `
        <i data-lucide="${icon}"></i>
        <div class="toast-content">
            <div class="toast-title">${title}</div>
            <div class="toast-msg">${message}</div>
        </div>
    `;
    
    container.appendChild(toast);
    lucide.createIcons();

    setTimeout(() => {
        toast.classList.add("fade-out");
        toast.addEventListener("animationend", () => {
            toast.remove();
        });
    }, 4000);
}

function addAuditLog(msg, type = "info") {
    const logs = document.getElementById("audit-logs");
    if (!logs) return;

    const log = document.createElement("div");
    log.className = "audit-log";
    const time = new Date().toLocaleTimeString('en-US', { hour12: false });
    
    log.innerHTML = `<span class="log-time">[${time}]</span><span class="log-text ${type}">${msg}</span>`;
    
    logs.appendChild(log);
    logs.scrollTop = logs.scrollHeight;

    while (logs.children.length > 20) {
        logs.removeChild(logs.firstChild);
    }
}

// ==========================================================================
// VIEW EVENT HANDLERS
// ==========================================================================
function setupEventListeners() {
    // Tab switching triggers
    document.querySelectorAll(".sheet-tab").forEach(tab => {
        tab.addEventListener("click", (e) => {
            switchSheet(e.currentTarget.dataset.sheet);
        });
    });

    // Add row button
    document.getElementById("add-row-btn").addEventListener("click", addLedgerRow);

    // Export CSV button
    document.getElementById("export-csv-btn").addEventListener("click", exportLedgerCSV);

    // Compilation Form Submit
    document.getElementById("compiler-form").addEventListener("submit", startReportCompilation);

    // Modal Close Triggers
    const overlay = document.getElementById("report-modal-overlay");
    const modal = document.getElementById("report-modal");

    const closeModal = () => {
        overlay.classList.remove("active");
        modal.classList.remove("active");
    };

    document.getElementById("close-modal-btn").addEventListener("click", closeModal);
    document.getElementById("modal-close-btn").addEventListener("click", closeModal);
    overlay.addEventListener("click", closeModal);

    // Modal download button action
    document.getElementById("download-report-btn").addEventListener("click", () => {
        pushToast("File Saved Locally", "The compiled file was saved to your downloads cache.", "success");
        closeModal();
    });
}
