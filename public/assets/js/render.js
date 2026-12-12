/** Renders the data-driven sections (coming soon, syllabus, schedule, FAQ). */
function renderComingSoonGrid() {
  const grid = document.getElementById("coming-soon-grid");
  grid.innerHTML = APP_CONFIG.comingSoonExams.map(exam => `
    <div class="up-item${exam.highlight ? " is-next" : ""}">
      <span class="when">${exam.badge}</span>
      <h3>${exam.name}</h3>
      <span class="body">${exam.body}</span>
      <span class="note">${exam.statusNote}</span>
    </div>
  `).join("");
}

function renderSyllabusAccordion() {
  const container = document.getElementById("tab-panel-syllabus");
  container.innerHTML = APP_CONFIG.syllabusModules.map((mod, idx) => `
    <details class="group bg-slate-50 border border-slate-200 rounded-xl overflow-hidden" ${idx === 0 ? "open" : ""}>
      <summary class="cursor-pointer list-none px-4 py-3 font-bold text-xs sm:text-sm text-slate-900 flex items-center justify-between gap-2 select-none hover:bg-slate-100 transition">
        <span>${mod.title}</span>
        <span class="text-slate-500 group-open:rotate-180 transition-transform text-xs">&#9660;</span>
      </summary>
      <div class="px-4 pb-3.5 pt-2 text-xs sm:text-sm text-slate-700 leading-relaxed border-t border-slate-200/70 bg-white">
        ${mod.scope}
      </div>
    </details>
  `).join("");
}

function renderScheduleTable() {
  const tbody = document.getElementById("schedule-table-body");
  tbody.innerHTML = APP_CONFIG.sprintSchedule.map(row => `
    <tr class="hover:bg-slate-50">
      <td class="py-3 px-3 font-bold text-slate-900 align-top">${row.phase}</td>
      <td class="py-3 px-3 font-semibold text-emerald-700 whitespace-nowrap align-top">${row.days}</td>
      <td class="py-3 px-3 text-slate-700 leading-relaxed align-top">${row.breakdown}</td>
      <td class="py-3 px-3 text-slate-600 font-medium align-top">${row.format}</td>
    </tr>
  `).join("");
}

function renderFaqAccordion() {
  const container = document.getElementById("faq-accordion");
  container.innerHTML = APP_CONFIG.faqs.map((item, idx) => `
    <details class="faq" ${idx === 0 ? "open" : ""}>
      <summary>${item.q}</summary>
      <div class="ans">${item.a}</div>
    </details>
  `).join("");
}
