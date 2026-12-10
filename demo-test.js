/**
 * MODAL 3: INTERACTIVE BILINGUAL FREE DEMO HTML TEST ENGINE
 * (Defaults to Hindi for Hindi-medium students, with Bilingual/English switch)
 */
let demoAnswers = {};
let demoLangMode = "hi"; // 'hi' | 'bilingual' | 'en'
let demoSubmitted = false;
let demoSecondsLeft = 300;
let demoTimerInterval = null;

function openDemoModal() {
  openModalElement("demo-modal");
  resetDemoTest();
}

function resetDemoTest() {
  demoAnswers = {};
  demoSubmitted = false;
  demoSecondsLeft = 300;
  document.getElementById("submit-demo-btn").classList.remove("hidden");
  renderDemoQuestions();
  startDemoTimer();
}

function startDemoTimer() {
  if (demoTimerInterval) clearInterval(demoTimerInterval);
  updateDemoTimerDisplay();
  demoTimerInterval = setInterval(() => {
    if (demoSubmitted) {
      clearInterval(demoTimerInterval);
      return;
    }
    demoSecondsLeft--;
    updateDemoTimerDisplay();
    if (demoSecondsLeft <= 0) {
      clearInterval(demoTimerInterval);
      submitDemoTest();
    }
  }, 1000);
}

function updateDemoTimerDisplay() {
  const mins = String(Math.floor(demoSecondsLeft / 60)).padStart(2, "0");
  const secs = String(demoSecondsLeft % 60).padStart(2, "0");
  document.getElementById("demo-timer").textContent = `${mins}:${secs}`;
}

function toggleDemoLanguage() {
  const btn = document.getElementById("demo-lang-btn");
  if (demoLangMode === "hi") {
    demoLangMode = "bilingual";
    btn.textContent = "भाषा: दोनों (HI+EN)";
  } else if (demoLangMode === "bilingual") {
    demoLangMode = "en";
    btn.textContent = "Lang: English";
  } else {
    demoLangMode = "hi";
    btn.textContent = "भाषा: हिंदी (Switch)";
  }
  if (!demoSubmitted) {
    renderDemoQuestions();
  }
}

function selectDemoOption(qId, optKey) {
  if (demoSubmitted) return;
  demoAnswers[qId] = optKey;
  renderDemoQuestions();
}

function renderDemoQuestions() {
  const body = document.getElementById("demo-body");
  body.innerHTML = APP_CONFIG.demoQuestions.map((q, index) => {
    const selected = demoAnswers[q.id] || null;
    let qTextHtml = "";
    if (demoLangMode === "bilingual") {
      qTextHtml = `
        <p class="font-bold text-slate-900 text-xs sm:text-sm">${index + 1}. ${q.hi}</p>
        <p class="font-medium text-slate-600 text-xs sm:text-sm mt-1">${q.en}</p>
      `;
    } else if (demoLangMode === "hi") {
      qTextHtml = `<p class="font-bold text-slate-900 text-xs sm:text-sm">${index + 1}. ${q.hi}</p>`;
    } else {
      qTextHtml = `<p class="font-bold text-slate-900 text-xs sm:text-sm">${index + 1}. ${q.en}</p>`;
    }

    const optionsHtml = q.options.map(opt => {
      const isSelected = selected === opt.key;
      const isOptionE = opt.key === "E";
      let optLabel = opt.hi;
      if (demoLangMode === "bilingual") {
        optLabel = `${opt.hi} / ${opt.en}`;
      } else if (demoLangMode === "en") {
        optLabel = opt.en;
      }

      let btnStyle = "bg-white border-slate-200 text-slate-800 hover:bg-slate-50";
      if (isSelected && isOptionE) {
        btnStyle = "bg-amber-50 border-amber-500 text-amber-950 ring-1 ring-amber-500";
      } else if (isSelected) {
        btnStyle = "bg-blue-50 border-blue-600 text-blue-950 ring-1 ring-blue-600";
      } else if (isOptionE) {
        btnStyle = "bg-slate-50 border-dashed border-slate-300 text-slate-600 hover:bg-amber-50/50";
      }

      return `
        <button type="button" onclick="selectDemoOption(${q.id}, '${opt.key}')" class="w-full text-left border rounded-xl px-3.5 py-2.5 text-xs sm:text-sm flex items-center gap-3 transition ${btnStyle}">
          <span class="w-6 h-6 rounded-full border flex items-center justify-center font-extrabold text-xs shrink-0 ${isSelected ? 'bg-slate-900 text-white border-slate-900' : 'border-slate-400 text-slate-700'}">
            ${opt.key}
          </span>
          <span class="font-medium">${optLabel}</span>
        </button>
      `;
    }).join("");

    return `
      <div class="bg-slate-50/70 border border-slate-200 rounded-2xl p-4">
        <div class="mb-3">${qTextHtml}</div>
        <div class="space-y-2">${optionsHtml}</div>
      </div>
    `;
  }).join("");
}

function submitDemoTest() {
  demoSubmitted = true;
  if (demoTimerInterval) clearInterval(demoTimerInterval);
  document.getElementById("submit-demo-btn").classList.add("hidden");

  let correctCount = 0;
  let wrongCount = 0;
  let optionECount = 0;
  let unshadedBlankCount = 0;

  const breakdownHtml = APP_CONFIG.demoQuestions.map((q, idx) => {
    const chosen = demoAnswers[q.id] || null;
    let statusBadge = "";
    let deltaText = "";

    if (!chosen) {
      unshadedBlankCount++;
      statusBadge = `<span class="bg-rose-100 text-rose-800 font-bold px-2 py-0.5 rounded text-[11px]">खाली छोड़ा (बिना Option E)</span>`;
      deltaText = `<span class="text-rose-700 font-extrabold">&minus;0.67 अंक</span>`;
    } else if (chosen === "E") {
      optionECount++;
      statusBadge = `<span class="bg-amber-100 text-amber-800 font-bold px-2 py-0.5 rounded text-[11px]">Option E चुना</span>`;
      deltaText = `<span class="text-slate-600 font-bold">0.00 अंक</span>`;
    } else if (chosen === q.correct) {
      correctCount++;
      statusBadge = `<span class="bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded text-[11px]">सही (${chosen})</span>`;
      deltaText = `<span class="text-emerald-700 font-extrabold">+2.00 अंक</span>`;
    } else {
      wrongCount++;
      statusBadge = `<span class="bg-rose-100 text-rose-800 font-bold px-2 py-0.5 rounded text-[11px]">गलत (${chosen} | सही: ${q.correct})</span>`;
      deltaText = `<span class="text-rose-700 font-extrabold">&minus;0.67 अंक</span>`;
    }

    return `
      <div class="bg-white border border-slate-200 rounded-xl p-3.5 text-xs space-y-1.5">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <span class="font-bold text-slate-900">प्रश्न ${idx + 1}. ${q.hi}</span>
          <div class="flex items-center gap-2 shrink-0">
            ${statusBadge}
            ${deltaText}
          </div>
        </div>
        <p class="text-slate-600 bg-slate-50 p-2 rounded-lg leading-relaxed"><strong>व्याख्या:</strong> ${q.explanation}</p>
      </div>
    `;
  }).join("");

  const rawScore = (correctCount * 2) - ((wrongCount + unshadedBlankCount) * (2 / 3));
  const finalScore = rawScore.toFixed(2);
  const maxScore = (APP_CONFIG.demoQuestions.length * 2).toFixed(2);

  const body = document.getElementById("demo-body");
  body.innerHTML = `
    <div class="bg-slate-900 text-white rounded-2xl p-4 sm:p-5 text-center">
      <span class="text-xs uppercase tracking-wider font-bold text-amber-400">RSSB OMR स्कोरकार्ड</span>
      <div class="text-3xl sm:text-4xl font-extrabold mt-1">
        ${finalScore} <span class="text-base font-normal text-slate-400">/ ${maxScore}</span>
      </div>

      <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-4 text-xs">
        <div class="bg-emerald-950/70 border border-emerald-700/50 rounded-xl p-2">
          <span class="block font-extrabold text-emerald-400 text-base">${correctCount}</span>
          <span class="text-slate-300">सही (+2)</span>
        </div>
        <div class="bg-rose-950/70 border border-rose-700/50 rounded-xl p-2">
          <span class="block font-extrabold text-rose-400 text-base">${wrongCount}</span>
          <span class="text-slate-300">गलत (&minus;0.67)</span>
        </div>
        <div class="bg-amber-950/70 border border-amber-700/50 rounded-xl p-2">
          <span class="block font-extrabold text-amber-400 text-base">${optionECount}</span>
          <span class="text-slate-300">Option E (0)</span>
        </div>
        <div class="bg-rose-950/70 border border-rose-700/50 rounded-xl p-2">
          <span class="block font-extrabold text-rose-300 text-base">${unshadedBlankCount}</span>
          <span class="text-slate-300">खाली दंड (&minus;0.67)</span>
        </div>
      </div>

      <div class="mt-4 pt-4 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-center gap-2.5">
        <button type="button" onclick="openCheckoutModal('cet-grad-10')" class="w-full sm:w-auto bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-extrabold text-xs sm:text-sm px-4 py-2.5 rounded-xl transition">
          Buy Full 10-Test CET Series — ₹10
        </button>
        <button type="button" onclick="openCheckoutModal('all-access-49')" class="w-full sm:w-auto bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs sm:text-sm px-4 py-2.5 rounded-xl transition">
          Unlock All 2027 Exams — ₹49
        </button>
      </div>
    </div>

    <div class="space-y-2.5">
      <h4 class="font-extrabold text-slate-900 text-sm">प्रश्नवार OMR विश्लेषण एवं व्याख्या</h4>
      ${breakdownHtml}
    </div>
  `;
}
