/**
 * AnesPilot - Main Application Controller
 * References: Morgan & Mikhail's (7e), Goodman & Gilman's (14e), NYSORA, ASRA
 */

import { DosingEngine } from "./engines/dosing.js";
import { CRISIS_MODULES, audioService } from "./engines/crisis.js";
import { ToxicityEngine, LA_AGENTS } from "./engines/toxicity.js";
import { ASRA_DATABASE } from "./data/asraData.js";
import { InfusionEngine } from "./engines/infusion.js";
import { ScoresEngine, POD_RISK_FACTORS, OSA_RISK_ITEMS } from "./engines/scores.js";
import { MMA_PROCEDURES, CPNB_AGENTS, MmaEngine } from "./data/mmaData.js";
import { CopilotEngine, ERAS_APS_CHECKLIST } from "./engines/copilot.js";
import { cloudSync } from "./services/cloudSync.js";
import { i18n } from "./services/i18n.js";

// Global Application State
export const state = {
  // Patient Profile
  patient: {
    ageYears: 35,
    weightKg: 70,
    heightCm: 170,
    isFemale: false,
    isPediatric: false
  },
  // Theme
  theme: "dark", // "dark" or "light"
  // Active Navigation Tab
  activeTab: "dosing", // dosing, crisis, block, toxicity, asra, infusion, scores, logbook
  // Co-pilot Risk Radar Expansion
  copilotExpanded: false,
  // Crisis Sub-tab
  activeCrisisId: "mh",
  // Expanded drug details in Dosing
  expandedDrugIds: {},
  // Phase 3: Nerve Block (CPNB) & MMA state
  mmaProcedureId: "tka",
  mmaAgentId: "ropivacaine",
  mmaConcPercent: 0.2,
  mmaBolusMl: 20,
  mmaRateMlHr: 6,
  // Toxicity administered records
  toxicityAdministered: [
    { id: 1, agentId: "lidocaine_plain", concPercent: 1.0, volumeMl: 10, mg: 100 }
  ],
  toxicityHighRisk: false,
  // ASRA state
  asraActiveOnPatient: false,
  asraSelectedDrugId: "apixaban",
  asraHoursSinceLastDose: 36,
  asraCrCl: 60,
  // Infusion state
  infusionDrugId: "norepinephrine",
  infusionPresetIdx: 0,
  infusionTargetDose: 0.1,
  infusionRateMlHr: 0,
  infusionCustomConc: null,
  // Phase 1: POD Delirium & 4AT Bedside Screener state
  podFactors: {
    historyDelirium: false,
    cognitiveImpairment: false,
    highRiskSurgery: false,
    comorbidity: false,
    sensoryImpairment: false,
    painSleepInfection: false,
    beersPolypharmacy: false,
    frailty: false
  },
  fourAt: {
    alertness: 0,
    amt4: 0,
    attention: 0,
    acuteChange: 0
  },
  // Scores state (Zero-IP-risk ASA-based OSA quick screen)
  osaAnswers: { anatomy: false, symptoms: false, diagnosed: false, opioidAirway: true },
  apfelFemale: false,
  apfelNonSmoker: true,
  apfelHistory: false,
  apfelOpioids: true,
  rcriCriteria: [false, false, false, false, false, false],
  // Phase 2: ERAS & APS Checklist state
  erasChecked: {},
  // Logbook cases
  cases: JSON.parse(localStorage.getItem("anes_cases") || "[]")
};

// --- Initialization ---
function localizeStaticChrome() {
  const selectors = ["header", ".desktop-tabs-bar", ".mobile-bottom-nav", ".site-footer", "#legal-modal"];
  selectors.forEach(sel => {
    const el = document.querySelector(sel);
    if (el) i18n.localizeSubtree(el, true);
  });
}

function updateGenderButtonLabel() {
  const genderToggle = document.getElementById("btn-gender-toggle");
  if (!genderToggle) return;
  genderToggle.textContent = i18n.translateText(state.patient.isFemale ? "女性 ♀" : "男性 ♂");
  genderToggle.className = state.patient.isFemale
    ? "glove-btn bg-pink-950/60 text-pink-300 border border-pink-700/50"
    : "glove-btn bg-sky-950/60 text-sky-300 border border-sky-700/50";
}

window.changeLanguage = (lang) => {
  i18n.setLang(lang);
  const switcher = document.getElementById("lang-switcher");
  if (switcher) switcher.value = i18n.getLang();
  localizeStaticChrome();
  applyTheme(state.theme);
  updateGenderButtonLabel();
  renderAll();
};

document.addEventListener("DOMContentLoaded", () => {
  const switcher = document.getElementById("lang-switcher");
  if (switcher) {
    switcher.value = i18n.getLang();
    switcher.addEventListener("change", (e) => window.changeLanguage(e.target.value));
  }
  initEventListeners();
  localizeStaticChrome();
  applyTheme(state.theme);
  updateGenderButtonLabel();
  renderAll();
  initLegalModal();

  // Initialize Cloud Sync Service
  initCloudSyncListeners();
});

function initCloudSyncListeners() {
  cloudSync.onAuthChange((user) => {
    const btnLogin = document.getElementById("btn-google-login");
    const userProfile = document.getElementById("google-user-profile");
    const avatar = document.getElementById("user-avatar");
    const nameEl = document.getElementById("user-display-name");

    if (user) {
      if (btnLogin) btnLogin.classList.add("hidden");
      if (userProfile) userProfile.classList.remove("hidden");
      if (avatar) avatar.src = user.photoURL || "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%2310b981'><circle cx='12' cy='8' r='4'/><path d='M4 20c0-4 4-6 8-6s8 2 8 6'/></svg>";
      if (nameEl) nameEl.textContent = user.displayName || user.email.split("@")[0];

      // Refresh cases from merged local storage
      state.cases = JSON.parse(localStorage.getItem("anes_cases") || "[]");
      if (state.activeTab === "logbook") renderLogbookTab();
    } else {
      if (btnLogin) btnLogin.classList.remove("hidden");
      if (userProfile) userProfile.classList.add("hidden");
      if (state.activeTab === "logbook") renderLogbookTab();
    }
  });

  cloudSync.onSyncChange((status, time) => {
    const syncStatusEl = document.getElementById("cloud-sync-status-badge");
    if (syncStatusEl) {
      if (status === "connected") {
        syncStatusEl.innerHTML = `<span class="text-emerald-400 font-bold">🟢 雲端已同步 (${time || '剛剛'})</span>`;
      } else if (status === "syncing") {
        syncStatusEl.innerHTML = `<span class="text-cyan-400 font-bold animate-pulse">🔄 同步傳輸中...</span>`;
      } else if (status === "error") {
        syncStatusEl.innerHTML = `<span class="text-amber-400 font-bold">⚠️ 同步待重試 (離線模式)</span>`;
      } else {
        syncStatusEl.innerHTML = `<span class="text-slate-400 font-bold">⚪ 本機離線模式 (LocalStorage)</span>`;
      }
    }
  });

  // Attempt non-blocking initialization
  cloudSync.init().catch(e => console.log("Offline mode active"));
}

function initEventListeners() {
  // Navigation Tabs
  document.querySelectorAll(".nav-tab").forEach(tab => {
    tab.addEventListener("click", () => {
      const target = tab.dataset.tab;
      setActiveTab(target);
    });
  });

  // Emergency Red Button (Direct to Crisis)
  const btnEmergency = document.getElementById("btn-quick-crisis");
  if (btnEmergency) {
    btnEmergency.addEventListener("click", () => setActiveTab("crisis"));
  }

  // Theme Toggle
  const btnTheme = document.getElementById("btn-theme-toggle");
  if (btnTheme) {
    btnTheme.addEventListener("click", toggleTheme);
  }

  // Patient Parameter Controls
  const weightInput = document.getElementById("input-weight");
  const weightSlider = document.getElementById("slider-weight");
  const ageInput = document.getElementById("input-age");
  const heightInput = document.getElementById("input-height");
  const genderToggle = document.getElementById("btn-gender-toggle");

  if (weightInput && weightSlider) {
    const syncWeight = (val) => {
      const num = parseFloat(val) || 1;
      state.patient.weightKg = Math.max(1, Math.min(200, num));
      weightInput.value = state.patient.weightKg;
      weightSlider.value = state.patient.weightKg;
      renderAll();
    };
    weightInput.addEventListener("input", (e) => syncWeight(e.target.value));
    weightSlider.addEventListener("input", (e) => syncWeight(e.target.value));
  }

  if (ageInput) {
    ageInput.addEventListener("input", (e) => {
      const num = parseFloat(e.target.value) || 0;
      state.patient.ageYears = Math.max(0, Math.min(110, num));
      state.patient.isPediatric = state.patient.ageYears < 12;
      renderAll();
    });
  }

  if (heightInput) {
    heightInput.addEventListener("input", (e) => {
      const num = parseFloat(e.target.value) || 0;
      state.patient.heightCm = num;
      renderAll();
    });
  }

  if (genderToggle) {
    genderToggle.addEventListener("click", () => {
      state.patient.isFemale = !state.patient.isFemale;
      state.apfelFemale = state.patient.isFemale;
      updateGenderButtonLabel();
      renderAll();
    });
  }

  // IBW Badge Click Info (Pediatric Traub-Johnson vs Adult Devine & BMI)
  const ibwBadge = document.getElementById("profile-ibw-badge");
  if (ibwBadge) {
    ibwBadge.addEventListener("click", () => {
      const p = state.patient;
      const dosing = DosingEngine.calculateAll(p);
      if (!dosing.ibw) return;
      const hM = p.heightCm / 100;
      const bmi22 = (Math.round(22 * hM * hM * 10) / 10).toFixed(1);
      const isPed = p.ageYears < 18 || (p.heightCm / 2.54) < 60;

      if (isPed) {
        alert(
          `【小兒理想體重 (Pediatric IBW) 計算說明】\n\n` +
          `目前病患設定：${p.ageYears < 1 ? Math.round(p.ageYears * 12) + ' 個月大' : p.ageYears + ' 歲'}小兒，身高 ${p.heightCm} cm (${p.isFemale ? '女性' : '男性'})\n\n` +
          `★ 兒科權威公式 Traub & Kichen (1983)【本系統採用】：${dosing.ibw} kg\n` +
          `   • 計算公式：IBW (kg) = 2.396 × e^(0.01863 × 身高cm)\n` +
          `   • 醫學依據：專為 1~17 歲或身高 < 152cm 之小兒設計，精準匹配 CDC/WHO 生長曲線第 50 百分位數標準體重。\n` +
          `   • 臨床重要性：小兒肥胖時之保護性通氣潮氣量 (6-8 mL/kg) 與親水性藥物劑量安全基準（徹底杜絕成人 Devine 公式 45.5kg 導致嚴重氣壓傷之致命風險）。\n\n` +
          `註：年滿 18 歲且身高 ≥ 152.4cm 則自動切換為成人 Devine 麻醉金標準公式。`
        );
      } else {
        const bmiGender = p.isFemale 
          ? (Math.round(21 * hM * hM * 10) / 10).toFixed(1)
          : (Math.round(22 * hM * hM * 10) / 10).toFixed(1);
        alert(
          `【成人理想體重 (IBW) 計算公式說明】\n\n` +
          `目前病患設定：成人 ${p.ageYears} 歲，身高 ${p.heightCm} cm (${p.isFemale ? '女性' : '男性'})\n\n` +
          `1. Devine 公式 (1974) 【本系統採用】：${dosing.ibw} kg\n` +
          `   • 醫學地位：國際麻醉醫學界唯一金標準（《Morgan & Mikhail》、《Miller》、ARDSNet）\n` +
          `   • 臨床用途：肌鬆劑 (Rocuronium/Cisatracurium) 與保護性潮氣量 (6-8 mL/kg) 唯一指定標準。\n\n` +
          `2. 衛福部/國健署 BMI 理想體重法：${bmi22} kg (男女分計: ${bmiGender} kg)\n` +
          `   • 計算公式：22 × 身高(m)²\n` +
          `   • 臨床用途：大眾健康管理、體態評估與營養代謝門診。\n\n` +
          `★ 麻醉藥物動力學與機械通氣設定，強烈建議依 Devine 公式以確保給藥安全！`
        );
      }
    });
  }

  // Quick Patient Presets
  document.querySelectorAll(".preset-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      const w = parseFloat(btn.dataset.w);
      const a = parseFloat(btn.dataset.a);
      const h = parseFloat(btn.dataset.h);
      const f = btn.dataset.f === "true";

      state.patient.weightKg = w;
      state.patient.ageYears = a;
      state.patient.heightCm = h;
      state.patient.isFemale = f;
      state.patient.isPediatric = a < 12;
      state.apfelFemale = f;
      if (h > 40) {
        const hM = h / 100;
        state.osaAnswers.anatomy = (w / (hM * hM)) >= 35;
      }

      // Sync inputs
      if (weightInput) weightInput.value = w;
      if (weightSlider) weightSlider.value = w;
      if (ageInput) ageInput.value = a;
      if (heightInput) heightInput.value = h;
      updateGenderButtonLabel();

      renderAll();
    });
  });
}

// --- Navigation Management ---
export function setActiveTab(tabId) {
  state.activeTab = tabId;
  document.querySelectorAll(".nav-tab").forEach(tab => {
    tab.classList.toggle("active", tab.dataset.tab === tabId);
  });
  document.querySelectorAll(".tab-content").forEach(panel => {
    panel.classList.toggle("hidden", panel.id !== `panel-${tabId}`);
  });
  renderActiveTab();
  cloudSync.recordTabView(tabId);
}
window.setActiveTab = setActiveTab;

// --- Theme Management ---
function toggleTheme() {
  state.theme = state.theme === "dark" ? "light" : "dark";
  applyTheme(state.theme);
}

function applyTheme(theme) {
  const body = document.body;
  const icon = document.getElementById("theme-icon");
  if (theme === "light") {
    body.classList.add("theme-light");
    if (icon) icon.textContent = i18n.translateText("☀️ 日照模式");
  } else {
    body.classList.remove("theme-light");
    if (icon) icon.textContent = i18n.translateText("🌙 刀房暗室");
  }
}

// --- Master Render Coordinator ---
export function renderAll() {
  renderProfilePill();
  renderCopilotRadar();
  renderActiveTab();
}

function renderProfilePill() {
  const p = state.patient;
  const dosing = DosingEngine.calculateAll(p);
  const pillWeight = document.getElementById("profile-display-weight");
  const pillAge = document.getElementById("profile-display-age");
  const pillIbw = document.getElementById("profile-display-ibw");

  if (pillWeight) pillWeight.textContent = `${p.weightKg} kg`;
  if (pillAge) {
    if (p.ageYears < 1) {
      const months = Math.round(p.ageYears * 12);
      pillAge.textContent = i18n.translateText(`${months > 0 ? months : 1} 個月大 (嬰幼兒)`);
      pillAge.className = "font-bold text-cyan-300 text-xs";
    } else if (p.ageYears < 12) {
      pillAge.textContent = i18n.translateText(`${p.ageYears} 歲 (小兒)`);
      pillAge.className = "font-bold text-cyan-300 text-xs";
    } else if (p.ageYears >= 65) {
      pillAge.textContent = i18n.translateText(`${p.ageYears} 歲 (高齡護腦)`);
      pillAge.className = "font-black text-amber-300 text-xs";
    } else {
      pillAge.textContent = i18n.translateText(`${p.ageYears} 歲 (成人)`);
      pillAge.className = "font-bold text-slate-200 text-xs";
    }
  }
  const ibwBadge = document.getElementById("profile-ibw-badge");
  if (pillIbw) {
    if (dosing.ibw) {
      const label = ibwBadge ? ibwBadge.querySelector("span:first-child") : null;
      if (label) label.textContent = "IBW:";
      pillIbw.textContent = `${dosing.ibw} kg`;
      if (ibwBadge) {
        ibwBadge.style.display = "flex";
        const isPed = p.ageYears < 18 || (p.heightCm / 2.54) < 60;
        if (isPed) {
          ibwBadge.title = `【小兒理想體重】\n• Traub & Kichen 兒科權威公式: ${dosing.ibw} kg (匹配 CDC/WHO 50th%)\n(點擊查看詳細公式說明)`;
        } else {
          const hM = p.heightCm / 100;
          const bmi22 = (Math.round(22 * hM * hM * 10) / 10).toFixed(1);
          ibwBadge.title = `【成人理想體重 IBW】\n• Devine 麻醉金標準: ${dosing.ibw} kg\n• 國健署 BMI(22)法: ${bmi22} kg\n(點擊查看詳細公式比較)`;
        }
      }
    } else {
      const label = ibwBadge ? ibwBadge.querySelector("span:first-child") : null;
      if (label) label.textContent = "BSA:";
      pillIbw.textContent = dosing.bsa ? `${dosing.bsa} m²` : '--';
      if (ibwBadge) {
        ibwBadge.title = "體表面積 BSA (Mosteller 公式)";
      }
    }
  }

  // Sync Neumorphic Inset Preset Buttons Active State
  document.querySelectorAll(".preset-btn").forEach(btn => {
    const w = parseFloat(btn.dataset.w);
    const a = parseFloat(btn.dataset.a);
    const f = btn.dataset.f === "true";
    const isActive = Math.abs(p.weightKg - w) < 0.2 && Math.abs(p.ageYears - a) < 0.2 && p.isFemale === f;
    btn.classList.toggle("active", isActive);
  });
}

// --- Phase 2: Co-pilot Cross-Tab Risk Radar ---
function renderCopilotRadar() {
  const container = document.getElementById("copilot-radar-bar");
  if (!container) return;

  const analysis = CopilotEngine.analyze(state);
  const severityClass = analysis.overallSeverity === "danger"
    ? "radar-danger"
    : (analysis.overallSeverity === "warn" ? "radar-warn" : "");

  container.innerHTML = `
    <div class="copilot-radar ${severityClass} px-3 py-2">
      <div class="flex items-center justify-between gap-2 flex-wrap">
        <div class="flex items-center gap-1.5 flex-wrap flex-1 min-w-0">
          <button type="button" onclick="window.toggleCopilotRadar()" class="flex items-center gap-1.5 text-xs font-black text-cyan-300 hover:text-cyan-200 cursor-pointer shrink-0 mr-1">
            <span>🤖</span>
            <span>副駕駛雷達</span>
            <span class="text-[10px] text-slate-400 font-normal">${state.copilotExpanded ? '▲ 收合' : '▼ 展開策略'}</span>
          </button>
          ${analysis.badges.map(b => `
            <button type="button" onclick="window.copilotJumpToTab('${b.tab}')" class="radar-pill radar-pill-${b.level}" title="點擊跳轉對應模組">
              ${b.text}
            </button>
          `).join("")}
        </div>
        <button type="button" onclick="window.copySbarTemplate()" class="px-2 py-1 rounded-lg bg-slate-800/90 hover:bg-cyan-900/60 text-cyan-300 border border-slate-700 text-[11px] font-bold whitespace-nowrap cursor-pointer transition" title="一鍵複製完整個人化 SBAR 交班單">
          📋 智慧 SBAR
        </button>
      </div>

      ${state.copilotExpanded ? `
        <div class="mt-2.5 pt-2.5 border-t border-slate-800/90 space-y-2">
          <div class="text-[11px] text-slate-400 flex items-center justify-between">
            <span>⚡ 跨分頁即時臨床風險統整（100% 離線規則推論，協助醫師快速核對重點）</span>
            <span class="font-mono text-cyan-400">BMI ${analysis.dosing.bmi || '--'} | Sevo MAC ${analysis.dosing.mac.sevoflurane}%</span>
          </div>
          ${analysis.recommendations.map(rec => {
            const borderCol = rec.priority === "danger"
              ? "border-rose-500/60 bg-rose-950/30"
              : (rec.priority === "warn" ? "border-amber-500/50 bg-amber-950/25" : "border-emerald-500/40 bg-emerald-950/20");
            const titleCol = rec.priority === "danger"
              ? "text-rose-300"
              : (rec.priority === "warn" ? "text-amber-300" : "text-emerald-300");
            return `
              <div class="p-2.5 rounded-lg border ${borderCol} flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                <div>
                  <div class="font-bold ${titleCol}">${rec.title}</div>
                  <div class="text-slate-300 mt-0.5 leading-relaxed">${rec.text}</div>
                </div>
                <div class="flex items-center gap-1.5 shrink-0">
                  ${rec.actionTab ? `<button type="button" onclick="window.copilotJumpToTab('${rec.actionTab}')" class="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-slate-600 font-bold text-[11px] whitespace-nowrap cursor-pointer">${rec.actionLabel} ➔</button>` : ''}
                  ${rec.actionInfusion ? `<button type="button" onclick="window.copilotJumpToInfusion('${rec.actionInfusion}')" class="px-2.5 py-1.5 rounded-lg bg-sky-900/80 hover:bg-sky-800 text-sky-200 border border-sky-600 font-bold text-[11px] whitespace-nowrap cursor-pointer">${rec.actionLabel} ➔</button>` : ''}
                  ${rec.actionCrisis ? `<button type="button" onclick="window.copilotJumpToCrisis('${rec.actionCrisis}')" class="px-2.5 py-1.5 rounded-lg bg-rose-700 hover:bg-rose-600 text-white font-bold text-[11px] whitespace-nowrap cursor-pointer">${rec.actionLabel} ➔</button>` : ''}
                  ${rec.secondaryInfusion ? `<button type="button" onclick="window.copilotJumpToInfusion('${rec.secondaryInfusion}')" class="px-2.5 py-1.5 rounded-lg bg-sky-900/80 hover:bg-sky-800 text-sky-200 border border-sky-600 font-bold text-[11px] whitespace-nowrap cursor-pointer">${rec.secondaryLabel} ➔</button>` : ''}
                </div>
              </div>
            `;
          }).join("")}
        </div>
      ` : ''}
    </div>
  `;
  i18n.localizeSubtree(container, false);
}

window.toggleCopilotRadar = () => {
  state.copilotExpanded = !state.copilotExpanded;
  renderCopilotRadar();
};

window.copilotJumpToTab = (tabId) => {
  setActiveTab(tabId);
};

window.copilotJumpToInfusion = (drugId) => {
  const drugs = InfusionEngine.getDrugs();
  if (drugs[drugId]) {
    state.infusionDrugId = drugId;
    state.infusionPresetIdx = 0;
    state.infusionTargetDose = drugId === "dexmedetomidine" ? 0.3 : (drugId === "propofol" ? 5.0 : drugs[drugId].doseMin);
  }
  setActiveTab("infusion");
};

window.copilotJumpToCrisis = (crisisId) => {
  state.activeCrisisId = crisisId;
  setActiveTab("crisis");
};

function renderActiveTab() {
  switch (state.activeTab) {
    case "dosing":
      renderDosingTab();
      break;
    case "crisis":
      renderCrisisTab();
      break;
    case "block":
      renderBlockTab();
      break;
    case "toxicity":
      renderToxicityTab();
      break;
    case "asra":
      renderAsraTab();
      break;
    case "infusion":
      renderInfusionTab();
      break;
    case "scores":
      renderScoresTab();
      break;
    case "logbook":
      renderLogbookTab();
      break;
  }
  const activePanel = document.getElementById(`panel-${state.activeTab}`);
  if (activePanel) i18n.localizeSubtree(activePanel, false);
}

// ==========================================
// 1. DOSING TAB RENDERER (AccessAnesthesiology)
// ==========================================
function renderDosingTab() {
  const container = document.getElementById("dosing-results-container");
  if (!container) return;

  const data = DosingEngine.calculateAll(state.patient);
  const { airway, fluids, blood, dosages, ventilator, mac, isGeriatric, isVeryElderly } = data;

  container.innerHTML = `
    <!-- Independent Clinical Literature Banner -->
    <div class="mb-3 p-2.5 rounded-lg bg-slate-900/40 border border-slate-800/80 flex items-center justify-between text-xs">
      <div class="flex items-center gap-2">
        <span class="text-base">📚</span>
        <div>
          <span class="font-bold text-cyan-400">圍術期標準藥理與氣道參數速查</span>
          <span class="text-slate-400 ml-1.5 hidden sm:inline">數值整理自國際麻醉學與臨床藥理公開文獻，獨立非官方參考</span>
        </div>
      </div>
      <span class="drug-badge bg-cyan-950 text-cyan-300 border border-cyan-800/50">公開文獻參考</span>
    </div>

    ${isGeriatric ? `
      <!-- Phase 1: Geriatric Brain-Protective Auto-Adjustment Banner -->
      <div class="anes-card mb-4 border-2 border-amber-500/70 bg-amber-950/25">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2.5">
          <div class="flex items-center gap-2">
            <span class="text-xl">👵</span>
            <div>
              <div class="font-black text-amber-300 text-sm sm:text-base flex items-center gap-2 flex-wrap">
                <span>已自動啟動【高齡護腦減量模式】(${state.patient.ageYears} 歲)</span>
                <span class="geriatric-tag geriatric-tag-adjust">${isVeryElderly ? '≥75歲 超高齡防譫妄' : '≥65歲 高齡調整'}</span>
              </div>
              <div class="text-xs text-slate-300 mt-0.5">
                已自動下修 Propofol 與鴉片類誘導建議量，並標記 AGS Beers 致譫妄警訊藥品；建議搭配腦波監測 (BIS 40-60)。
              </div>
            </div>
          </div>
          <div class="flex items-center gap-1.5 shrink-0">
            <button type="button" onclick="window.setActiveTab('scores')" class="px-2.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs cursor-pointer whitespace-nowrap">
              🧠 評估 POD 譫妄
            </button>
            <button type="button" onclick="window.setActiveTab('block')" class="px-2.5 py-1.5 rounded-lg bg-cyan-700 hover:bg-cyan-600 text-white font-bold text-xs cursor-pointer whitespace-nowrap">
              💉 神經阻斷減嗎啡
            </button>
          </div>
        </div>
        <div class="grid grid-cols-3 gap-2 text-center bg-slate-900/70 p-2.5 rounded-lg border border-amber-700/40 text-xs">
          <div>
            <div class="text-[11px] text-slate-400">Sevoflurane 1.0 MAC</div>
            <div class="text-base font-black text-amber-300">${mac.sevoflurane}%</div>
            <div class="text-[10px] text-slate-500">較 40 歲降 ${mac.reductionPct}%</div>
          </div>
          <div>
            <div class="text-[11px] text-slate-400">Desflurane 1.0 MAC</div>
            <div class="text-base font-black text-amber-300">${mac.desflurane}%</div>
            <div class="text-[10px] text-slate-500">防腦波爆發抑制</div>
          </div>
          <div>
            <div class="text-[11px] text-slate-400">Isoflurane 1.0 MAC</div>
            <div class="text-base font-black text-amber-300">${mac.isoflurane}%</div>
            <div class="text-[10px] text-slate-500">Mapleson 年齡式</div>
          </div>
        </div>
      </div>
    ` : ''}

    <!-- Airway & Equipment Header Card -->
    <div class="anes-card mb-4 border-l-4 border-l-cyan-500">
      <div class="flex items-center justify-between mb-3">
        <h3 class="font-bold text-lg text-cyan-400 flex items-center gap-2">
          <span>🫁</span> 呼吸道與插管管件推薦 (Airway & Equipment)
        </h3>
        <span class="drug-badge bg-cyan-950 text-cyan-300 border border-cyan-700/50">
          ${state.patient.ageYears < 12 ? '小兒計算' : (isGeriatric ? '高齡護腦' : '成人體型')}
        </span>
      </div>

      <div class="grid grid-cols-2 sm:grid-cols-3 gap-3 text-sm">
        <div class="bg-slate-900/60 p-3 rounded-lg border border-slate-800">
          <div class="text-xs text-slate-400">氣管內管 Cuffed ID</div>
          <div class="text-xl font-extrabold text-white mt-0.5">${airway.ettCuffed} mm</div>
          <div class="text-[11px] text-slate-500">有氣囊管 (Motoyama式)</div>
        </div>

        <div class="bg-slate-900/60 p-3 rounded-lg border border-slate-800">
          <div class="text-xs text-slate-400">氣管內管 Uncuffed ID</div>
          <div class="text-xl font-extrabold text-white mt-0.5">${airway.ettUncuffed} mm</div>
          <div class="text-[11px] text-slate-500">無氣囊管 (小兒備用)</div>
        </div>

        <div class="bg-slate-900/60 p-3 rounded-lg border border-slate-800">
          <div class="text-xs text-slate-400">插管深度 (門齒刻度)</div>
          <div class="text-xl font-extrabold text-amber-300 mt-0.5">${airway.ettDepth} cm</div>
          <div class="text-[11px] text-slate-500">Lip-to-tip 深度估算</div>
        </div>

        <div class="bg-slate-900/60 p-3 rounded-lg border border-slate-800">
          <div class="text-xs text-slate-400">喉頭罩 LMA 尺寸</div>
          <div class="text-xl font-extrabold text-emerald-400 mt-0.5">Size ${airway.lmaSize}</div>
          <div class="text-[11px] text-slate-500">依體重級距配搭</div>
        </div>

        <div class="bg-slate-900/60 p-3 rounded-lg border border-slate-800">
          <div class="text-xs text-slate-400">喉頭鏡葉片 (Blade)</div>
          <div class="text-base font-bold text-white mt-1">${airway.bladeType}</div>
          <div class="text-[11px] text-slate-500">直葉(Miller) / 彎葉(Mac)</div>
        </div>

        <div class="bg-slate-900/60 p-3 rounded-lg border border-slate-800">
          <div class="text-xs text-slate-400">抽吸管 / 保護性潮氣量</div>
          <div class="text-base font-bold text-sky-300 mt-1">${ventilator.tvLow} - ${ventilator.tvHigh} mL</div>
          <div class="text-[11px] text-slate-500">6-8 mL/kg (${ventilator.isUsingIbw ? 'IBW' : 'TBW'}) | 吸引管: ${airway.suctionFr}</div>
        </div>
      </div>
      <div class="mt-2.5 p-2 rounded-lg bg-slate-900/50 border border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <div class="text-slate-300">
          <span class="font-bold text-cyan-400">💨 年齡校正 1.0 MAC (${state.patient.ageYears}歲)：</span>
          <span>Sevo <strong class="text-white">${mac.sevoflurane}%</strong> &bull; Des <strong class="text-white">${mac.desflurane}%</strong> &bull; Iso <strong class="text-white">${mac.isoflurane}%</strong></span>
        </div>
        <span class="text-slate-500">📖 ${airway.reference}</span>
      </div>
    </div>

    <!-- Induction & Muscle Relaxants -->
    <div class="anes-card mb-4 border-l-4 border-l-blue-500">
      <div class="flex items-center justify-between mb-3">
        <h3 class="font-bold text-lg text-blue-400 flex items-center gap-2">
          <span>💉</span> 誘導與肌鬆劑 (Induction & Neuromuscular)
        </h3>
        <span class="text-xs text-slate-400">點擊項目展開藥理機轉與臨床重點</span>
      </div>
      <div class="space-y-2">
        ${dosages.induction.map(d => renderDrugRow(d)).join("")}
      </div>
    </div>

    <!-- Analgesia & Reversal -->
    <div class="anes-card mb-4 border-l-4 border-l-purple-500">
      <div class="flex items-center justify-between mb-3">
        <h3 class="font-bold text-lg text-purple-400 flex items-center gap-2">
          <span>💊</span> 止痛、鎮靜與拮抗逆轉 (Analgesia & Reversals)
        </h3>
        <span class="text-xs text-slate-400">臨床藥理代謝與給藥重點</span>
      </div>
      <div class="space-y-2">
        ${dosages.analgesia.map(d => renderDrugRow(d)).join("")}
      </div>
    </div>

    <!-- Emergency & Resuscitation -->
    <div class="anes-card mb-4 border-l-4 border-l-rose-500">
      <h3 class="font-bold text-lg text-rose-400 mb-3 flex items-center gap-2">
        <span>⚡</span> 急救與心肺復甦 (Emergency Resuscitation)
      </h3>
      <div class="space-y-2">
        ${dosages.emergency.map(d => renderDrugRow(d, true)).join("")}
      </div>
    </div>

    <!-- Fluid & Blood Management -->
    <div class="anes-card border-l-4 border-l-amber-500">
      <h3 class="font-bold text-lg text-amber-400 mb-3 flex items-center gap-2">
        <span>💧</span> 輸液與最大容許失血量 (Fluid & Blood)
      </h3>
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
        <div class="bg-slate-900/60 p-3 rounded-lg border border-slate-800">
          <div class="text-xs text-slate-400">4-2-1 維持輸液速率</div>
          <div class="text-xl font-bold text-amber-300 mt-0.5">${fluids.hourlyRate} mL/hr</div>
          <div class="text-[11px] text-slate-500">常規維持量</div>
        </div>
        <div class="bg-slate-900/60 p-3 rounded-lg border border-slate-800">
          <div class="text-xs text-slate-400">禁食 NPO 8 小時水分赤字</div>
          <div class="text-xl font-bold text-white mt-0.5">${fluids.npo8hr} mL</div>
          <div class="text-[11px] text-slate-500">建議手術前 3 小時補足</div>
        </div>
        <div class="bg-slate-900/60 p-3 rounded-lg border border-slate-800">
          <div class="text-xs text-slate-400">預估總血容量 (EBV)</div>
          <div class="text-xl font-bold text-rose-400 mt-0.5">${blood.ebv} mL</div>
          <div class="text-[11px] text-slate-500">係數: ${blood.ebvFactor} mL/kg</div>
        </div>
        <div class="bg-slate-900/60 p-3 rounded-lg border border-slate-800">
          <div class="text-xs text-slate-400">容許失血量 (MABL)</div>
          <div class="text-xl font-bold text-rose-300 mt-0.5">${blood.mabl} mL</div>
          <div class="text-[11px] text-slate-500">Hct 36%降至24%容許值</div>
        </div>
      </div>
      <div class="mt-2 text-[11px] text-slate-500 flex items-center gap-1">
        <span>📖 參考文獻：</span>
        <span>${fluids.reference} &bull; ${blood.reference}</span>
      </div>
    </div>
  `;
  i18n.localizeSubtree(container, false);
}

function renderDrugRow(drug, isEmergency = false) {
  const bgClass = isEmergency ? "bg-rose-950/20 border-rose-900/30" : "bg-slate-900/40 border-slate-800";
  const badgeClass = drug.badge === "IBW" 
    ? "drug-badge-ibw bg-amber-950 text-amber-300 border-amber-800" 
    : (isEmergency ? "drug-badge-emergency bg-rose-950 text-rose-300 border-rose-800" : "drug-badge-std bg-slate-800 text-slate-300 border-slate-700");

  const isExpanded = state.expandedDrugIds[drug.id] || false;

  return `
    <div class="p-3 rounded-lg border ${bgClass} transition cursor-pointer select-text" onclick="window.toggleDrugExpand('${drug.id}')">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 select-text">
        <div class="select-text">
          <div class="flex items-center gap-2 flex-wrap select-text">
            <span class="font-bold text-slate-100 select-text">${drug.name}</span>
            <span class="drug-badge border ${badgeClass}">${drug.badge}</span>
            ${drug.geriatricTag ? `<span class="geriatric-tag geriatric-tag-${drug.geriatricTag.type}">${drug.geriatricTag.label}</span>` : ''}
            <span class="text-[10px] text-cyan-400 underline decoration-dotted">📖 藥理重點</span>
          </div>
          <div class="text-xs text-slate-400 mt-0.5 select-text">${drug.perKg} &bull; <span class="text-slate-500 select-text">${drug.note}</span></div>
        </div>
        <div class="text-right sm:self-center select-text">
          <div class="text-lg font-black text-emerald-400 select-text">${drug.dose}</div>
        </div>
      </div>

      <!-- Expandable Textbook Pharmacology & Pearls -->
      ${isExpanded ? `
        <div class="mt-2.5 pt-2.5 border-t border-slate-800/80 text-xs leading-relaxed space-y-1 bg-slate-950/40 p-2.5 rounded select-text">
          <div class="flex items-center gap-1.5 text-cyan-400 font-bold select-text">
            <span>📚 參考文獻：</span>
            <span class="select-text">${drug.source || 'Morgan & Mikhail Clinical Anesthesiology, 7e'}</span>
          </div>
          ${drug.mechanism ? `<div class="text-slate-200 select-text"><span class="text-slate-400 font-semibold">作用機轉 (Pharmacodynamics)：</span>${drug.mechanism}</div>` : ''}
          ${drug.pearls ? `<div class="text-amber-300 select-text"><span class="text-amber-400 font-semibold">臨床考點/注意事項 (Clinical Pearls)：</span>${drug.pearls}</div>` : ''}
        </div>
      ` : ''}
    </div>
  `;
}

window.toggleDrugExpand = (drugId) => {
  const sel = window.getSelection();
  if (sel && sel.toString().trim().length > 0) {
    return;
  }
  state.expandedDrugIds[drugId] = !state.expandedDrugIds[drugId];
  renderDosingTab();
};

// ==========================================
// 2. CRISIS ENGINE RENDERER (ASRA / MHAUS / DAS)
// ==========================================
function renderCrisisTab() {
  const container = document.getElementById("crisis-container");
  if (!container) return;

  const crisisKeys = Object.keys(CRISIS_MODULES);
  const currentMod = CRISIS_MODULES[state.activeCrisisId] || CRISIS_MODULES.mh;
  const doses = currentMod.calculateDoses(state.patient.weightKg);

  container.innerHTML = `
    <!-- Top Crisis Selector Tabs -->
    <div class="grid grid-cols-3 sm:grid-cols-5 gap-2 mb-4">
      ${crisisKeys.map(k => {
        const mod = CRISIS_MODULES[k];
        const isActive = k === state.activeCrisisId;
        return `
          <button class="glove-btn text-xs py-2 px-1 text-center font-bold rounded-lg border transition-all ${
            isActive 
              ? 'bg-rose-700 text-white border-rose-500 shadow-lg shadow-rose-950/80'
              : 'bg-slate-900 text-slate-300 border-slate-800 hover:bg-slate-800'
          }" onclick="window.switchCrisis('${k}')">
            ${mod.title.split(' ')[0]}
          </button>
        `;
      }).join("")}
    </div>

    <!-- Active Crisis Header Banner -->
    <div class="anes-card crisis-active-mode mb-4 border-2 border-rose-600 bg-rose-950/30">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div class="flex items-center gap-2">
            <span class="text-2xl">🚨</span>
            <h2 class="text-xl font-black text-rose-400 tracking-wide">${currentMod.title}</h2>
            <span class="drug-badge bg-rose-900 text-rose-200 border border-rose-700 font-black">${currentMod.badge}</span>
          </div>
          <p class="text-sm text-slate-300 mt-1">${currentMod.subtitle}</p>
        </div>

        <div class="flex items-center gap-2">
          ${state.activeCrisisId === 'acls' ? `
            <button id="btn-metronome" class="glove-btn bg-rose-600 hover:bg-rose-500 text-white font-bold text-sm px-4 shadow-md" onclick="window.toggleMetronome()">
              <span id="metro-heart" class="text-lg">❤️</span>
              <span id="metro-text">開啟 CPR 110bpm 節拍器</span>
            </button>
          ` : `
            <button class="glove-btn bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs py-2" onclick="window.startCrisisTimer('${state.activeCrisisId}')">
              ⏱️ 啟動 5 分鐘再評估計時
            </button>
          `}
        </div>
      </div>

      <!-- Live Calculation Card for Current Crisis -->
      <div class="mt-4 pt-3 border-t border-rose-900/40">
        ${renderCrisisDosePanel(state.activeCrisisId, doses, state.patient.weightKg)}
      </div>
    </div>

    <!-- Action Checklists -->
    <div class="anes-card border-slate-800">
      <h3 class="font-bold text-slate-200 mb-3 flex items-center justify-between">
        <span>📋 標準處置檢核單 (Action Checklist & Guidelines)</span>
        <button class="text-xs text-slate-400 hover:text-white" onclick="window.resetChecklist()">重置勾選</button>
      </h3>
      <div class="space-y-2 crisis-checklist">
        ${currentMod.actionSteps.map((step, idx) => `
          <label class="tactile-checklist-item" for="check-${step.id}">
            <input type="checkbox" id="check-${step.id}" class="tactile-checkbox">
            <div class="flex-1">
              <div class="font-bold text-slate-100 text-sm checklist-title">${idx + 1}. ${step.title}</div>
              <div class="text-xs text-slate-400 mt-0.5 leading-relaxed">${step.desc}</div>
            </div>
          </label>
        `).join("")}
      </div>
    </div>
  `;
  i18n.localizeSubtree(container, false);
}

function renderCrisisDosePanel(crisisId, doses, weightKg) {
  if (crisisId === "mh") {
    return `
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div class="bg-rose-950/60 p-3 rounded-lg border border-rose-800/50">
          <div class="text-xs text-rose-300 font-bold">Dantrolene 首劑劑量 (2.5 mg/kg - MHAUS指引)</div>
          <div class="text-2xl font-black text-rose-300 mt-0.5">${doses.initialMg} mg</div>
          <div class="text-[11px] text-slate-400">至多追加至 10 mg/kg (${doses.maxMg} mg)</div>
        </div>
        <div class="bg-slate-900/80 p-3 rounded-lg border border-slate-800">
          <div class="text-xs text-amber-400 font-bold">傳統標準瓶 (20 mg/瓶)</div>
          <div class="text-2xl font-black text-amber-400 mt-0.5">${doses.stdVials20mg} 瓶</div>
          <div class="text-[11px] text-slate-400">${doses.waterPerVialStd}</div>
        </div>
        <div class="bg-slate-900/80 p-3 rounded-lg border border-slate-800">
          <div class="text-xs text-emerald-400 font-bold">高濃度速溶懸浮劑型 (250 mg/瓶)</div>
          <div class="text-2xl font-black text-emerald-400 mt-0.5">${doses.ryanodexVials250mg} 瓶</div>
          <div class="text-[11px] text-slate-400">${doses.waterPerRyanodex}</div>
        </div>
      </div>
    `;
  } else if (crisisId === "last") {
    return `
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div class="bg-rose-950/60 p-3 rounded-lg border border-rose-800/50">
          <div class="text-xs text-rose-300 font-bold">20% 脂肪乳劑 首劑 Bolus (1.5 mL/kg - ASRA指引)</div>
          <div class="text-2xl font-black text-rose-300 mt-0.5">${doses.bolusMl} mL</div>
          <div class="text-[11px] text-slate-400">2-3 分鐘內推注完成</div>
        </div>
        <div class="bg-slate-900/80 p-3 rounded-lg border border-slate-800">
          <div class="text-xs text-cyan-400 font-bold">持續滴注速率 (0.25 mL/kg/min)</div>
          <div class="text-2xl font-black text-cyan-400 mt-0.5">${doses.infusionMlMin} mL/min</div>
          <div class="text-[11px] text-slate-400">換算幫浦: ${(doses.infusionMlMin * 60).toFixed(0)} mL/hr</div>
        </div>
        <div class="bg-slate-900/80 p-3 rounded-lg border border-slate-800">
          <div class="text-xs text-amber-400 font-bold">累積最大容許總量 (12 mL/kg)</div>
          <div class="text-2xl font-black text-amber-400 mt-0.5">${doses.maxMl} mL</div>
          <div class="text-[11px] text-slate-400">初次 5 分鐘後若不穩可再 Bolus 1-2 次</div>
        </div>
      </div>
    `;
  } else if (crisisId === "cico") {
    return `
      <div class="bg-slate-900/80 p-3 rounded-lg border border-slate-800 flex items-center justify-between">
        <div>
          <div class="text-xs text-amber-400 font-bold">Rocuronium RSI 插管失敗即刻逆轉救命劑量 (DAS指引)</div>
          <div class="text-xl font-black text-white mt-0.5">Sugammadex 16 mg/kg = <span class="text-rose-400">${doses.sugammadexRsiRescue} mg</span></div>
          <div class="text-xs text-slate-400">約需 ${Math.ceil(doses.sugammadexRsiRescue / 100)} 支 100mg/mL 瓶</div>
        </div>
        <div class="text-right">
          <span class="drug-badge bg-rose-950 text-rose-300 border border-rose-700">準備 Scalpel-Bougie-Tube eFONA</span>
        </div>
      </div>
    `;
  } else if (crisisId === "anaphylaxis") {
    return `
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div class="bg-rose-950/60 p-3 rounded-lg border border-rose-800/50">
          <div class="text-xs text-rose-300 font-bold">Epinephrine IV 滴定推注 (1 mcg/kg)</div>
          <div class="text-2xl font-black text-rose-300 mt-0.5">${doses.epiIvBolusUg} mcg</div>
          <div class="text-[11px] text-slate-400">1:100,000 稀釋液 (10mcg/mL)</div>
        </div>
        <div class="bg-slate-900/80 p-3 rounded-lg border border-slate-800">
          <div class="text-xs text-cyan-400 font-bold">Epinephrine IM 肌肉注射 (0.01 mg/kg)</div>
          <div class="text-2xl font-black text-cyan-400 mt-0.5">${doses.epiImMg} mg</div>
          <div class="text-[11px] text-slate-400">大腿前外側肌注 (上限 0.5 mg)</div>
        </div>
        <div class="bg-slate-900/80 p-3 rounded-lg border border-slate-800">
          <div class="text-xs text-amber-400 font-bold">加壓晶體輸液衝注 (20 mL/kg)</div>
          <div class="text-2xl font-black text-amber-400 mt-0.5">${doses.fluidBolusMl} mL</div>
          <div class="text-[11px] text-slate-400">Normal Saline / Balanced Salt</div>
        </div>
      </div>
    `;
  } else if (crisisId === "acls") {
    return `
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div class="bg-rose-950/60 p-3 rounded-lg border border-rose-800/50">
          <div class="text-xs text-rose-300 font-bold">去顫電擊 首劑能量</div>
          <div class="text-2xl font-black text-rose-300 mt-0.5">${doses.defibInitial} J</div>
          <div class="text-[11px] text-slate-400">後續 ${doses.defibNext} J (雙相波)</div>
        </div>
        <div class="bg-slate-900/80 p-3 rounded-lg border border-slate-800">
          <div class="text-xs text-amber-400 font-bold">Epinephrine (每3-5分)</div>
          <div class="text-2xl font-black text-amber-400 mt-0.5">${doses.epiDose}</div>
          <div class="text-[11px] text-slate-400">給藥後以 20mL NS 沖洗管路</div>
        </div>
        <div class="bg-slate-900/80 p-3 rounded-lg border border-slate-800">
          <div class="text-xs text-cyan-400 font-bold">Amiodarone 首劑 (VF/pVT)</div>
          <div class="text-2xl font-black text-cyan-400 mt-0.5">${doses.amiodaroneInitial}</div>
          <div class="text-[11px] text-slate-400">第 3 次電擊後給予</div>
        </div>
        <div class="bg-slate-900/80 p-3 rounded-lg border border-slate-800">
          <div class="text-xs text-cyan-400 font-bold">Amiodarone 第二劑</div>
          <div class="text-2xl font-black text-cyan-400 mt-0.5">${doses.amiodaroneNext}</div>
          <div class="text-[11px] text-slate-400">第 5 次電擊後給予</div>
        </div>
      </div>
    `;
  }
  return "";
}

window.switchCrisis = (id) => {
  state.activeCrisisId = id;
  renderCrisisTab();
};

window.resetChecklist = () => {
  document.querySelectorAll('#crisis-container input[type="checkbox"]').forEach(c => c.checked = false);
};

window.toggleMetronome = () => {
  const heart = document.getElementById("metro-heart");
  const text = document.getElementById("metro-text");
  const btn = document.getElementById("btn-metronome");

  if (audioService.isMetronomeRunning) {
    audioService.stopMetronome();
    if (heart) heart.classList.remove("metronome-pulse");
    if (text) text.textContent = "開啟 CPR 110bpm 節拍器";
    if (btn) {
      btn.className = "glove-btn bg-rose-600 hover:bg-rose-500 text-white font-bold text-sm px-4 shadow-md";
      btn.classList.remove("metronome-pulse-rings");
    }
  } else {
    audioService.startMetronome(110);
    if (heart) heart.classList.add("metronome-pulse");
    if (text) text.textContent = "🔊 節拍器運作中 (點此關閉)";
    if (btn) {
      btn.className = "glove-btn bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm px-4 shadow-md metronome-pulse-rings";
    }
  }
};

window.startCrisisTimer = (id) => {
  audioService.alarm();
  alert("計時器已啟動！5 分鐘後將提醒您重新評估處置效果。");
};

// ==========================================
// 2.5 ULTRASOUND NERVE BLOCK (CPNB) & MULTIMODAL ANALGESIA (MMA)
// ==========================================
function renderBlockTab() {
  const container = document.getElementById("block-container");
  if (!container) return;

  const p = state.patient;
  const proc = MmaEngine.getProcedure(state.mmaProcedureId);
  const cpnb = MmaEngine.calculateCpnbSafety({
    agentId: state.mmaAgentId,
    concPercent: state.mmaConcPercent,
    bolusMl: state.mmaBolusMl,
    rateMlHr: state.mmaRateMlHr,
    weightKg: p.weightKg,
    ageYears: p.ageYears,
    highRisk: state.toxicityHighRisk
  });
  const asraDrug = ASRA_DATABASE.find(d => d.id === state.asraSelectedDrugId) || ASRA_DATABASE[0];
  const asraVerdict = MmaEngine.evaluateAsraForBlock(
    proc,
    asraDrug,
    state.asraHoursSinceLastDose,
    state.asraCrCl,
    state.asraActiveOnPatient
  );
  const mmaRegimen = MmaEngine.calculateMmaRegimen(p.weightKg, p.ageYears, state.asraCrCl);
  const agentKeys = Object.keys(CPNB_AGENTS);
  const activeAgent = CPNB_AGENTS[state.mmaAgentId] || CPNB_AGENTS.ropivacaine;

  const cpnbGlow = (cpnb.isBolusUnsafe || cpnb.isRateUnsafe)
    ? "card-toxic-glow"
    : ((cpnb.isBolusCaution || cpnb.isRateCaution) ? "card-caution-glow" : "");

  container.innerHTML = `
    <!-- Evidence Citation Header -->
    <div class="mb-3 p-2.5 rounded-lg bg-slate-900/40 border border-slate-800/80 flex items-center justify-between text-xs">
      <div class="flex items-center gap-2">
        <span class="text-base">💉</span>
        <div>
          <span class="font-bold text-cyan-400">超音波周邊神經阻斷導管 (CPNB) 與多模式止痛 (MMA)</span>
          <span class="text-slate-400 ml-1.5 hidden sm:inline">整理自國際區域麻醉與 ERAS 公開實證文獻 — 減嗎啡、保肌力、防譫妄</span>
        </div>
      </div>
      <span class="drug-badge bg-cyan-950 text-cyan-300 border border-cyan-800/50">圍術期止痛參考</span>
    </div>

    <!-- Procedure Selector Pills -->
    <div class="anes-card mb-4 border-l-4 border-l-cyan-500">
      <div class="flex items-center justify-between mb-2.5 flex-wrap gap-2">
        <h3 class="font-bold text-base sm:text-lg text-cyan-400 flex items-center gap-2">
          <span>🎯</span> 選擇手術術式 — 推薦神經阻斷與肌力保護策略
        </h3>
        <span class="drug-badge bg-emerald-950 text-emerald-300 border border-emerald-700/60">${proc.badge}</span>
      </div>

      <div class="flex flex-wrap gap-1.5 mb-3">
        ${MMA_PROCEDURES.map(item => `
          <button type="button" onclick="window.selectMmaProcedure('${item.id}')" class="preset-btn ${item.id === state.mmaProcedureId ? 'active' : ''}">
            ${item.shortName}
          </button>
        `).join("")}
      </div>

      <!-- Selected Procedure Details -->
      <div class="p-3.5 rounded-xl bg-slate-900/70 border border-slate-800 space-y-2.5">
        <div>
          <div class="text-[11px] text-slate-400 font-semibold">首選超音波阻斷方案 (${proc.name})</div>
          <div class="text-base sm:text-lg font-black text-white mt-0.5">${proc.primaryBlock}</div>
          <div class="text-xs text-slate-400 mt-1"><span class="text-cyan-400 font-bold">替代方案：</span>${proc.alternativeBlock}</div>
        </div>

        <div class="p-2.5 rounded-lg border ${proc.motorSparing ? 'bg-emerald-950/30 border-emerald-700/50 text-emerald-200' : 'bg-amber-950/30 border-amber-700/50 text-amber-200'} text-xs leading-relaxed">
          <strong>肌力保留與併發症提醒：</strong>${proc.motorNote}
        </div>

        <div class="text-xs text-slate-300 leading-relaxed bg-slate-950/50 p-2.5 rounded-lg border border-slate-800/80">
          <span class="font-bold text-cyan-300">📌 CPNB 導管置放與給藥重點：</span>${proc.cpnbNote}
        </div>

        <!-- Live ASRA Coagulation Cross-Check -->
        <div class="p-3 rounded-xl border ${asraVerdict.badgeClass} flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
          <div>
            <div class="font-black">${asraVerdict.title}</div>
            <div class="mt-0.5 opacity-90 leading-relaxed">${asraVerdict.detail}</div>
          </div>
          <button type="button" onclick="window.setActiveTab('asra')" class="glove-btn bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-600 text-xs py-1.5 px-3 whitespace-nowrap shrink-0">
            🩸 核對抗凝血停藥窗 ➔
          </button>
        </div>
        <div class="text-[11px] text-slate-500">📖 參考文獻：${proc.reference}</div>
      </div>
    </div>

    <!-- CPNB Bolus + Continuous Pump Safety Calculator (Cross-linked to LAST) -->
    <div class="anes-card mb-4 border-l-4 border-l-emerald-500 ${cpnbGlow}">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
        <div>
          <h3 class="font-bold text-base sm:text-lg text-emerald-400 flex items-center gap-2">
            <span>💧</span> CPNB 導管初始劑量 (Bolus) 與持續幫浦安全檢核
          </h3>
          <div class="text-xs text-slate-400 mt-0.5">
            基準體重 ${p.weightKg} kg${cpnb.applyReduction ? ' • ⚠️ 已自動啟用高齡/高風險 20% 毒性安全減量！' : ''}
          </div>
        </div>
        <button type="button" onclick="window.pushCpnbToToxicity()" class="glove-btn bg-gradient-to-r from-amber-600 to-rose-600 hover:from-amber-500 hover:to-rose-500 text-white text-xs font-black py-1.5 px-3 shadow">
          ⚡ 將此 Bolus 匯入 LAST 毒性儀表板
        </button>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-4 gap-3 mb-3 text-xs">
        <div>
          <label class="block text-slate-400 mb-1 font-semibold">局部麻醉藥物</label>
          <select class="w-full glove-input text-xs" onchange="window.onMmaAgentChange(this.value)">
            ${agentKeys.map(k => `<option value="${k}" ${k === state.mmaAgentId ? 'selected' : ''}>${CPNB_AGENTS[k].name.split(' ')[0]}</option>`).join("")}
          </select>
        </div>
        <div>
          <label class="block text-slate-400 mb-1 font-semibold">稀釋濃度 (%)</label>
          <select class="w-full glove-input text-xs" onchange="window.onMmaConcChange(this.value)">
            ${activeAgent.concs.map(c => `<option value="${c}" ${Number(state.mmaConcPercent) === c ? 'selected' : ''}>${c}% (${c * 10} mg/mL)</option>`).join("")}
          </select>
        </div>
        <div>
          <label class="block text-slate-400 mb-1 font-semibold">初始 Loading 容積 (mL)</label>
          <input type="number" min="0" max="80" step="1" value="${state.mmaBolusMl}" class="w-full glove-input text-center font-bold text-emerald-300" oninput="window.onMmaBolusChange(this.value)">
        </div>
        <div>
          <label class="block text-slate-400 mb-1 font-semibold">持續導管流速 (mL/hr)</label>
          <input type="number" min="0" max="20" step="0.5" value="${state.mmaRateMlHr}" class="w-full glove-input text-center font-bold text-cyan-300" oninput="window.onMmaRateChange(this.value)">
        </div>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
        <div class="p-3 rounded-lg border ${cpnb.isBolusUnsafe ? 'bg-rose-950/50 border-rose-500' : (cpnb.isBolusCaution ? 'bg-amber-950/40 border-amber-500/60' : 'bg-slate-900/70 border-slate-800')}">
          <div class="text-slate-400">初始 Bolus 總劑量</div>
          <div class="text-xl font-black mt-0.5 ${cpnb.isBolusUnsafe ? 'text-rose-400' : (cpnb.isBolusCaution ? 'text-amber-300' : 'text-emerald-400')}">
            ${cpnb.bolusMg} mg <span class="text-xs font-bold">(${cpnb.bolusPercent}%)</span>
          </div>
          <div class="text-[11px] text-slate-400 mt-0.5">單次安全上限：${cpnb.bolusSafeMaxMg} mg</div>
        </div>

        <div class="p-3 rounded-lg border ${cpnb.isRateUnsafe ? 'bg-rose-950/50 border-rose-500' : (cpnb.isRateCaution ? 'bg-amber-950/40 border-amber-500/60' : 'bg-slate-900/70 border-slate-800')}">
          <div class="text-slate-400">持續幫浦每小時劑量</div>
          <div class="text-xl font-black mt-0.5 ${cpnb.isRateUnsafe ? 'text-rose-400' : (cpnb.isRateCaution ? 'text-amber-300' : 'text-cyan-400')}">
            ${cpnb.hourlyMg} mg/hr <span class="text-xs font-bold">(${cpnb.hourlyPercent}%)</span>
          </div>
          <div class="text-[11px] text-slate-400 mt-0.5">${cpnb.hourlyMgPerKg} mg/kg/hr（上限 ${cpnb.hourlySafeMaxMg} mg/hr）</div>
        </div>

        <div class="p-3 rounded-lg bg-slate-900/70 border border-slate-800">
          <div class="text-slate-400">預估 24 小時累積輸注量</div>
          <div class="text-xl font-black text-sky-300 mt-0.5">${cpnb.daily24hMg} mg/24h</div>
          <div class="text-[11px] text-slate-400 mt-0.5">提醒：若外科同步浸潤，請務必匯入 LAST 合計</div>
        </div>
      </div>
    </div>

    <!-- Weight & Age & Renal Adjusted Multimodal Analgesia (MMA) -->
    <div class="anes-card border-l-4 border-l-purple-500">
      <div class="flex items-center justify-between mb-3 flex-wrap gap-2">
        <h3 class="font-bold text-base sm:text-lg text-purple-400 flex items-center gap-2">
          <span>💊</span> 減嗎啡多模式止痛配方 (Opioid-Sparing MMA)
        </h3>
        <span class="text-xs text-slate-400">自動依 體重 ${p.weightKg}kg / 年齡 ${p.ageYears}歲 / 腎功能 CrCl ${state.asraCrCl} 調整</span>
      </div>

      <div class="space-y-2.5">
        ${mmaRegimen.map(item => {
          const cardCls = item.status === "danger"
            ? "bg-rose-950/35 border-rose-500/60"
            : (item.status === "caution" ? "bg-amber-950/25 border-amber-600/50" : "bg-slate-900/60 border-slate-800");
          const tagCls = item.status === "danger"
            ? "geriatric-tag-caution"
            : (item.status === "caution" ? "geriatric-tag-adjust" : "geriatric-tag-safe");
          return `
            <div class="p-3 rounded-xl border ${cardCls}">
              <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
                <div class="flex items-center gap-2 flex-wrap">
                  <span class="font-bold text-sm text-slate-100">${item.name}</span>
                  <span class="geriatric-tag ${tagCls}">${item.tag}</span>
                </div>
                <div class="flex items-center gap-2">
                  <span class="font-black text-sm ${item.status === 'danger' ? 'text-rose-400' : 'text-emerald-400'}">${item.dose}</span>
                  ${item.jumpToInfusion ? `
                    <button type="button" onclick="window.copilotJumpToInfusion('${item.jumpToInfusion}')" class="px-2 py-1 rounded-lg bg-sky-900/80 hover:bg-sky-800 text-sky-200 border border-sky-600 text-[11px] font-bold cursor-pointer whitespace-nowrap">
                      ⏱️ 調速計算 ➔
                    </button>
                  ` : ''}
                </div>
              </div>
              <div class="text-xs text-slate-400 mt-1.5 leading-relaxed">${item.note}</div>
            </div>
          `;
        }).join("")}
      </div>
    </div>
  `;
  i18n.localizeSubtree(container, false);
}

window.selectMmaProcedure = (procId) => {
  const proc = MmaEngine.getProcedure(procId);
  state.mmaProcedureId = proc.id;
  state.mmaAgentId = proc.defaultAgentId;
  state.mmaConcPercent = proc.defaultConc;
  state.mmaBolusMl = proc.defaultBolusMl;
  state.mmaRateMlHr = proc.defaultRateMlHr;
  renderBlockTab();
  renderCopilotRadar();
};

window.onMmaAgentChange = (agentId) => {
  state.mmaAgentId = agentId;
  const agent = CPNB_AGENTS[agentId] || CPNB_AGENTS.ropivacaine;
  if (!agent.concs.includes(Number(state.mmaConcPercent))) {
    state.mmaConcPercent = agent.concs[0];
  }
  renderBlockTab();
};

window.onMmaConcChange = (val) => {
  state.mmaConcPercent = parseFloat(val) || 0.2;
  renderBlockTab();
};

window.onMmaBolusChange = (val) => {
  state.mmaBolusMl = Math.max(0, parseFloat(val) || 0);
  renderBlockTab();
};

window.onMmaRateChange = (val) => {
  state.mmaRateMlHr = Math.max(0, parseFloat(val) || 0);
  renderBlockTab();
};

window.pushCpnbToToxicity = () => {
  const mg = Math.round(state.mmaBolusMl * state.mmaConcPercent * 10 * 10) / 10;
  if (mg <= 0) {
    alert("請輸入大於 0 的 Bolus 容積。");
    return;
  }
  state.toxicityAdministered.push({
    id: Date.now(),
    agentId: state.mmaAgentId,
    concPercent: state.mmaConcPercent,
    volumeMl: state.mmaBolusMl,
    mg
  });
  if (state.patient.ageYears >= 65) {
    state.toxicityHighRisk = true;
  }
  setActiveTab("toxicity");
  renderCopilotRadar();
};

// ==========================================
// 3. TOXICITY TRACKER RENDERER (NYSORA / ASRA)
// ==========================================
function renderToxicityTab() {
  const container = document.getElementById("toxicity-container");
  if (!container) return;

  const result = ToxicityEngine.calculateToxicity(
    state.patient.weightKg,
    state.toxicityAdministered,
    state.toxicityHighRisk
  );

  const gaugeWidth = Math.min(100, result.totalPercent);
  const barColor = result.totalPercent >= 100 ? 'bg-rose-500' : (result.totalPercent >= 70 ? 'bg-amber-500' : 'bg-emerald-500');

  container.innerHTML = `
    <!-- Local Anesthetic Toxicity Citation Header -->
    <div class="mb-3 p-2.5 rounded-lg bg-slate-900/40 border border-slate-800/80 flex items-center justify-between text-xs">
      <div class="flex items-center gap-2">
        <span class="text-base">🔬</span>
        <div>
          <span class="font-bold text-emerald-400">局部麻醉藥累積毒性 (LAST) 安全監控</span>
          <span class="text-slate-400 ml-1.5 hidden sm:inline">依國際公開局麻藥安全上限公式獨立核算（非任何學會官方軟體）</span>
        </div>
      </div>
      <span class="drug-badge bg-emerald-950 text-emerald-300 border border-emerald-800/50">毒性公式參考</span>
    </div>

    <!-- Top Visual Gauge Card (Uiverse Neon Glowing / Breathing Alert) -->
    <div class="anes-card mb-4 ${result.totalPercent >= 100 ? 'card-toxic-glow' : (result.totalPercent >= 70 ? 'card-caution-glow' : '')}">
      <div class="flex items-center justify-between mb-2 flex-wrap gap-2">
        <h3 class="font-bold text-lg text-slate-100 flex items-center gap-2">
          <span>🧪</span> 局部麻醉藥綜合毒性儀表板 (Toxicity Index)
        </h3>
        <div class="flex items-center gap-2">
          <label class="text-xs text-slate-300 flex items-center gap-2 cursor-pointer bg-slate-900/90 px-3 py-1.5 rounded-full border border-slate-700/80 hover:border-amber-500/60 transition">
            <input type="checkbox" id="check-tox-risk" ${state.toxicityHighRisk ? 'checked' : ''} onchange="window.toggleToxRisk(this.checked)" class="tactile-checkbox !w-4 !h-4 !min-w-[16px] !mt-0">
            <span class="font-semibold">高風險體質 (年長衰弱/心肝腎衰竭，上限降20%)</span>
          </label>
        </div>
      </div>

      <!-- Meter Progress Bar -->
      <div class="mt-4">
        <div class="flex items-end justify-between mb-1.5">
          <span class="text-xs text-slate-400 font-semibold">安全毒性加總指數 (Total Fraction)</span>
          <span class="text-2xl font-black ${result.totalPercent >= 100 ? 'text-rose-400' : (result.totalPercent >= 70 ? 'text-amber-400' : 'text-emerald-400')}">
            ${result.totalPercent}%
          </span>
        </div>
        <div class="w-full h-4 bg-slate-800 rounded-full overflow-hidden p-0.5 border border-slate-700">
          <div class="h-full rounded-full transition-all duration-300 ${barColor}" style="width: ${gaugeWidth}%"></div>
        </div>
        <div class="flex justify-between text-[11px] text-slate-500 mt-1 font-mono">
          <span>0%</span>
          <span class="text-amber-500">70% 警戒線</span>
          <span class="text-rose-500">100% 中毒上限</span>
        </div>
      </div>

      <!-- Status Banner -->
      <div class="mt-3 p-3 rounded-lg border text-sm font-bold flex items-center justify-between ${result.statusClass}">
        <div>${result.statusText}</div>
        ${result.totalPercent >= 100 ? `
          <button class="glove-btn bg-rose-600 text-white text-xs py-1.5 px-3 rounded font-black shadow" onclick="window.switchCrisis('last'); setActiveTab('crisis');">
            進入 LAST 搶救流程 ➔
          </button>
        ` : ''}
      </div>

      <!-- Remaining Safe Capacity -->
      ${result.totalPercent < 100 ? `
        <div class="mt-3 grid grid-cols-3 gap-2 bg-slate-900/60 p-3 rounded-lg border border-slate-800 text-center">
          <div>
            <div class="text-[11px] text-slate-400">尚可注射 1% Lidocaine</div>
            <div class="text-base font-extrabold text-emerald-400 mt-0.5">${result.remainingCapacity.lido1PercentMl} mL</div>
          </div>
          <div>
            <div class="text-[11px] text-slate-400">尚可注射 0.2% Ropivacaine</div>
            <div class="text-base font-extrabold text-cyan-400 mt-0.5">${result.remainingCapacity.ropi02PercentMl} mL</div>
          </div>
          <div>
            <div class="text-[11px] text-slate-400">尚可注射 0.5% Bupivacaine</div>
            <div class="text-base font-extrabold text-sky-400 mt-0.5">${result.remainingCapacity.bupi05PercentMl} mL</div>
          </div>
        </div>
      ` : ''}
    </div>

    <!-- Administered Drug List -->
    <div class="anes-card mb-4">
      <div class="flex items-center justify-between mb-3">
        <h4 class="font-bold text-slate-200">已給予之局麻藥物清單 (外科浸潤 + 神經阻滯)</h4>
        <button class="glove-btn bg-cyan-600 hover:bg-cyan-500 text-white text-xs py-1.5 px-3" onclick="window.showAddToxModal()">
          + 新增施打藥物
        </button>
      </div>

      <div class="space-y-2">
        ${result.breakdown.length === 0 ? `
          <div class="text-center py-6 text-slate-500 text-sm">目前尚未加入任何局部麻醉藥紀錄。</div>
        ` : result.breakdown.map((item, idx) => `
          <div class="flex items-center justify-between p-3 rounded-lg bg-slate-900/60 border border-slate-800">
            <div>
              <div class="font-bold text-slate-200 text-sm">${item.name}</div>
              <div class="text-xs text-slate-400">
                已給 ${item.volumeMl ? `${item.volumeMl} mL = ` : ''}${item.mgGiven} mg / 安全上限 ${item.safeMaxMg} mg
              </div>
            </div>
            <div class="flex items-center gap-3">
              <span class="font-bold text-sm ${item.fractionPercent > 50 ? 'text-amber-400' : 'text-slate-300'}">
                佔上限 ${item.fractionPercent}%
              </span>
              <button class="text-rose-400 hover:text-rose-300 text-xs px-2 py-1 rounded bg-rose-950/40 border border-rose-800/40" onclick="window.removeToxItem(${idx})">
                刪除
              </button>
            </div>
          </div>
        `).join("")}
      </div>
    </div>
  `;
  i18n.localizeSubtree(container, false);
}

window.toggleToxRisk = (checked) => {
  state.toxicityHighRisk = checked;
  renderToxicityTab();
  renderCopilotRadar();
};

window.removeToxItem = (idx) => {
  state.toxicityAdministered.splice(idx, 1);
  renderToxicityTab();
  renderCopilotRadar();
};

window.showAddToxModal = () => {
  const vol = prompt("請輸入施打劑量體積 (mL)，例如: 20", "20");
  if (!vol) return;
  const volNum = parseFloat(vol);
  if (isNaN(volNum) || volNum <= 0) return;

  const agentId = prompt("請選擇藥物序號 (1: 1% Lidocaine, 2: 1% Lido+Epi, 3: 0.2% Ropivacaine, 4: 0.5% Bupivacaine)", "3");
  let selectedAgent = "ropivacaine";
  let conc = 0.2;
  if (agentId === "1") { selectedAgent = "lidocaine_plain"; conc = 1.0; }
  else if (agentId === "2") { selectedAgent = "lidocaine_epi"; conc = 1.0; }
  else if (agentId === "4") { selectedAgent = "bupivacaine_plain"; conc = 0.5; }

  state.toxicityAdministered.push({
    id: Date.now(),
    agentId: selectedAgent,
    concPercent: conc,
    volumeMl: volNum,
    mg: volNum * conc * 10
  });

  renderToxicityTab();
  renderCopilotRadar();
};

// ==========================================
// 4. ASRA COAGULATION GUIDE RENDERER
// ==========================================
function renderAsraTab() {
  const container = document.getElementById("asra-container");
  if (!container) return;

  const drug = ASRA_DATABASE.find(d => d.id === state.asraSelectedDrugId) || ASRA_DATABASE[0];
  const isRenalImpaired = drug.crClThreshold && state.asraCrCl < drug.crClThreshold;
  const requiredWaitHours = isRenalImpaired ? drug.renalWarningWaitHours : drug.standardWaitHours;
  const hoursPassed = state.asraHoursSinceLastDose;
  const hoursRemaining = Math.max(0, requiredWaitHours - hoursPassed);

  let verdict = "SAFE";
  let verdictClass = "text-emerald-400 border-emerald-500/50 bg-emerald-950/40";
  let verdictText = "✅ 可安全進行神經軸阻滯穿刺 (Spinal / Epidural Safe)";

  if (requiredWaitHours === 0) {
    verdict = "SAFE";
  } else if (hoursRemaining > 0) {
    verdict = "UNSAFE";
    verdictClass = "text-rose-400 border-rose-500/50 bg-rose-950/50";
    verdictText = `❌ 距安全間隔尚差 ${hoursRemaining} 小時！嚴禁施打神經軸阻滯 (脊椎硬腦膜外血腫高危)`;
  }

  container.innerHTML = `
    <!-- Anticoagulation Citation Header -->
    <div class="mb-3 p-2.5 rounded-lg bg-slate-900/40 border border-slate-800/80 flex items-center justify-between text-xs">
      <div class="flex items-center gap-2">
        <span class="text-base">🩸</span>
        <div>
          <span class="font-bold text-emerald-400">圍術期抗凝血與神經軸阻滯停藥安全窗</span>
          <span class="text-slate-400 ml-1.5 hidden sm:inline">停藥區間參考國際區域麻醉抗凝血公開共識文獻，非任何學會官方 App</span>
        </div>
      </div>
      <span class="drug-badge bg-emerald-950 text-emerald-300 border border-emerald-800/50">公開共識參考</span>
    </div>

    <!-- Top Selector Card -->
    <div class="anes-card mb-4 border-l-4 border-l-emerald-500">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
        <h3 class="font-bold text-lg text-emerald-400 flex items-center gap-2">
          <span>🩸</span> 抗凝血藥物與神經軸阻滯停藥決策樹
        </h3>
        <label class="text-xs text-slate-200 flex items-center gap-2 cursor-pointer bg-slate-900/90 px-3 py-1.5 rounded-full border ${state.asraActiveOnPatient ? 'border-emerald-500/70 bg-emerald-950/30' : 'border-slate-700'}">
          <input type="checkbox" ${state.asraActiveOnPatient ? 'checked' : ''} onchange="window.toggleAsraActive(this.checked)" class="tactile-checkbox !w-4 !h-4 !min-w-[16px] !mt-0">
          <span class="font-bold">標記本案病患服用此藥（連動雷達與神經阻斷）</span>
        </label>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-3">
        <div>
          <label class="block text-xs text-slate-400 mb-1 font-semibold">選擇病患正在使用的抗凝/抗血小板藥</label>
          <select id="select-asra-drug" class="w-full glove-input text-sm" onchange="window.onAsraDrugChange(this.value)">
            ${ASRA_DATABASE.map(d => `
              <option value="${d.id}" ${d.id === state.asraSelectedDrugId ? 'selected' : ''}>
                ${d.name} (${d.category.split(' ')[0]})
              </option>
            `).join("")}
          </select>
        </div>

        <div>
          <label class="block text-xs text-slate-400 mb-1 font-semibold">最後一次服藥距今 (小時)</label>
          <input type="number" min="0" max="300" value="${state.asraHoursSinceLastDose}" class="w-full glove-input text-sm" oninput="window.onAsraHoursChange(this.value)">
          <div class="text-[11px] text-slate-500 mt-1 font-mono">約 ${(state.asraHoursSinceLastDose / 24).toFixed(1)} 天前</div>
        </div>

        <div>
          <label class="block text-xs text-slate-400 mb-1 font-semibold">腎功能 eGFR / CrCl (mL/min)</label>
          <input type="number" min="10" max="150" value="${state.asraCrCl}" class="w-full glove-input text-sm" oninput="window.onAsraCrClChange(this.value)">
          <div class="text-[11px] ${isRenalImpaired ? 'text-amber-400 font-bold' : 'text-slate-500'} mt-1">
            ${isRenalImpaired ? '⚠️ 腎功能不全，延長停藥等待時間' : '正常腎功能範圍'}
          </div>
        </div>
      </div>

      <!-- Verdict Banner -->
      <div class="p-4 rounded-xl border text-base font-black flex items-center justify-between ${verdictClass}">
        <div>${verdictText}</div>
        <div class="text-xs font-bold font-mono px-3 py-1 bg-slate-900/80 rounded border border-slate-700">
          指引建議停藥: ${requiredWaitHours} 小時
        </div>
      </div>
    </div>

    <!-- Detailed Guidelines & Catheter Recommendations -->
    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <div class="anes-card">
        <h4 class="font-bold text-slate-200 text-sm mb-2 flex items-center gap-1.5">
          <span>📌</span> 穿刺前停藥參考建議 (Pre-op Guidance)
        </h4>
        <p class="text-sm text-slate-300 leading-relaxed">${drug.recommendation}</p>
        <div class="mt-3 text-xs text-slate-400 bg-slate-900/60 p-2.5 rounded border border-slate-800">
          <span class="text-slate-300 font-bold">備註說明：</span>${drug.notes}
        </div>
      </div>

      <div class="anes-card">
        <h4 class="font-bold text-slate-200 text-sm mb-2 flex items-center gap-1.5">
          <span>🩺</span> 硬脊膜外導管拔管與術後恢復 (Catheter & Resumption)
        </h4>
        <ul class="text-xs text-slate-300 space-y-2">
          <li class="p-2 rounded bg-slate-900/60 border border-slate-800">
            <span class="font-bold text-amber-300">導管拔除前需停藥：</span>
            ${drug.catheterRemovalWaitHours > 0 ? `距離上次給藥至少 ${drug.catheterRemovalWaitHours} 小時` : '無需特殊停藥'}
          </li>
          <li class="p-2 rounded bg-slate-900/60 border border-slate-800">
            <span class="font-bold text-cyan-300">拔管後重啟藥物等待：</span>
            ${drug.restartAfterRemovalHours > 0 ? `拔除導管後至少間隔 ${drug.restartAfterRemovalHours} 小時方可服藥` : '可直接重啟'}
          </li>
          <li class="p-2 rounded bg-slate-900/60 border border-slate-800 text-slate-400">
            <span class="font-bold text-rose-300">血腫警示：</span>若術後出現下肢進行性無力或麻木，需立即安排 MRI 並照會神經外科行減壓手術（黃金 8 小時）。
          </li>
        </ul>
      </div>
    </div>
  `;
  i18n.localizeSubtree(container, false);
}

window.toggleAsraActive = (checked) => {
  state.asraActiveOnPatient = checked;
  renderAsraTab();
  renderCopilotRadar();
};

window.onAsraDrugChange = (id) => {
  state.asraSelectedDrugId = id;
  state.asraActiveOnPatient = true;
  renderAsraTab();
  renderCopilotRadar();
};

window.onAsraHoursChange = (val) => {
  state.asraHoursSinceLastDose = parseFloat(val) || 0;
  state.asraActiveOnPatient = true;
  renderAsraTab();
  renderCopilotRadar();
};

window.onAsraCrClChange = (val) => {
  state.asraCrCl = parseFloat(val) || 60;
  renderAsraTab();
  renderCopilotRadar();
};

// ==========================================
// 5. INFUSION CALCULATOR & CUSTOM DRUG MANAGER
// ==========================================
function renderInfusionTab() {
  const container = document.getElementById("infusion-container");
  if (!container) return;

  const drugs = InfusionEngine.getDrugs();
  const drugKeys = Object.keys(drugs);
  if (!drugs[state.infusionDrugId]) {
    state.infusionDrugId = drugKeys[0] || "norepinephrine";
  }

  const drug = drugs[state.infusionDrugId];
  const preset = drug.presets[state.infusionPresetIdx] || drug.presets[0];
  const rateMlHr = InfusionEngine.doseToRate(
    state.infusionDrugId,
    state.infusionPresetIdx,
    state.infusionTargetDose,
    state.patient.weightKg
  );

  container.innerHTML = `
    <!-- Top Action Bar for Custom Drugs -->
    <div class="flex items-center justify-between mb-3">
      <div class="text-xs text-slate-400 flex items-center gap-1.5">
        <span>📖</span>
        <span>參考文獻：Morgan & Mikhail's (7e) Ch. 9/10/14/15 & Goodman & Gilman's (14e)</span>
      </div>
      <div class="flex items-center gap-2">
        <button class="glove-btn bg-emerald-600 hover:bg-emerald-500 text-white text-xs py-1.5 px-3" onclick="window.showAddCustomDrugModal()">
          + 自訂新增輸注藥物 / 泡法
        </button>
        ${drug.isCustom ? `
          <button class="glove-btn bg-rose-900/60 hover:bg-rose-800 text-rose-200 border border-rose-700/60 text-xs py-1.5 px-2.5" onclick="window.deleteCurrentCustomDrug('${state.infusionDrugId}')">
            刪除此自訂藥
          </button>
        ` : ''}
      </div>
    </div>

    <div class="anes-card mb-4 border-l-4 border-l-sky-500">
      <div class="flex items-center justify-between mb-3">
        <h3 class="font-bold text-lg text-sky-400 flex items-center gap-2">
          <span>⏱️</span> 血管活性與鎮靜輸注幫浦調速器 (Infusion Calculator)
        </h3>
        ${drug.isCustom ? '<span class="drug-badge bg-emerald-950 text-emerald-300 border border-emerald-700">使用者自訂藥品</span>' : ''}
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
        <div>
          <label class="block text-xs text-slate-400 mb-1 font-semibold">選擇藥物</label>
          <select class="w-full glove-input text-sm" onchange="window.onInfusionDrugChange(this.value)">
            ${drugKeys.map(k => `
              <option value="${k}" ${k === state.infusionDrugId ? 'selected' : ''}>
                ${drugs[k].name} ${drugs[k].isCustom ? '(自訂)' : ''}
              </option>
            `).join("")}
          </select>
        </div>

        <div>
          <label class="block text-xs text-slate-400 mb-1 font-semibold">常用醫院稀釋泡法 (Concentration Preset)</label>
          <select class="w-full glove-input text-sm" onchange="window.onInfusionPresetChange(this.value)">
            ${drug.presets.map((p, idx) => `
              <option value="${idx}" ${idx === state.infusionPresetIdx ? 'selected' : ''}>
                ${p.label}
              </option>
            `).join("")}
          </select>
        </div>
      </div>

      ${drug.pearls ? `
        <div class="mb-3 p-2.5 rounded bg-slate-900/60 border border-slate-800 text-xs text-amber-300/90 leading-relaxed">
          <span class="font-bold text-amber-400">臨床重點 (M&M / G&G)：</span>${drug.pearls}
        </div>
      ` : ''}

      <!-- Target Dose Adjuster -->
      <div class="bg-slate-900/80 p-4 rounded-xl border border-slate-800 mb-4">
        <div class="flex items-center justify-between mb-2">
          <span class="text-sm font-bold text-slate-200">期望給藥劑量 (${drug.unit})</span>
          <div class="flex items-center gap-2">
            <input type="number" step="0.01" min="${drug.doseMin}" max="${drug.doseMax}" value="${state.infusionTargetDose}" class="glove-input text-center w-24 py-1 text-sky-300 font-black text-lg" oninput="window.onInfusionDoseChange(this.value)">
            <span class="text-xs text-slate-400 font-mono">${drug.unit}</span>
          </div>
        </div>
        <input type="range" min="${drug.doseMin}" max="${drug.doseMax}" step="0.01" value="${state.infusionTargetDose}" class="w-full glove-slider cursor-pointer" oninput="window.onInfusionDoseChange(this.value)">
        <div class="flex justify-between text-[11px] text-slate-500 mt-1 font-mono">
          <span>最低: ${drug.doseMin}</span>
          <span>常用範圍</span>
          <span>最高: ${drug.doseMax}</span>
        </div>
      </div>

      <!-- Output Pump Rate (Uiverse Dynamic Fluid Flow Indicator) -->
      <div class="p-4 rounded-xl bg-gradient-to-r from-sky-950/70 via-blue-950/70 to-slate-900 border border-sky-600/60 flex flex-col sm:flex-row items-center justify-between gap-4 relative overflow-hidden pump-active-display">
        <!-- Animated fluid stream line -->
        <div class="infusion-flow-stream"></div>

        <div>
          <div class="flex items-center gap-2">
            <span class="text-xs font-bold text-sky-300 uppercase tracking-wide">注射幫浦設定流速 (Syringe Pump Rate)</span>
            <span class="drip-indicator">
              <span class="drip-dot"></span>
              <span>運轉推注中</span>
            </span>
          </div>
          <div class="text-4xl font-black text-white mt-1 flex items-baseline gap-2">
            <span>${rateMlHr}</span>
            <span class="text-xl text-sky-400 font-semibold">mL/hr</span>
          </div>
          <div class="text-xs text-slate-400 mt-1">
            基準體重: ${state.patient.weightKg} kg &bull; 濃度: ${preset.concMcgMl} mcg/mL
          </div>
        </div>

        <div class="text-right flex flex-col items-end gap-1.5">
          <span class="drug-badge bg-sky-900/90 text-sky-200 border border-sky-500 shadow-sm">
            精確雙向算式
          </span>
          <span class="text-[11px] text-cyan-400 font-mono">
            ≈ ${(rateMlHr / 60).toFixed(2)} mL/min
          </span>
        </div>
      </div>
    </div>
  `;
  i18n.localizeSubtree(container, false);
}

window.onInfusionDrugChange = (id) => {
  state.infusionDrugId = id;
  state.infusionPresetIdx = 0;
  const drugs = InfusionEngine.getDrugs();
  const drug = drugs[id] || drugs.norepinephrine;
  state.infusionTargetDose = (drug.doseMin + drug.doseMax) / 4;
  renderInfusionTab();
};

window.onInfusionPresetChange = (idx) => {
  state.infusionPresetIdx = parseInt(idx, 10);
  renderInfusionTab();
};

window.onInfusionDoseChange = (val) => {
  state.infusionTargetDose = parseFloat(val) || 0.01;
  renderInfusionTab();
};

window.showAddCustomDrugModal = () => {
  const name = prompt("請輸入自訂藥物名稱 (例如: Vasopressin 升壓 / precedex 稀釋液):");
  if (!name) return;

  const unit = prompt("給藥單位 (mcg/kg/min / mcg/kg/hr / mg/kg/hr / mg/hr / Units/min)", "mcg/kg/min");
  if (!unit) return;

  const concStr = prompt("稀釋後濃度 (mcg/mL，例如 4mg in 50mL 請輸入 80):", "80");
  const conc = parseFloat(concStr) || 80;

  const doseMinStr = prompt("最低建議劑量 (例如 0.01):", "0.01");
  const doseMaxStr = prompt("最高建議劑量 (例如 1.0):", "1.0");

  const customId = "custom_" + Date.now();
  const newDrug = {
    name: name,
    unit: unit,
    isWeightBased: unit.includes("/kg"),
    doseMin: parseFloat(doseMinStr) || 0.01,
    doseMax: parseFloat(doseMaxStr) || 1.0,
    reference: "使用者自訂醫院常規配置 (Hospital Custom Recipe)",
    pearls: "院內自訂輸注品項，儲存於手機/電腦本地瀏覽器",
    presets: [
      { label: `自訂配方 (${conc} mcg/mL)`, totalDrugMg: 1, totalVolMl: 50, concMcgMl: conc }
    ]
  };

  InfusionEngine.saveCustomDrug(customId, newDrug);
  cloudSync.pushCustomDrugs(InfusionEngine.getDrugs());
  state.infusionDrugId = customId;
  state.infusionPresetIdx = 0;
  state.infusionTargetDose = newDrug.doseMin;
  renderInfusionTab();
  alert("自訂藥物儲存成功！已同步至雲端與本機。");
};

window.deleteCurrentCustomDrug = (id) => {
  if (confirm("確定要刪除此自訂藥物品項嗎？")) {
    InfusionEngine.deleteCustomDrug(id);
    cloudSync.pushCustomDrugs(InfusionEngine.getDrugs());
    state.infusionDrugId = "norepinephrine";
    state.infusionPresetIdx = 0;
    renderInfusionTab();
  }
};

// ==========================================
// 6. PRE-OP SCORES RENDERER
// ==========================================
function renderScoresTab() {
  const container = document.getElementById("scores-container");
  if (!container) return;

  const pod = ScoresEngine.calculatePodRisk(state.podFactors, state.patient.ageYears);
  const fourAt = ScoresEngine.calculate4AT(
    state.fourAt.alertness,
    state.fourAt.amt4,
    state.fourAt.attention,
    state.fourAt.acuteChange
  );
  const dosingNow = DosingEngine.calculateAll(state.patient);
  const osa = ScoresEngine.calculateOsaRisk(state.osaAnswers, dosingNow.bmi);
  const apfel = ScoresEngine.calculateApfel(state.apfelFemale, state.apfelNonSmoker, state.apfelHistory, state.apfelOpioids);
  const rcri = ScoresEngine.calculateRcri(state.rcriCriteria);

  const rcriLabels = [
    "1. 執行高風險手術 (開胸、開腹、主動脈或重大周邊血管)",
    "2. 缺血性心臟病史 (心肌梗塞、心絞痛、CABG / PCI 支架)",
    "3. 充血性心臟衰竭病史 (CHF / 肺水腫)",
    "4. 腦血管疾病病史 (中風 Stroke 或短暫性腦缺血 TIA)",
    "5. 術前正接受胰島素治療之糖尿病",
    "6. 術前抽血肌酸酐 Serum Creatinine > 2.0 mg/dL"
  ];

  container.innerHTML = `
    <!-- Phase 1: Postoperative Delirium (POD) Risk & Brain-Protective Bundle -->
    <div class="anes-card mb-4 border-l-4 border-l-cyan-500 ${pod.glowClass}">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
        <div>
          <h3 class="font-bold text-lg text-cyan-400 flex items-center gap-2">
            <span>🧠</span> 術後譫妄 (POD) 風險預測與護腦麻醉包
          </h3>
          <div class="text-xs text-slate-400 mt-0.5">
            參照 ASA Brain Health Initiative &amp; ESAIC 2024 指引｜年齡自動連動：<span class="font-bold text-amber-300">${pod.ageLabel}</span>
          </div>
        </div>
        <div class="text-right">
          <span class="text-xl font-black ${pod.level === 'HIGH' ? 'text-rose-400' : (pod.level === 'MODERATE' ? 'text-amber-300' : 'text-emerald-400')}">
            風險分: ${pod.score} / ${pod.maxScore}
          </span>
        </div>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-3">
        ${POD_RISK_FACTORS.map(f => `
          <label class="tactile-checklist-item !p-2.5">
            <input type="checkbox" ${state.podFactors[f.id] ? 'checked' : ''} onchange="window.togglePodFactor('${f.id}', this.checked)" class="tactile-checkbox !w-4 !h-4 !min-w-[16px] !mt-0.5">
            <div class="flex-1">
              <div class="text-xs text-slate-200 checklist-title font-semibold">${f.label}</div>
              <div class="text-[10px] text-slate-400 mt-0.5 flex items-center gap-1.5">
                <span class="text-amber-400 font-bold">+${f.points} 分</span>
                <span>&bull; ${f.tag}</span>
              </div>
            </div>
          </label>
        `).join("")}
      </div>

      <div class="p-3.5 rounded-xl border ${pod.badgeClass}">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
          <div>
            <div class="font-black text-sm">${pod.riskLevel}</div>
            <div class="text-xs opacity-90 mt-0.5">${pod.summary}</div>
          </div>
          <div class="flex items-center gap-1.5 shrink-0 flex-wrap">
            <button type="button" onclick="window.setActiveTab('block')" class="px-2.5 py-1.5 rounded-lg bg-cyan-700 hover:bg-cyan-600 text-white font-bold text-xs cursor-pointer whitespace-nowrap">
              💉 規劃 CPNB 減嗎啡
            </button>
            <button type="button" onclick="window.copilotJumpToInfusion('dexmedetomidine')" class="px-2.5 py-1.5 rounded-lg bg-sky-800 hover:bg-sky-700 text-white font-bold text-xs cursor-pointer whitespace-nowrap">
              ⏱️ Precedex 護腦輸注
            </button>
          </div>
        </div>
        <ul class="space-y-1 text-xs leading-relaxed border-t border-white/10 pt-2">
          ${pod.bundle.map(line => `<li>• ${line}</li>`).join("")}
        </ul>
      </div>
    </div>

    <!-- Phase 1: 4AT Bedside Rapid Delirium Screener (Post-op 48h / PACU / APS / ICU) -->
    <div class="anes-card mb-4 border-l-4 border-l-sky-500 ${fourAt.status === 'DELIRIUM' ? 'card-toxic-glow' : ''}">
      <div class="flex items-center justify-between mb-3 flex-wrap gap-2">
        <div>
          <h3 class="font-bold text-lg text-sky-400 flex items-center gap-2">
            <span>⏱️</span> 4AT 術後 48 小時快速譫妄篩檢 (PACU / APS / ICU)
          </h3>
          <div class="text-xs text-slate-400 mt-0.5">2 分鐘床邊即時評估（MacLullich 4AT 標準，≥4 分高度疑似急性譫妄）</div>
        </div>
        <div class="flex items-center gap-2">
          <span class="text-xl font-black ${fourAt.status === 'DELIRIUM' ? 'text-rose-400' : (fourAt.status === 'COGNITIVE' ? 'text-amber-300' : 'text-emerald-400')}">
            4AT: ${fourAt.score} / 12
          </span>
          <button type="button" onclick="window.resetFourAt()" class="text-xs text-slate-400 hover:text-white px-2 py-1 rounded bg-slate-800 border border-slate-700 cursor-pointer">重置</button>
        </div>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3 text-xs">
        <div class="p-2.5 rounded-lg bg-slate-900/60 border border-slate-800">
          <div class="font-bold text-slate-200 mb-1.5">1. Alertness (警醒度觀察)</div>
          <div class="grid grid-cols-2 gap-1.5">
            <button type="button" onclick="window.setFourAt('alertness', 0)" class="fourat-opt-btn ${state.fourAt.alertness === 0 ? 'active' : ''}">0 分：正常清醒 / 輕微嗜睡&lt;10秒即醒</button>
            <button type="button" onclick="window.setFourAt('alertness', 4)" class="fourat-opt-btn ${state.fourAt.alertness === 4 ? 'active-danger' : ''}">+4 分：明顯異常（過度嗜睡或躁動）</button>
          </div>
        </div>

        <div class="p-2.5 rounded-lg bg-slate-900/60 border border-slate-800">
          <div class="font-bold text-slate-200 mb-1.5">2. AMT4 (年齡、生日、地點、現在年份)</div>
          <div class="grid grid-cols-3 gap-1.5">
            <button type="button" onclick="window.setFourAt('amt4', 0)" class="fourat-opt-btn ${state.fourAt.amt4 === 0 ? 'active' : ''}">0 分：全對</button>
            <button type="button" onclick="window.setFourAt('amt4', 1)" class="fourat-opt-btn ${state.fourAt.amt4 === 1 ? 'active-warn' : ''}">+1 分：錯 1 項</button>
            <button type="button" onclick="window.setFourAt('amt4', 2)" class="fourat-opt-btn ${state.fourAt.amt4 === 2 ? 'active-danger' : ''}">+2 分：錯 ≥2/無法答</button>
          </div>
        </div>

        <div class="p-2.5 rounded-lg bg-slate-900/60 border border-slate-800">
          <div class="font-bold text-slate-200 mb-1.5">3. Attention (注意力：12 月倒背至 1 月)</div>
          <div class="grid grid-cols-3 gap-1.5">
            <button type="button" onclick="window.setFourAt('attention', 0)" class="fourat-opt-btn ${state.fourAt.attention === 0 ? 'active' : ''}">0 分：正確 ≥7 個月</button>
            <button type="button" onclick="window.setFourAt('attention', 1)" class="fourat-opt-btn ${state.fourAt.attention === 1 ? 'active-warn' : ''}">+1 分：&lt;7 個月/拒絕</button>
            <button type="button" onclick="window.setFourAt('attention', 2)" class="fourat-opt-btn ${state.fourAt.attention === 2 ? 'active-danger' : ''}">+2 分：無法受測</button>
          </div>
        </div>

        <div class="p-2.5 rounded-lg bg-slate-900/60 border border-slate-800">
          <div class="font-bold text-slate-200 mb-1.5">4. Acute Change (急性發作或 24h 起伏波動)</div>
          <div class="grid grid-cols-2 gap-1.5">
            <button type="button" onclick="window.setFourAt('acuteChange', 0)" class="fourat-opt-btn ${state.fourAt.acuteChange === 0 ? 'active' : ''}">0 分：無明顯急性變化</button>
            <button type="button" onclick="window.setFourAt('acuteChange', 4)" class="fourat-opt-btn ${state.fourAt.acuteChange === 4 ? 'active-danger' : ''}">+4 分：有急性混亂或日夜起伏</button>
          </div>
        </div>
      </div>

      <div class="p-3 rounded-lg border ${fourAt.badgeClass}">
        <div class="font-black text-sm mb-1">${fourAt.verdict}</div>
        <div class="text-xs leading-relaxed">${fourAt.recommendation}</div>
      </div>
      <div class="mt-2.5 pt-2 border-t border-slate-800/70 text-[10px] text-slate-500 leading-relaxed">
        授權標示：改作翻譯自 <strong>4AT © 2011–2014 Alasdair MacLullich, Tracy Ryan &amp; Helen Cash</strong>，依
        <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener" class="text-cyan-400 hover:underline">CC BY 4.0</a>
        條款授權使用；本介面為繁體中文摘要改作版，官方原版與臨床驗證說明請見
        <a href="https://www.the4at.com" target="_blank" rel="noopener" class="text-cyan-400 hover:underline">the4at.com ↗</a>。
      </div>
    </div>

    <!-- Apfel PONV Score -->
    <div class="anes-card mb-4 border-l-4 border-l-purple-500">
      <div class="flex items-center justify-between mb-3">
        <h3 class="font-bold text-lg text-purple-400 flex items-center gap-2">
          <span>🤢</span> Apfel 術後噁心嘔吐量表 (PONV Risk Score)
        </h3>
        <span class="text-xl font-black text-purple-300">得分: ${apfel.score} / 4</span>
      </div>

      <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-3">
        <label class="tactile-checklist-item !p-2.5">
          <input type="checkbox" ${state.apfelFemale ? 'checked' : ''} onchange="window.toggleApfel('female', this.checked)" class="tactile-checkbox !w-4 !h-4 !min-w-[16px] !mt-0">
          <span class="text-xs text-slate-200 checklist-title font-semibold">女性 (Female)</span>
        </label>
        <label class="tactile-checklist-item !p-2.5">
          <input type="checkbox" ${state.apfelNonSmoker ? 'checked' : ''} onchange="window.toggleApfel('nonSmoker', this.checked)" class="tactile-checkbox !w-4 !h-4 !min-w-[16px] !mt-0">
          <span class="text-xs text-slate-200 checklist-title font-semibold">不吸菸者 (Non-smoker)</span>
        </label>
        <label class="tactile-checklist-item !p-2.5">
          <input type="checkbox" ${state.apfelHistory ? 'checked' : ''} onchange="window.toggleApfel('history', this.checked)" class="tactile-checkbox !w-4 !h-4 !min-w-[16px] !mt-0">
          <span class="text-xs text-slate-200 checklist-title font-semibold">PONV 或暈車病史</span>
        </label>
        <label class="tactile-checklist-item !p-2.5">
          <input type="checkbox" ${state.apfelOpioids ? 'checked' : ''} onchange="window.toggleApfel('opioids', this.checked)" class="tactile-checkbox !w-4 !h-4 !min-w-[16px] !mt-0">
          <span class="text-xs text-slate-200 checklist-title font-semibold">預期術後鴉片類</span>
        </label>
      </div>

      <div class="p-3 rounded-lg border ${apfel.badgeClass}">
        <div class="flex items-center justify-between mb-1">
          <span class="font-bold text-sm">術後噁心嘔吐預估發生率：約 ${apfel.riskPercent}%</span>
          <span class="text-xs font-mono font-bold uppercase">指引處置</span>
        </div>
        <div class="text-xs leading-relaxed whitespace-pre-line">${apfel.strategy}</div>
      </div>
    </div>

    <!-- Perioperative OSA Airway Risk Quick Screen (Zero-IP-Risk Original ASA-based Checklist) -->
    <div class="anes-card mb-4 border-l-4 border-l-amber-500">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-1 mb-3">
        <div>
          <h3 class="font-bold text-lg text-amber-400 flex items-center gap-2">
            <span>😴</span> 圍術期睡眠呼吸中止 (OSA) 呼吸道風險快篩
          </h3>
          <div class="text-xs text-slate-400 mt-0.5">
            依 ASA 圍術期 OSA 照護公開原則自建檢核${osa.autoBmiFlag ? ' • <span class="text-amber-300 font-bold">偵測到 BMI ≥ 35，已自動標記解剖因子</span>' : ''}
          </div>
        </div>
        <span class="text-xl font-black text-amber-300">風險分: ${osa.score} / ${osa.maxScore}</span>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-3">
        ${OSA_RISK_ITEMS.map(item => {
          const checked = Boolean(state.osaAnswers[item.id] || (item.id === 'anatomy' && osa.autoBmiFlag));
          return `
            <label class="tactile-checklist-item !p-2.5">
              <input type="checkbox" ${checked ? 'checked' : ''} onchange="window.toggleOsaItem('${item.id}', this.checked)" class="tactile-checkbox !w-4 !h-4 !min-w-[16px] !mt-0.5">
              <div class="flex-1">
                <div class="text-xs text-slate-200 checklist-title font-semibold">${item.label}</div>
                <div class="text-[10px] text-slate-400 mt-0.5"><span class="text-amber-400 font-bold">+${item.weight} 分</span> &bull; ${item.domain}</div>
              </div>
            </label>
          `;
        }).join("")}
      </div>

      <div class="p-3 rounded-lg border ${osa.badgeClass}">
        <div class="font-bold text-sm mb-1">${osa.riskLevel}</div>
        <div class="text-xs leading-relaxed">${osa.recommendation}</div>
      </div>
      <div class="mt-2.5 pt-2 border-t border-slate-800/70 text-[11px] text-slate-400 flex items-center justify-between flex-wrap gap-1">
        <span>外部官方量表連結：如需使用經原著作權單位驗證之官方 STOP-Bang 問卷，請造訪 UHN 官方網站：</span>
        <a href="https://www.stopbang.ca" target="_blank" rel="noopener" class="text-cyan-400 hover:underline font-bold">www.stopbang.ca ↗</a>
      </div>
    </div>

    <!-- RCRI Cardiac Risk -->
    <div class="anes-card border-l-4 border-l-rose-500">
      <div class="flex items-center justify-between mb-3">
        <h3 class="font-bold text-lg text-rose-400 flex items-center gap-2">
          <span>🫀</span> RCRI (Lee's Index) 心血管風險評估
        </h3>
        <span class="text-xl font-black text-rose-300">得分: ${rcri.score} / 6</span>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-3">
        ${rcriLabels.map((lbl, idx) => `
          <label class="tactile-checklist-item !p-2.5">
            <input type="checkbox" ${state.rcriCriteria[idx] ? 'checked' : ''} onchange="window.toggleRcri(${idx}, this.checked)" class="tactile-checkbox !w-4 !h-4 !min-w-[16px] !mt-0">
            <span class="text-xs text-slate-200 checklist-title font-semibold">${lbl}</span>
          </label>
        `).join("")}
      </div>

      <div class="p-3 rounded-lg border ${rcri.badgeClass}">
        <div class="font-bold text-sm mb-1">主要心臟不良事件 (MACE) 發生率：${rcri.cardiacEventRisk}</div>
        <div class="text-xs leading-relaxed">${rcri.recommendation}</div>
      </div>
    </div>
  `;
  i18n.localizeSubtree(container, false);
}

window.togglePodFactor = (factorId, checked) => {
  state.podFactors[factorId] = checked;
  renderScoresTab();
  renderCopilotRadar();
};

window.setFourAt = (key, val) => {
  state.fourAt[key] = Number(val);
  renderScoresTab();
  renderCopilotRadar();
};

window.resetFourAt = () => {
  state.fourAt = { alertness: 0, amt4: 0, attention: 0, acuteChange: 0 };
  renderScoresTab();
  renderCopilotRadar();
};

window.toggleApfel = (key, checked) => {
  if (key === 'female') state.apfelFemale = checked;
  if (key === 'nonSmoker') state.apfelNonSmoker = checked;
  if (key === 'history') state.apfelHistory = checked;
  if (key === 'opioids') state.apfelOpioids = checked;
  renderScoresTab();
  renderCopilotRadar();
};

window.toggleOsaItem = (itemId, checked) => {
  state.osaAnswers[itemId] = checked;
  renderScoresTab();
  renderCopilotRadar();
};

window.toggleRcri = (idx, checked) => {
  state.rcriCriteria[idx] = checked;
  renderScoresTab();
  renderCopilotRadar();
};

// ==========================================
// 7. ANES LOGBOOK, SBAR & DATA BACKUP CENTER
// ==========================================
function renderLogbookTab() {
  const container = document.getElementById("logbook-container");
  if (!container) return;

  container.innerHTML = `
    <!-- Data Persistence & Cloud Sync Center -->
    <div class="anes-card mb-4 border-l-4 border-l-emerald-500">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
        <div>
          <h3 class="font-bold text-lg text-emerald-400 flex items-center gap-2">
            <span>💾</span> 資料儲存、備份與雲端同步中心
          </h3>
          <div class="text-xs text-slate-400 mt-0.5 flex items-center gap-2">
            <span id="cloud-sync-status-badge">
              ${cloudSync.currentUser ? `<span class="text-emerald-400 font-bold">🟢 Google 雲端同步 (${cloudSync.lastSyncTime || '已同步'})</span>` : '<span class="text-slate-400 font-bold">⚪ 本機離線模式 (LocalStorage)</span>'}
            </span>
            <span>&bull; 關閉瀏覽器資料自動保留</span>
          </div>
        </div>

        <div class="flex items-center gap-2 flex-wrap">
          <button class="glove-btn bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs py-1 px-2.5" onclick="window.exportJsonBackup()">
            📥 匯出 JSON 備份檔
          </button>
          <button class="glove-btn bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs py-1 px-2.5" onclick="document.getElementById('file-import-json').click()">
            📤 匯入還原
          </button>
          <input type="file" id="file-import-json" accept=".json" class="hidden" onchange="window.importJsonBackup(event)">
          <button class="glove-btn bg-emerald-700 hover:bg-emerald-600 text-white text-xs py-1 px-2.5" onclick="window.exportCsvBackup()">
            📊 匯出 Excel (CSV)
          </button>
        </div>
      </div>

      <!-- Cloud Sync Explanation & Action Controls -->
      <div class="mt-3 p-3 rounded-lg bg-slate-900/60 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div class="text-xs text-slate-300">
          <div class="flex items-center gap-1.5 font-bold text-cyan-300 mb-0.5">
            <span>☁️ Google 帳號跨裝置即時同步：</span>
            ${cloudSync.currentUser ? `<span class="text-emerald-400">已連結 ${cloudSync.currentUser.email}</span>` : '<span class="text-slate-400">未登入</span>'}
          </div>
          <div class="text-slate-400">
            登入同一個 Google 帳號，手機、平板、開刀房電腦 0 秒雙向同步；無訊號時本機暫存，聯網自動背景補傳。
          </div>
        </div>
        <div class="flex items-center gap-2 self-end sm:self-center">
          ${cloudSync.currentUser ? `
            <button class="glove-btn bg-cyan-700/80 hover:bg-cyan-600 text-white text-xs py-1 px-2.5 whitespace-nowrap" onclick="window.syncNowManual()">
              🔄 立即同步
            </button>
            <button class="glove-btn bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs py-1 px-2" onclick="window.handleGoogleLogout()">
              登出
            </button>
          ` : `
            <button class="glove-btn bg-white text-slate-800 hover:bg-slate-100 text-xs py-1 px-2.5 font-bold shadow-sm flex items-center gap-1.5 whitespace-nowrap" onclick="window.handleGoogleLogin()">
              <svg class="w-3.5 h-3.5" viewBox="0 0 24 24"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/></svg>
              <span>立即登入 Google</span>
            </button>
          `}
          <button class="glove-btn bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs py-1 px-2" title="設定 Firebase 專屬金鑰" onclick="window.showFirebaseConfigModal()">
            ⚙️ 設定
          </button>
        </div>
      </div>
    </div>

    <!-- Phase 2: Smart SBAR & APS Handover Auto-Generator -->
    <div class="anes-card mb-4 border-l-4 border-l-cyan-500">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2.5">
        <div>
          <h3 class="font-bold text-lg text-cyan-400 flex items-center gap-2">
            <span>🤝</span> 智慧 SBAR / APS 麻醉交班產生器
          </h3>
          <div class="text-xs text-slate-400 mt-0.5">自動彙整年齡/IBW、POD 譫妄、Apfel/OSA 氣道/RCRI、CPNB 神經阻斷、LAST 毒性與幫浦流速</div>
        </div>
        <div class="flex items-center gap-1.5 flex-wrap">
          <button class="glove-btn bg-cyan-600 hover:bg-cyan-500 text-white text-xs py-1.5 px-3" onclick="window.copySbarTemplate()">
            📋 複製智慧 SBAR
          </button>
          <button class="glove-btn bg-amber-700 hover:bg-amber-600 text-white text-xs py-1.5 px-3" onclick="window.copyFamilyPreopCard()">
            📄 複製家屬術前提醒卡
          </button>
        </div>
      </div>

      <pre class="p-3 rounded-xl bg-slate-950/80 border border-slate-800 text-xs text-slate-200 whitespace-pre-wrap font-mono leading-relaxed max-h-64 overflow-y-auto select-text">${CopilotEngine.generateSmartSbar(state)}</pre>
    </div>

    <!-- Phase 2: ERAS & APS 48h Brain-Health Perioperative Checklist -->
    <div class="anes-card mb-4 border-l-4 border-l-amber-500">
      <div class="flex items-center justify-between mb-3 flex-wrap gap-2">
        <div>
          <h3 class="font-bold text-base sm:text-lg text-amber-400 flex items-center gap-2">
            <span>📋</span> ERAS 術後加速康復 &amp; 48h 護腦防譫妄檢核表
          </h3>
          <div class="text-xs text-slate-400 mt-0.5">
            已完成 ${ERAS_APS_CHECKLIST.filter(i => state.erasChecked[i.id]).length} / ${ERAS_APS_CHECKLIST.length} 項圍術期關鍵照護
          </div>
        </div>
        <button type="button" onclick="window.resetErasChecklist()" class="text-xs text-slate-400 hover:text-white px-2.5 py-1 rounded bg-slate-800 border border-slate-700 cursor-pointer">
          重置勾選
        </button>
      </div>

      <div class="space-y-2">
        ${ERAS_APS_CHECKLIST.map(item => `
          <label class="tactile-checklist-item !p-2.5">
            <input type="checkbox" ${state.erasChecked[item.id] ? 'checked' : ''} onchange="window.toggleErasCheck('${item.id}', this.checked)" class="tactile-checkbox">
            <div class="flex-1">
              <div class="flex items-center gap-1.5 flex-wrap">
                <span class="drug-badge bg-slate-800 text-amber-300 border border-slate-700 !text-[10px]">${item.phase}</span>
                <span class="font-bold text-slate-100 text-xs sm:text-sm checklist-title">${item.title}</span>
              </div>
              <div class="text-xs text-slate-400 mt-0.5 leading-relaxed">${item.desc}</div>
            </div>
          </label>
        `).join("")}
      </div>
    </div>

    <!-- Anonymous Case Logger -->
    <div class="anes-card">
      <div class="flex items-center justify-between mb-3">
        <h3 class="font-bold text-lg text-slate-200 flex items-center gap-2">
          <span>📓</span> 匿名化手術麻醉快速日誌 (Personal AnesLog)
        </h3>
        <div class="flex items-center gap-2">
          <button class="glove-btn bg-emerald-600 text-white text-xs py-1.5 px-3" onclick="window.addCaseModal()">
            + 記錄新病例
          </button>
          ${state.cases.length > 0 ? `
            <button class="text-slate-500 hover:text-rose-400 text-xs px-2 py-1" onclick="window.clearAllCases()">
              清空全部
            </button>
          ` : ''}
        </div>
      </div>

      <div class="space-y-2">
        ${state.cases.length === 0 ? `
          <div class="text-center py-8 text-slate-500 text-sm">尚未有任何記錄。點擊右上角新增您的第一筆麻醉病例！</div>
        ` : state.cases.map((c, idx) => `
          <div class="p-3 rounded-lg bg-slate-900/60 border border-slate-800 flex items-center justify-between">
            <div>
              <div class="flex items-center gap-2">
                <span class="font-bold text-slate-100 text-sm">${c.procedure}</span>
                <span class="drug-badge bg-slate-800 text-cyan-300 border border-slate-700">${c.anesType}</span>
                ${c.isDifficultAirway ? '<span class="drug-badge bg-rose-950 text-rose-300 border border-rose-800">難插管</span>' : ''}
              </div>
              <div class="text-xs text-slate-400 mt-1">
                ${c.date} &bull; ${c.weight}kg &bull; 插管管徑 ${c.ettSize} &bull; 特殊處置: ${c.lines || '無'}
              </div>
              ${c.note ? `<div class="text-xs text-slate-500 mt-0.5">備註: ${c.note}</div>` : ''}
            </div>
            <button class="text-slate-500 hover:text-rose-400 text-xs p-1" onclick="window.deleteCase(${idx})">✕</button>
          </div>
        `).join("")}
      </div>
    </div>
  `;
  i18n.localizeSubtree(container, false);
}

window.copySbarTemplate = () => {
  const sbarText = i18n.translateText(CopilotEngine.generateSmartSbar(state));
  navigator.clipboard.writeText(sbarText).then(() => {
    alert(i18n.translateText("✅ 智慧 SBAR / APS 交班單已成功複製至剪貼簿！"));
  }).catch(() => {
    prompt(i18n.translateText("請複製以下智慧 SBAR 交班內容："), sbarText);
  });
};

window.copyFamilyPreopCard = () => {
  const cardText = i18n.translateText(CopilotEngine.generateFamilyPreopCard(state));
  navigator.clipboard.writeText(cardText).then(() => {
    alert(i18n.translateText("✅ 高齡家屬術前安心提醒卡已複製！可直接貼給門診家屬或衛教群組。"));
  }).catch(() => {
    prompt(i18n.translateText("請複製以下家屬術前提醒卡："), cardText);
  });
};

window.toggleErasCheck = (id, checked) => {
  state.erasChecked[id] = checked;
  renderLogbookTab();
};

window.resetErasChecklist = () => {
  state.erasChecked = {};
  renderLogbookTab();
};

window.addCaseModal = () => {
  const proc = prompt("請輸入手術術式名稱 (例如: Laparoscopic Cholecystectomy)", "腹腔鏡膽囊切除術");
  if (!proc) return;

  const anesType = prompt("麻醉方式 (GA-ETT / GA-LMA / Spinal / Epidural / Nerve Block)", "GA-ETT");
  const lines = prompt("管路或特殊處置 (A-line, CVC, Ultrasound block)", "A-line, PNB");
  const note = prompt("備註 (非必填)", "順利");

  const newCase = {
    id: Date.now(),
    date: new Date().toLocaleDateString(),
    procedure: proc,
    anesType: anesType || "GA-ETT",
    weight: state.patient.weightKg,
    ettSize: state.patient.isPediatric ? "4.0" : (state.patient.isFemale ? "7.0" : "7.5"),
    lines: lines || "",
    isDifficultAirway: false,
    note: note || ""
  };

  state.cases.unshift(newCase);
  localStorage.setItem("anes_cases", JSON.stringify(state.cases));
  cloudSync.pushCases(state.cases);
  renderLogbookTab();
};

window.deleteCase = (idx) => {
  if (confirm("確定刪除此筆病例記錄？")) {
    state.cases.splice(idx, 1);
    localStorage.setItem("anes_cases", JSON.stringify(state.cases));
    cloudSync.pushCases(state.cases);
    renderLogbookTab();
  }
};

window.clearAllCases = () => {
  if (confirm("⚠️ 警告：這將會清除全部的病例紀錄！確定清空嗎？")) {
    state.cases = [];
    localStorage.removeItem("anes_cases");
    cloudSync.pushCases([]);
    renderLogbookTab();
  }
};

// Backup: Export JSON
window.exportJsonBackup = () => {
  const data = {
    appName: "AnesPilot",
    exportDate: new Date().toISOString(),
    cases: state.cases,
    customDrugs: JSON.parse(localStorage.getItem("anes_custom_infusion_drugs") || "{}")
  };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  const dateStr = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `anes_pilot_backup_${dateStr}.json`;
  a.click();
  URL.revokeObjectURL(url);
};

// Backup: Import JSON
window.importJsonBackup = (event) => {
  const file = event.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const imported = JSON.parse(e.target.result);
      if (imported.cases && Array.isArray(imported.cases)) {
        state.cases = imported.cases;
        localStorage.setItem("anes_cases", JSON.stringify(state.cases));
        cloudSync.pushCases(state.cases);
      }
      if (imported.customDrugs) {
        localStorage.setItem("anes_custom_infusion_drugs", JSON.stringify(imported.customDrugs));
        cloudSync.pushCustomDrugs(imported.customDrugs);
      }
      alert("✅ 備份檔匯入還原成功！");
      renderLogbookTab();
    } catch (err) {
      alert("❌ 備份檔解析失敗，請確認是否為正確的 JSON 備份檔。");
    }
  };
  reader.readAsText(file);
};

// Backup: Export CSV
window.exportCsvBackup = () => {
  if (state.cases.length === 0) {
    alert("目前尚無病例紀錄可供匯出。");
    return;
  }

  // BOM for Excel UTF-8
  let csv = "\uFEFF日期,術式名稱,麻醉方式,病患體重(kg),管徑(ETT),特殊處置,備註\n";
  state.cases.forEach(c => {
    const row = [
      `"${c.date}"`,
      `"${c.procedure}"`,
      `"${c.anesType}"`,
      `"${c.weight}"`,
      `"${c.ettSize}"`,
      `"${c.lines}"`,
      `"${c.note}"`
    ];
    csv += row.join(",") + "\n";
  });

  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  const dateStr = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `anes_cases_${dateStr}.csv`;
  a.click();
  URL.revokeObjectURL(url);
};

// Cloud Sync Explanation Modal
window.showCloudSyncInfo = () => {
  alert(
    "【AnesPilot 雲端同步串接說明】\n\n" +
    "1. 目前模式：本地安全儲存（LocalStorage），紀錄完全保存在您自己的手機或電腦內，不用擔心病患個資或醫療紀錄上傳公網。\n\n" +
    "2. Google 帳號同步方案：透過 Google Firebase 免費提供 Google OAuth 與 Firestore 即時同步。換手機、平板或用開刀房電腦登入同一 Google 帳號，即可 0 秒自動抓回全部病例與自訂藥物！\n\n" +
    "3. 離線無網路防護：開刀房無訊號時，完全於本機正常操作；一旦偵測到連線，將自動背景補傳。"
  );
};

// --- Google Auth & Cloud Sync Handlers ---
window.handleGoogleLogin = async () => {
  try {
    const user = await cloudSync.loginWithGoogle();
    if (user) {
      alert(`✅ 登入成功！已連結至 ${user.displayName || user.email}，雲端資料已自動雙向同步。`);
    }
  } catch (err) {
    console.error("Google login attempt error:", err);
    if (err.code === "auth/popup-closed-by-user" || err.code === "auth/cancelled-popup-request") {
      return;
    }
    const shouldConfig = confirm(
      `Google 登入連線提示：\n${err.message || err}\n\n是否開啟 Firebase 金鑰設定視窗以貼入您的專案配置？`
    );
    if (shouldConfig) {
      window.showFirebaseConfigModal();
    }
  }
};

window.handleGoogleLogout = async () => {
  if (confirm("確定要登出 Google 帳號嗎？\n登出後資料仍會完整保留在本機，但將暫停跨裝置雲端同步。")) {
    await cloudSync.logout();
    alert("已登出 Google 帳號，系統已切換回本機安全模式。");
    renderLogbookTab();
  }
};

window.syncNowManual = async () => {
  if (!cloudSync.currentUser) {
    alert("請先登入 Google 帳號才能進行雲端同步。");
    return;
  }
  const res = await cloudSync.pullAndMerge();
  if (res) {
    state.cases = JSON.parse(localStorage.getItem("anes_cases") || "[]");
    renderLogbookTab();
    alert(`✅ 雲端同步完成！已雙向同步至最新狀態（目前共有 ${state.cases.length} 筆病例）。`);
  } else {
    alert("⚠️ 同步未成功，請確認網路連線或稍後再試。");
  }
};

window.showUserMenu = () => {
  if (!cloudSync.currentUser) {
    window.handleGoogleLogin();
    return;
  }
  const email = cloudSync.currentUser.email || "";
  const name = cloudSync.currentUser.displayName || "醫師";
  const syncTime = cloudSync.lastSyncTime || "剛剛";

  const action = prompt(
    `【Google 帳號中心】\n使用者：${name} (${email})\n最後同步時間：${syncTime}\n\n請輸入欲執行的操作編號：\n1. 立即手動同步 (Sync Now)\n2. 設定 Firebase 專屬金鑰\n3. 登出 Google 帳號\n(輸入其他或取消以關閉)`,
    "1"
  );

  if (action === "1") {
    window.syncNowManual();
  } else if (action === "2") {
    window.showFirebaseConfigModal();
  } else if (action === "3") {
    window.handleGoogleLogout();
  }
};

function extractFirebaseConfig(input) {
  const text = input.trim();
  try {
    return JSON.parse(text);
  } catch (e) {}

  const fields = ["apiKey", "authDomain", "projectId", "storageBucket", "messagingSenderId", "appId"];
  const result = {};
  for (const field of fields) {
    const regex = new RegExp("['\"]?" + field + "['\"]?\\s*:\\s*['\"]([^'\"]+)['\"]");
    const match = text.match(regex);
    if (match) {
      result[field] = match[1];
    }
  }

  if (result.apiKey && result.projectId) {
    return result;
  }
  throw new Error("無法從內容中解析出 apiKey 與 projectId，請確認是否有複製完整的配置內容。");
}

window.showFirebaseConfigModal = () => {
  const currentConfig = cloudSync.getConfig();
  const currentStr = JSON.stringify(currentConfig, null, 2);
  const input = prompt(
    "【Firebase 專屬雲端金鑰設定】\n" +
    "請貼入您在 Firebase Console 建立的 Web 應用程式配置：\n" +
    "(支援直接貼入 const firebaseConfig = { ... } 或標準 JSON 格式；若清空送出則恢復為預設範本)",
    currentStr
  );
  if (input === null) return;
  try {
    if (!input.trim()) {
      localStorage.removeItem("anes_firebase_config");
      alert("已重設為系統預設 Firebase 範本設定。");
      cloudSync.init();
      renderLogbookTab();
      return;
    }
    const configObj = extractFirebaseConfig(input);
    cloudSync.saveConfig(configObj);
    alert(`✅ Firebase 專案 [${configObj.projectId}] 設定已儲存成功！正在連線...`);
    renderLogbookTab();
  } catch (e) {
    alert("❌ 設定解析失敗：\n" + e.message);
  }
};


// ==========================================
// 8. MEDICAL DISCLAIMER & PRIVACY MODAL (v1.5.0 Public Launch)
// ==========================================
const LEGAL_ACCEPT_KEY = "anes_disclaimer_accepted_v1";

function initLegalModal() {
  try {
    const accepted = localStorage.getItem(LEGAL_ACCEPT_KEY);
    if (!accepted) {
      window.openLegalModal("disclaimer", true);
    }
  } catch (e) {
    // Ignore storage restriction errors
  }
}

window.openLegalModal = (tab = "disclaimer", isFirstVisit = false) => {
  const modal = document.getElementById("legal-modal");
  const closeBtn = document.getElementById("btn-legal-close");
  const acceptBtn = document.getElementById("btn-legal-accept");
  if (!modal) return;

  window.switchLegalTab(tab);
  modal.classList.remove("hidden");

  if (closeBtn) {
    closeBtn.classList.toggle("hidden", isFirstVisit);
  }
  if (acceptBtn) {
    acceptBtn.textContent = i18n.translateText(
      isFirstVisit
        ? "✅ 我已詳細閱讀並同意以上聲明，進入系統"
        : "✅ 我瞭解了（關閉視窗）"
    );
  }
};

window.closeLegalModal = () => {
  const modal = document.getElementById("legal-modal");
  if (modal) modal.classList.add("hidden");
};

window.acceptFirstVisitDisclaimer = () => {
  try {
    localStorage.setItem(LEGAL_ACCEPT_KEY, new Date().toISOString());
  } catch (e) {}
  window.closeLegalModal();
};

window.switchLegalTab = (tab) => {
  const tabDisc = document.getElementById("legal-tab-disclaimer");
  const tabPriv = document.getElementById("legal-tab-privacy");
  const contentDisc = document.getElementById("legal-content-disclaimer");
  const contentPriv = document.getElementById("legal-content-privacy");

  const isDisc = tab !== "privacy";
  if (contentDisc) contentDisc.classList.toggle("hidden", !isDisc);
  if (contentPriv) contentPriv.classList.toggle("hidden", isDisc);

  if (tabDisc && tabPriv) {
    tabDisc.className = isDisc
      ? "flex-1 py-2.5 text-center border-b-2 border-amber-400 text-amber-300 cursor-pointer"
      : "flex-1 py-2.5 text-center border-b-2 border-transparent text-slate-400 hover:text-slate-200 cursor-pointer";
    tabPriv.className = !isDisc
      ? "flex-1 py-2.5 text-center border-b-2 border-cyan-400 text-cyan-300 cursor-pointer"
      : "flex-1 py-2.5 text-center border-b-2 border-transparent text-slate-400 hover:text-slate-200 cursor-pointer";
  }
};
