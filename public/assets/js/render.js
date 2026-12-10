/** Renders the data-driven sections (coming soon, syllabus, schedule, FAQ). */
function renderComingSoonGrid() {
  const grid = document.getElementById("coming-soon-grid");
  grid.innerHTML = APP_CONFIG.comingSoonExams.map(exam => {
    const badgeClasses = exam.highlight
      ? "bg-blue-100 text-blue-800 border-blue-200"
      : "bg-slate-100 text-slate-700 border-slate-200";
    return `
      <div class="bg-white rounded-2xl border border-slate-200 p-3.5 sm:p-4 flex flex-col justify-between shadow-2xs hover:border-slate-300 transition">
        <div>
          <span class="inline-block text-[10px] sm:text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${badgeClasses} mb-2">
            ${exam.badge}
          </span>
          <h3 class="font-bold text-slate-900 text-xs sm:text-sm leading-snug">
            ${exam.name}
          </h3>
          <p class="text-[11px] font-semibold text-slate-500 mt-1">
            ${exam.body}
          </p>
        </div>
        <p class="text-[11px] text-slate-600 mt-2.5 pt-2 border-t border-slate-100 leading-relaxed">
          ${exam.statusNote}
        </p>
      </div>
    `;
  }).join("");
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
    <details class="group bg-white border border-slate-200 rounded-2xl shadow-2xs overflow-hidden" ${idx === 0 ? "open" : ""}>
      <summary class="cursor-pointer list-none px-4 sm:px-5 py-4 font-bold text-xs sm:text-sm text-slate-900 flex items-center justify-between gap-3 select-none hover:bg-slate-50 transition">
        <span>${item.q}</span>
        <span class="w-6 h-6 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center shrink-0 group-open:rotate-180 transition-transform text-xs">&#9660;</span>
      </summary>
      <div class="px-4 sm:px-5 pb-4 pt-2 text-xs sm:text-sm text-slate-600 leading-relaxed border-t border-slate-100">
        ${item.a}
      </div>
    </details>
  `).join("");
}
