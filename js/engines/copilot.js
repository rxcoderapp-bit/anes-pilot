/**
 * AnesPilot - Cross-Tab Co-pilot Risk Radar & Smart SBAR / ERAS Engine
 * 100% Offline Rule-Based Clinical Decision Support synthesizing all modules.
 */
import { DosingEngine } from "./dosing.js";
import { ScoresEngine } from "./scores.js";
import { ToxicityEngine } from "./toxicity.js";
import { ASRA_DATABASE } from "../data/asraData.js";
import { MmaEngine } from "../data/mmaData.js";
import { InfusionEngine } from "./infusion.js";

export const ERAS_APS_CHECKLIST = [
  { id: "eras_preop_risk", phase: "術前", title: "完成高風險共病、譫妄病史、PONV 與 ASRA 抗凝血盤點", desc: "確認是否合併高齡、OSA、心腎疾病及過往術後意識混亂史；避免術前過度禁水（清流質可至術前 2 小時）。" },
  { id: "eras_preop_cpnb", phase: "術前", title: "規劃多模式止痛 (MMA) 與超音波神經阻斷導管 (CPNB)", desc: "優先採用保留肌力阻斷（如膝關節 ACB、髖關節 PENG），降低系統性嗎啡用量與反彈痛。" },
  { id: "eras_intra_bis", phase: "術中", title: "腦波麻醉深度監測 (BIS 40-60) 與高齡調降 MAC", desc: "避免過深麻醉與腦波爆發抑制 (Burst Suppression)，降低術後譫妄 (POD) 風險。" },
  { id: "eras_intra_hemo", phase: "術中", title: "維持腦灌流血壓 (MAP ≥ 基線 80%) 與核心體溫 > 36°C", desc: "目標導向輸液 (GDFT) 避免脫水或過載，使用主動加溫毯預防低體溫寒顫。" },
  { id: "eras_intra_beers", phase: "術中", title: "避開 AGS Beers 致譫妄高危藥物", desc: "避免常規給予 Midazolam (BZD)、Atropine、Scopolamine、Meperidine；肌鬆逆轉選 Sugammadex 或 Glycopyrrolate。" },
  { id: "eras_post_sensory", phase: "術後", title: "恢復室第一時間歸還眼鏡／助聽器與假牙", desc: "減少感覺剝奪並提供清晰時鐘與家人陪伴，維持日夜光線節律。" },
  { id: "eras_post_mobilize", phase: "術後", title: "評估神經阻斷肌力保留與提早下床復健", desc: "確認無異常麻木或血腫後協助早期下床與進食，減少久臥併發症與尿滯留。" },
  { id: "eras_post_4at", phase: "術後 48h", title: "術後 24–48 小時完成 4AT 譫妄篩檢與 APS 團隊訪視", desc: "高風險患者入住恢復室、病房或 ICU 初期 48 小時為譫妄高峰，須定期追蹤疼痛與意識。" }
];

export class CopilotEngine {
  static analyze(state) {
    const p = state.patient;
    const dosing = DosingEngine.calculateAll(p);
    const pod = ScoresEngine.calculatePodRisk(state.podFactors, p.ageYears);
    const fourAt = ScoresEngine.calculate4AT(
      state.fourAt.alertness,
      state.fourAt.amt4,
      state.fourAt.attention,
      state.fourAt.acuteChange
    );
    const apfel = ScoresEngine.calculateApfel(
      state.apfelFemale,
      state.apfelNonSmoker,
      state.apfelHistory,
      state.apfelOpioids
    );
    const stopBang = ScoresEngine.calculateStopBang(state.stopBangAnswers);
    const rcri = ScoresEngine.calculateRcri(state.rcriCriteria);
    const tox = ToxicityEngine.calculateToxicity(
      p.weightKg,
      state.toxicityAdministered,
      state.toxicityHighRisk || dosing.isGeriatric
    );
    const proc = MmaEngine.getProcedure(state.mmaProcedureId);
    const asraDrug = ASRA_DATABASE.find(d => d.id === state.asraSelectedDrugId) || ASRA_DATABASE[0];
    const asraBlock = MmaEngine.evaluateAsraForBlock(
      proc,
      asraDrug,
      state.asraHoursSinceLastDose,
      state.asraCrCl,
      state.asraActiveOnPatient
    );

    const badges = [];
    const recommendations = [];
    let severityRank = 0; // 0 = safe, 1 = info, 2 = warn, 3 = danger

    const raiseSeverity = (rank) => {
      if (rank > severityRank) severityRank = rank;
    };

    // 1. Pediatric / Geriatric / Obesity profile
    if (p.ageYears < 12) {
      badges.push({ level: "info", text: `👶 小兒專用 (IBW ${dosing.ibw || '--'}kg)`, tab: "dosing" });
      raiseSeverity(1);
    } else if (dosing.isGeriatric) {
      badges.push({
        level: dosing.isVeryElderly ? "warn" : "info",
        text: `👵 高齡護腦模式 (${p.ageYears}歲 | Sevo MAC ${dosing.mac.sevoflurane}%)`,
        tab: "dosing"
      });
      raiseSeverity(dosing.isVeryElderly ? 2 : 1);
      recommendations.push({
        priority: "warn",
        title: `高齡生理調降 (Age ${p.ageYears} 歲)`,
        text: `體重速查盤已自動下修 Propofol 與鴉片類劑量；吸入性氣體 1.0 MAC 降至 Sevo ${dosing.mac.sevoflurane}% / Des ${dosing.mac.desflurane}%（降幅 ${dosing.mac.reductionPct}%）。`,
        actionLabel: "查看高齡藥量",
        actionTab: "dosing"
      });
    }

    if (dosing.bmi && dosing.bmi >= 30) {
      badges.push({ level: "warn", text: `⚖️ 肥胖 BMI ${dosing.bmi} (肌鬆/通氣依 IBW)`, tab: "dosing" });
      raiseSeverity(2);
      recommendations.push({
        priority: "warn",
        title: `肥胖病患劑量基準提醒 (BMI ${dosing.bmi})`,
        text: `保護性潮氣量 (${dosing.ventilator.tvLow}-${dosing.ventilator.tvHigh} mL) 與 Rocuronium 務必依理想體重 IBW (${dosing.ibw} kg) 計算，避免氣壓傷與肌鬆過量。`,
        actionLabel: "檢視 IBW 藥量",
        actionTab: "dosing"
      });
    }

    // 2. 4AT Active Delirium Alert (Highest priority if >= 4)
    if (fourAt.status === "DELIRIUM") {
      badges.push({ level: "danger", text: `🚨 4AT 疑似急性譫妄 (${fourAt.score}分)`, tab: "scores" });
      raiseSeverity(3);
      recommendations.push({
        priority: "danger",
        title: `術後 4AT 篩檢達 ${fourAt.score} 分 — 高度疑似急性譫妄！`,
        text: "請立即以 PINCH-ME 口訣排除劇烈疼痛、低血氧、低血壓、尿滯留、低血糖與抗膽鹼/鴉片藥物誘因，並照會 APS/重症團隊。",
        actionLabel: "開啟 4AT 評估",
        actionTab: "scores"
      });
    }

    // 3. POD Pre-op Risk
    if (pod.level === "HIGH") {
      badges.push({ level: "danger", text: `🧠 POD 譫妄高危 (${pod.score}分)`, tab: "scores" });
      raiseSeverity(3);
      recommendations.push({
        priority: "danger",
        title: `術後譫妄高風險 (${pod.score} 分) — 啟動護腦麻醉包`,
        text: `建議：① BIS 維持 40-60 避開過深麻醉 ② 以「${proc.primaryBlock.split(" ")[0]}」+ MMA 減嗎啡 ③ 嚴避 BZD/Atropine ④ 可評估低劑量 Dexmedetomidine (Precedex)。`,
        actionLabel: "規劃神經阻斷",
        actionTab: "block",
        secondaryLabel: "設定 Precedex",
        secondaryInfusion: "dexmedetomidine"
      });
    } else if (pod.level === "MODERATE") {
      badges.push({ level: "warn", text: `🧠 POD 中度風險 (${pod.score}分)`, tab: "scores" });
      raiseSeverity(2);
      recommendations.push({
        priority: "warn",
        title: `術後譫妄中度風險 (${pod.score} 分)`,
        text: "建議採用減嗎啡多模式止痛 (MMA)、避開 BZD 與 Atropine，並於術後 24-48 小時進行 4AT 篩檢。",
        actionLabel: "查看護腦建議",
        actionTab: "scores"
      });
    }

    // 4. LAST Toxicity
    if (tox.totalPercent >= 100) {
      badges.push({ level: "danger", text: `🧪 局麻藥超標 ${tox.totalPercent}%！`, tab: "toxicity" });
      raiseSeverity(3);
      recommendations.push({
        priority: "danger",
        title: `局部麻醉藥累積毒性達 ${tox.totalPercent}% — 立即停止給藥！`,
        text: "嚴密監測口周麻木、耳鳴、抽搐或心律不整，並立即備妥 20% 脂肪乳劑 (Intralipid) 救援。",
        actionLabel: "進入 LAST 急救",
        actionCrisis: "last"
      });
    } else if (tox.totalPercent >= 70) {
      badges.push({ level: "warn", text: `🧪 局麻毒性警戒 ${tox.totalPercent}%`, tab: "toxicity" });
      raiseSeverity(2);
    }

    // 5. ASRA Anticoagulation active warning
    if (state.asraActiveOnPatient) {
      if (asraBlock.status === "UNSAFE") {
        badges.push({ level: "danger", text: `🩸 ASRA 停藥不足 (${asraDrug.name.split(" ")[0]})`, tab: "asra" });
        raiseSeverity(3);
        recommendations.push({
          priority: "danger",
          title: `ASRA 抗凝血警告：${asraDrug.name}`,
          text: asraBlock.detail,
          actionLabel: "檢視 ASRA 指引",
          actionTab: "asra"
        });
      } else if (asraBlock.status === "CAUTION") {
        badges.push({ level: "warn", text: `🩸 ASRA 抗凝血謹慎 (${asraDrug.name.split(" ")[0]})`, tab: "asra" });
        raiseSeverity(2);
      } else {
        badges.push({ level: "safe", text: `🩸 ASRA 已達安全停藥窗`, tab: "asra" });
      }
    }

    // 6. STOP-Bang / Apfel / RCRI
    if (stopBang.score >= 5 || (stopBang.score >= 3 && (state.stopBangAnswers[4] || state.stopBangAnswers[6] || state.stopBangAnswers[7]))) {
      badges.push({ level: "danger", text: `😴 OSA 高危 (${stopBang.score}/8)`, tab: "scores" });
      raiseSeverity(3);
      recommendations.push({
        priority: "danger",
        title: `STOP-Bang ${stopBang.score}/8 — 重度睡眠呼吸中止症高危`,
        text: "備妥影像喉頭鏡；拔管須完全清醒與肌鬆逆轉 (Sugammadex)；肩部手術切忌造成膈神經麻痺之斜角肌間阻斷，術後慎用高劑量鴉片類。",
        actionLabel: "查看量表",
        actionTab: "scores"
      });
    }

    if (rcri.score >= 2) {
      badges.push({ level: rcri.score >= 3 ? "danger" : "warn", text: `🫀 RCRI ${rcri.score}/6 (${rcri.cardiacEventRisk.split(" ")[0]})`, tab: "scores" });
      raiseSeverity(rcri.score >= 3 ? 3 : 2);
      recommendations.push({
        priority: rcri.score >= 3 ? "danger" : "warn",
        title: `RCRI 心血管風險 ${rcri.score}/6 (${rcri.cardiacEventRisk})`,
        text: rcri.recommendation,
        actionLabel: "升壓幫浦準備",
        actionTab: "infusion"
      });
    }

    if (apfel.score >= 3) {
      badges.push({ level: "warn", text: `🤢 PONV 高危 (${apfel.riskPercent}%)`, tab: "scores" });
      raiseSeverity(2);
      recommendations.push({
        priority: "warn",
        title: `Apfel ${apfel.score}/4 (PONV 風險 ${apfel.riskPercent}%)`,
        text: "建議採 Propofol TIVA 全靜脈麻醉（避免吸入性氣體）＋ 2-3 種不同機轉預防性止吐藥 (Dexamethasone + 5-HT3 拮抗劑) ＋ 區域阻斷減嗎啡。",
        actionLabel: "設定 Propofol TIVA",
        actionInfusion: "propofol"
      });
    }

    if (badges.length === 0) {
      badges.push({ level: "safe", text: "✅ 常規低風險狀態 (無重大紅旗警示)", tab: "scores" });
      recommendations.push({
        priority: "safe",
        title: "目前病患無高危警示項目",
        text: "可至「📊 術前評估量表」勾選 POD 譫妄／Apfel／STOP-Bang／RCRI，或至「💉 阻斷與止痛」規劃術式神經阻斷，副駕駛將自動串聯個人化麻醉計畫。",
        actionLabel: "前往術前評估",
        actionTab: "scores"
      });
    }

    const overallSeverity = severityRank >= 3 ? "danger" : (severityRank === 2 ? "warn" : "safe");

    return {
      overallSeverity,
      badges,
      recommendations,
      dosing,
      pod,
      fourAt,
      apfel,
      stopBang,
      rcri,
      tox,
      proc,
      asraDrug,
      asraBlock
    };
  }

  static generateSmartSbar(state) {
    const analysis = this.analyze(state);
    const { dosing, pod, fourAt, apfel, stopBang, rcri, tox, proc, asraDrug, asraBlock } = analysis;
    const p = state.patient;
    const drugs = InfusionEngine.getDrugs();
    const infDrug = drugs[state.infusionDrugId];
    const infRate = infDrug
      ? InfusionEngine.doseToRate(state.infusionDrugId, state.infusionPresetIdx, state.infusionTargetDose, p.weightKg)
      : 0;

    const cpnb = MmaEngine.calculateCpnbSafety({
      agentId: state.mmaAgentId,
      concPercent: state.mmaConcPercent,
      bolusMl: state.mmaBolusMl,
      rateMlHr: state.mmaRateMlHr,
      weightKg: p.weightKg,
      ageYears: p.ageYears,
      highRisk: state.toxicityHighRisk
    });

    const ibwTag = p.ageYears < 18 ? "兒科 Traub-Kichen" : "成人 Devine";
    const ageTag = p.ageYears < 12 ? "小兒" : (dosing.isGeriatric ? "高齡護腦" : "成人");

    const riskTags = [];
    if (pod.level !== "LOW") riskTags.push(`術後譫妄 POD ${pod.level === "HIGH" ? "高風險" : "中風險"} (${pod.score}分)`);
    if (apfel.score >= 2) riskTags.push(`PONV Apfel ${apfel.score}/4 (${apfel.riskPercent}%)`);
    if (stopBang.score >= 3) riskTags.push(`OSA STOP-Bang ${stopBang.score}/8`);
    if (rcri.score >= 2) riskTags.push(`心血管 RCRI ${rcri.score}/6`);
    if (state.asraActiveOnPatient) riskTags.push(`抗凝血 ${asraDrug.name.split(" ")[0]} (停藥 ${state.asraHoursSinceLastDose}h, CrCl ${state.asraCrCl})`);

    const recLines = [];
    if (pod.level === "HIGH" || pod.level === "MODERATE") {
      recLines.push(`• 【護腦防譫妄】維持 BIS 40-60 與血壓平穩；嚴避 BZD/Atropine/Meperidine；恢復室盡早歸還眼鏡助聽器，術後 48h 內追蹤 4AT。`);
    }
    recLines.push(`• 【多模式止痛/神經阻斷】規劃 ${proc.primaryBlock} (${cpnb.agent.id} ${cpnb.concPercent}% Bolus ${cpnb.bolusMl}mL + 幫浦 ${cpnb.rateMlHr} mL/hr)，減少嗎啡並留意肌力保留。`);
    if (apfel.score >= 3) {
      recLines.push(`• 【PONV 預防】優先 TIVA (Propofol) 並給予 2-3 種止吐劑。`);
    }
    if (state.asraActiveOnPatient && asraBlock.status === "UNSAFE") {
      recLines.push(`• 【ASRA 血腫警告】${asraBlock.title}，禁止深部阻斷或神經軸置管！`);
    }
    recLines.push(`• 【肌鬆與拔管】依 IBW 調整肌鬆；拔管前確認 TOF > 0.9（高齡優先 Sugammadex 或 Glycopyrrolate 逆轉）。`);

    const nowStr = new Date().toLocaleString("zh-TW", { hour12: false });

    return [
      `【AnesPilot 麻醉副駕駛 — 智慧 SBAR / APS 交班單】 (${nowStr})`,
      `※ 本單據已去識別化，請勿填入病患姓名或病歷號`,
      ``,
      `■ S - Situation (手術情境)`,
      `• 參考術式：${proc.name}`,
      `• 照護重點：${ageTag}模式${pod.level === "HIGH" ? " / 啟動術後譫妄高風險護腦防護" : ""}`,
      ``,
      `■ B - Background (病患基準與風險總評)`,
      `• 基本參數：${p.ageYears} 歲 (${p.isFemale ? "女" : "男"})｜實重 ${p.weightKg} kg｜身高 ${p.heightCm} cm｜BMI ${dosing.bmi || "--"}｜IBW ${dosing.ibw || "--"} kg (${ibwTag})`,
      `• 風險標籤：${riskTags.length > 0 ? riskTags.join("；") : "常規低風險（無額外勾選高危因子）"}`,
      ``,
      `■ A - Assessment (目前通氣、藥量與監測數據)`,
      `• 保護性潮氣量 (6-8 mL/kg IBW)：${dosing.ventilator.tvLow} - ${dosing.ventilator.tvHigh} mL｜建議氣管內管 ID：${dosing.airway.ettCuffed} mm (深度 ${dosing.airway.ettDepth} cm)`,
      `• 年齡校正 1.0 MAC：Sevoflurane ${dosing.mac.sevoflurane}% ｜ Desflurane ${dosing.mac.desflurane}%${dosing.mac.reductionPct > 0 ? ` (較40歲降 ${dosing.mac.reductionPct}%)` : ""}`,
      `• 局麻藥累積毒性指數 (LAST)：${tox.totalPercent}% (${tox.status === "TOXIC" ? "⚠️ 超標警戒" : (tox.status === "CAUTION" ? "接近警戒" : "安全範圍")})`,
      `• 輸注幫浦設定：${infDrug ? `${infDrug.name.split(" ")[0]} ${state.infusionTargetDose} ${infDrug.unit} → ${infRate} mL/hr` : "未啟用"}`,
      fourAt.score > 0 ? `• 術後 4AT 譫妄快篩：${fourAt.score} 分 (${fourAt.status === "DELIRIUM" ? "🚨 高度疑似急性譫妄" : "疑似認知異常"})` : null,
      ``,
      `■ R - Recommendation (交班與術後 48h 照護建議)`,
      ...recLines
    ].filter(Boolean).join("\n");
  }

  static generateFamilyPreopCard(state) {
    const p = state.patient;
    const proc = MmaEngine.getProcedure(state.mmaProcedureId);
    return [
      `【高齡手術與麻醉前 安心溝通提醒卡】`,
      `（供門診評估時協助病患與家屬主動向麻醉團隊確認）`,
      ``,
      `1. 請主動告知麻醉醫師的關鍵病史：`,
      `   □ 過去手術後是否曾發生「譫妄」（日夜顛倒、認不得家人、胡言亂語或情緒躁動）`,
      `   □ 過去麻醉後是否有嚴重噁心嘔吐、困難插管或藥物過敏史`,
      `   □ 目前是否有高血壓、心臟病、糖尿病、慢性腎臟病、睡眠呼吸中止症或失智/記憶退化`,
      `   □ 正在服用的抗凝血藥／抗血小板藥（如保栓通、艾必克凝、拜瑞妥等）與安眠鎮靜藥`,
      ``,
      `2. 預防術後譫妄與加速康復（ERAS），可與醫師討論：`,
      `   • 針對「${proc.name}」，是否適合採「多模式止痛＋超音波神經阻斷導管 (${proc.primaryBlock.split(" ")[0]})」減少嗎啡使用並保留肌力提早下床？`,
      `   • 高齡 (${p.ageYears}歲) 是否建議搭配腦波麻醉深度監測 (BIS) 精準調整麻醉深淺？`,
      ``,
      `3. 手術當天與恢復室家屬小叮嚀：`,
      `   • 請備妥長輩日常配戴的「眼鏡、助聽器、假牙」，於術後清醒第一時間協助戴上，能大幅減少長輩的恐慌與混亂！`,
      `   • 術後 48 小時內保持白天光線充足、夜間安靜好睡，並留意疼痛與排尿狀況。`,
      ``,
      `※ 醫療諮詢工具參考：AnesPilot 麻醉副駕駛（實際方案由主治麻醉醫師依現場評估決定）`
    ].join("\n");
  }
}
