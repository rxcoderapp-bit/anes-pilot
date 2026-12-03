/**
 * AnesPilot - Pre-op & Perioperative Risk Scores Engine
 * POD (Postoperative Delirium), 4AT Bedside Delirium Screener (CC BY 4.0),
 * Perioperative OSA Airway Risk Quick Screen (ASA-based original checklist),
 * Apfel (PONV), RCRI (Lee's Cardiac Risk Index)
 */

export const OSA_RISK_ITEMS = [
  { id: "anatomy", label: "體型或上呼吸道解剖特徵（BMI ≥ 35 kg/m²、粗短頸、小下巴／後縮下巴或扁桃腺肥大）", weight: 2, domain: "解剖因子" },
  { id: "symptoms", label: "典型睡眠呼吸症狀（嚴重習慣性打鼾、曾被目睹呼吸暫停或白天明顯嗜睡疲勞）", weight: 2, domain: "臨床症狀" },
  { id: "diagnosed", label: "已確診阻塞性睡眠呼吸中止症（OSA，含使用 CPAP 者）或合併難治性高血壓", weight: 3, domain: "既有診斷" },
  { id: "opioidAirway", label: "預計採全身麻醉／上呼吸道手術，或術後預期需系統性類鴉片藥物止痛", weight: 1, domain: "麻醉術式" }
];

export const POD_RISK_FACTORS = [
  { id: "historyDelirium", label: "曾有術後譫妄 (POD) 或麻醉後意識混亂病史", points: 3, tag: "最強預測因子" },
  { id: "cognitiveImpairment", label: "既有認知退化 / 失智症 / 憂鬱症病史", points: 2, tag: "腦部儲備下降" },
  { id: "highRiskSurgery", label: "高風險手術 (關節置換/重大骨科、心胸、腹部重大、急診)", points: 2, tag: "強烈發炎反應" },
  { id: "comorbidity", label: "多重共病 (ASA ≥ III、CKD 慢性腎病、心衰竭、糖尿病、中風史)", points: 1, tag: "系統性共病" },
  { id: "sensoryImpairment", label: "視力或聽力缺損 (術後未即時配戴眼鏡／助聽器)", points: 1, tag: "定向感缺損" },
  { id: "painSleepInfection", label: "術前劇烈疼痛、嚴重失眠、脫水、電解質失衡或感染", points: 1, tag: "可逆誘發因子" },
  { id: "beersPolypharmacy", label: "長期服用高危中樞藥物 (安眠鎮靜 BZD、抗膽鹼藥、鴉片類)", points: 1, tag: "Beers 藥理風險" },
  { id: "frailty", label: "高齡衰弱症 (Frailty) 或日常活動功能受限 / 營養不良", points: 1, tag: "生理儲備低" }
];

export class ScoresEngine {
  // Postoperative Delirium (POD) Pre-op Risk Stratification
  // Based on ASA Brain Health Initiative, ESAIC 2024 Guidelines & Marcantonio Prediction Model
  static calculatePodRisk(factorsObj = {}, ageYears = 35) {
    let agePoints = 0;
    let ageLabel = "未滿 65 歲 (+0 分)";
    if (ageYears >= 75) {
      agePoints = 2;
      ageLabel = `超高齡 ${ageYears} 歲 (≥75歲，自動 +2 分)`;
    } else if (ageYears >= 65) {
      agePoints = 1;
      ageLabel = `高齡 ${ageYears} 歲 (65-74歲，自動 +1 分)`;
    }

    let factorPoints = 0;
    const activeFactors = [];
    POD_RISK_FACTORS.forEach(f => {
      if (factorsObj[f.id]) {
        factorPoints += f.points;
        activeFactors.push(f.label);
      }
    });

    const score = agePoints + factorPoints;
    const hasHistory = Boolean(factorsObj.historyDelirium);

    let level = "LOW";
    let riskLevel = "低度譫妄風險 (Low POD Risk, < 10%)";
    let badgeClass = "text-emerald-400 border-emerald-500/30 bg-emerald-950/30";
    let glowClass = "";
    let summary = "維持常規生理穩定、控制疼痛與體溫，避免不必要之長效鎮靜劑。";
    let bundle = [
      "維持正常血壓、血氧與體溫，落實基本多模式止痛 (MMA)。",
      "術後及早移除不必要管路、恢復進食與正常日夜作息。"
    ];

    if (score >= 6 || (hasHistory && ageYears >= 65)) {
      level = "HIGH";
      riskLevel = "🚨 高度術後譫妄風險 (High POD Risk, 35% - 60%)";
      badgeClass = "text-rose-300 border-rose-500/60 bg-rose-950/50";
      glowClass = "card-toxic-glow";
      summary = "強烈建議啟動「全方位護腦麻醉包 (Brain-Protective Bundle)」與術後 48 小時 4AT 密集追蹤！";
      bundle = [
        "【腦波深度監測】建議使用 BIS / SedLine 維持麻醉深度 40-60，嚴防過深麻醉與爆發抑制 (Burst Suppression)。",
        "【減嗎啡多模式止痛】強烈建議搭配超音波導引周邊神經阻斷導管 (CPNB，如保留肌力之內收肌管阻斷 ACB) + 非類鴉片 MMA，大幅減少嗎啡用量。",
        "【AGS Beers 藥物避雷】嚴禁常規給予 Midazolam/BZD、Scopolamine、Atropine、Meperidine 與第一代抗組織胺；肌鬆逆轉優先 Sugammadex 或 Neostigmine + Glycopyrrolate。",
        "【護腦鎮靜輔助】可評估術中/術後低劑量 Dexmedetomidine (Precedex 0.2-0.5 mcg/kg/hr) 降低術後譫妄與躁動。",
        "【血壓與環境照護】維持 MAP ≥ 65 mmHg（不低於基線 20%）；於恢復室第一時間歸還眼鏡／助聽器、維持日夜光線並安排 48 小時 4AT 追蹤。"
      ];
    } else if (score >= 3) {
      level = "MODERATE";
      riskLevel = "⚠️ 中度術後譫妄風險 (Moderate POD Risk, 15% - 30%)";
      badgeClass = "text-amber-300 border-amber-500/50 bg-amber-950/40";
      glowClass = "card-caution-glow";
      summary = "具顯著譫妄誘發因子，建議採用減嗎啡多模式止痛、避免 BZD/抗膽鹼藥物並監測麻醉深度。";
      bundle = [
        "【麻醉深度與血壓】依年齡調整 MAC（高齡減少揮發性氣體濃度）並考慮 BIS 監測，維持 MAP 平穩。",
        "【多模式止痛 (MMA)】優先搭配周邊神經阻斷 (PNB) 與 Acetaminophen / COX-2，減少系統性類鴉片劑量。",
        "【避開致譫妄藥物】避免術前常規給與 Midazolam，肌鬆逆轉以 Glycopyrrolate 或 Sugammadex 取代 Atropine。",
        "【PACU 早期篩檢】術後於恢復室與病房 24-48 小時內使用 4AT 快速篩檢。"
      ];
    }

    return {
      score,
      maxScore: 14,
      agePoints,
      ageLabel,
      level,
      isHighRisk: level === "HIGH",
      riskLevel,
      badgeClass,
      glowClass,
      summary,
      bundle,
      activeFactors
    };
  }

  // 4AT Rapid Bedside Delirium Screener (MacLullich / NICE & ESAIC Recommended, < 2 mins)
  static calculate4AT(alertness = 0, amt4 = 0, attention = 0, acuteChange = 0) {
    const score = Number(alertness) + Number(amt4) + Number(attention) + Number(acuteChange);

    let status = "NORMAL";
    let verdict = "✅ 0 分：目前無明顯急性譫妄或重度認知障礙";
    let badgeClass = "text-emerald-400 border-emerald-500/30 bg-emerald-950/30";
    let recommendation = "若屬高風險病患，仍建議於術後 48 小時內每班複評並落實非藥物護腦照護。";

    if (score >= 4) {
      status = "DELIRIUM";
      verdict = `🚨 ${score} 分 (≥4)：高度疑似急性術後譫妄 (Possible Delirium +/- Cognitive Impairment)`;
      badgeClass = "text-rose-300 border-rose-500/60 bg-rose-950/50";
      recommendation = "立即排查可逆誘因【PINCH-ME】：P-劇烈疼痛 (Pain)｜I-感染 (Infection)｜N-營養/低血糖｜C-便秘/尿滯留｜H-低血氧/低血壓 (Hypoxia/Hypotension)｜M-致譫妄藥物 (Opioids/BZD/Anticholinergics)｜E-電解質失衡。首選非藥物安撫，僅在嚴重自傷風險時考慮極低劑量抗精神病藥或 Dexmedetomidine。";
    } else if (score >= 1) {
      status = "COGNITIVE";
      verdict = `⚠️ ${score} 分 (1-3)：疑似認知功能障礙 (Possible Cognitive Impairment)`;
      badgeClass = "text-amber-300 border-amber-500/50 bg-amber-950/40";
      recommendation = "目前未達譫妄診斷門檻，但屬未來 48 小時惡化高危險群！請確認疼痛控制、血氧、眼鏡助聽器配戴，並於 4-8 小時後複檢 4AT。";
    }

    return { score, status, verdict, badgeClass, recommendation };
  }

  // Perioperative OSA Airway Risk Quick Screen (Original ASA-guideline-inspired checklist)
  // Does not reproduce any proprietary questionnaire; links to official validated tools externally.
  static calculateOsaRisk(answersObj = {}, bmi = null) {
    // Auto-flag anatomy if BMI >= 35 is detected unless manually toggled
    const activeAnatomy = Boolean(answersObj.anatomy || (bmi && bmi >= 35));
    const activeSymptoms = Boolean(answersObj.symptoms);
    const activeDiagnosed = Boolean(answersObj.diagnosed);
    const activeOpioidAirway = Boolean(answersObj.opioidAirway);

    let score = 0;
    if (activeAnatomy) score += 2;
    if (activeSymptoms) score += 2;
    if (activeDiagnosed) score += 3;
    if (activeOpioidAirway) score += 1;

    let level = "LOW";
    let riskLevel = "低度圍術期 OSA 呼吸道風險 (Low Risk)";
    let badgeClass = "text-emerald-400 border-emerald-500/30 bg-emerald-950/30";
    let recommendation = "常規呼吸道處置與標準術後血氧監測。";

    if (activeDiagnosed || score >= 4) {
      level = "HIGH";
      riskLevel = "🚨 高度圍術期 OSA 與呼吸抑制風險 (High Risk)";
      badgeClass = "text-rose-400 border-rose-500/50 bg-rose-950/40";
      recommendation = "🚨 術中易發生困難面罩通氣／插管！請備妥影像喉頭鏡與墊高體位 (Ramping)；優先採區域神經阻斷減少系統性類鴉片；拔管務必完全清醒且確認肌鬆完全逆轉 (TOF > 0.9)；術後建議持續血氧監測與儘早恢復 CPAP。";
    } else if (score >= 2) {
      level = "MODERATE";
      riskLevel = "⚠️ 中度圍術期 OSA 風險 (Moderate Risk)";
      badgeClass = "text-amber-400 border-amber-500/40 bg-amber-950/30";
      recommendation = "⚠️ 警惕潛在睡眠呼吸中止風險，誘導時備妥口咽導氣管與影像喉頭鏡，術後審慎滴定鎮靜與鴉片類藥物並延長恢復室血氧觀察。";
    }

    return {
      score,
      maxScore: 8,
      level,
      isHighRisk: level === "HIGH",
      riskLevel,
      badgeClass,
      recommendation,
      autoBmiFlag: Boolean(bmi && bmi >= 35)
    };
  }

  // Apfel Score for Postoperative Nausea & Vomiting (PONV)
  static calculateApfel(female, nonSmoker, historyPonvOrMotion, postopOpioids) {
    const factors = [female, nonSmoker, historyPonvOrMotion, postopOpioids];
    const score = factors.filter(Boolean).length;

    const riskPercentages = [10, 21, 39, 61, 79];
    const riskPercent = riskPercentages[score];

    let strategy = "";
    let badgeClass = "text-emerald-400 border-emerald-500/30 bg-emerald-950/30";

    if (score === 0 || score === 1) {
      strategy = "低風險（~10-21%）：一般常規處置，無需預防性併用多種止吐劑，可視情況給予單一藥物 (如 Dexamethasone 4-8 mg)。";
    } else if (score === 2) {
      badgeClass = "text-amber-400 border-amber-500/40 bg-amber-950/30";
      strategy = "中度風險（~39%）：建議給予 2 種不同機轉之止吐藥（如誘導時 Dexamethasone 4-8 mg + 關傷口時 Ondansetron 4 mg 或 Granisetron 1 mg）。";
    } else {
      badgeClass = "text-rose-400 border-rose-500/50 bg-rose-950/40";
      strategy = "高度風險（~61-79%）：強烈建議採用多模式 PONV 預防組合：\n1. 優先考慮全靜脈麻醉 (TIVA with Propofol)，避免使用吸入性氣體與 N2O。\n2. 給予 2-3 種止吐劑 (Dexamethasone + 5-HT3 antagonist + Droperidol 0.625mg)。\n3. 考慮局部神經阻滯減少術後鴉片類藥物用量，充分給予靜脈輸液。";
    }

    return { score, riskPercent, strategy, badgeClass };
  }

  // Revised Cardiac Risk Index (RCRI / Lee's Criteria)
  static calculateRcri(criteria) {
    // 6 criteria:
    // 1. High-risk surgery (intraperitoneal, intrathoracic, suprainguinal vascular)
    // 2. History of ischemic heart disease (MI, angina, CABG/PCI)
    // 3. History of congestive heart failure
    // 4. History of cerebrovascular disease (TIA, stroke)
    // 5. Preoperative insulin therapy for diabetes
    // 6. Preoperative serum creatinine > 2.0 mg/dL (177 umol/L)
    const score = criteria.filter(Boolean).length;

    let cardiacEventRisk = "3.9% (Class I)";
    let badgeClass = "text-emerald-400 border-emerald-500/30 bg-emerald-950/30";
    let recommendation = "心血管併發症風險低，常規監測。";

    if (score === 1) {
      cardiacEventRisk = "6.0% (Class II)";
      badgeClass = "text-emerald-300 border-emerald-500/30 bg-emerald-950/30";
      recommendation = "輕度心血管風險，維持術中血壓平穩，避免心搏過速與低血壓。";
    } else if (score === 2) {
      cardiacEventRisk = "10.1% (Class III)";
      badgeClass = "text-amber-400 border-amber-500/40 bg-amber-950/30";
      recommendation = "⚠️ 中度心血管風險，術中建議建立動脈導管 (A-line) 即時血壓監測，備好升壓劑。";
    } else if (score >= 3) {
      cardiacEventRisk = "15.0% 以上 (Class IV)";
      badgeClass = "text-rose-400 border-rose-500/50 bg-rose-950/40";
      recommendation = "🚨 高度心血管風險！應詳細評估心臟功能（心電圖、心臟超音波 Echo），考慮進階血行動態監測 (A-line, FloTrac, TEE)，術後安排加護病房 (ICU) 照護。";
    }

    return { score, cardiacEventRisk, recommendation, badgeClass };
  }
}
