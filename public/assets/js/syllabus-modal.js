/**
 * MODAL 1: SYLLABUS & 10-TEST SCHEDULE HANDLERS
 */
function openSyllabusModal(defaultTab = "syllabus") {
  openModalElement("syllabus-modal");
  switchSyllabusTab(defaultTab);
}

function switchSyllabusTab(tabName) {
  const btnSyl = document.getElementById("tab-btn-syllabus");
  const btnSch = document.getElementById("tab-btn-schedule");
  const panelSyl = document.getElementById("tab-panel-syllabus");
  const panelSch = document.getElementById("tab-panel-schedule");

  if (tabName === "syllabus") {
    btnSyl.className = "py-2 px-3 rounded-xl text-xs sm:text-sm font-bold transition bg-white text-slate-900 shadow-xs";
    btnSch.className = "py-2 px-3 rounded-xl text-xs sm:text-sm font-bold transition text-slate-600 hover:text-slate-900";
    panelSyl.classList.remove("hidden");
    panelSch.classList.add("hidden");
  } else {
    btnSch.className = "py-2 px-3 rounded-xl text-xs sm:text-sm font-bold transition bg-white text-slate-900 shadow-xs";
    btnSyl.className = "py-2 px-3 rounded-xl text-xs sm:text-sm font-bold transition text-slate-600 hover:text-slate-900";
    panelSch.classList.remove("hidden");
    panelSyl.classList.add("hidden");
  }
}
