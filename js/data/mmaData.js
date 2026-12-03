/**
 * AnesPilot - Ultrasound Peripheral Nerve Block (PNB/CPNB) & Multimodal Analgesia (MMA) Engine
 * References: NYSORA Regional Anesthesia, ASRA Coagulation Guidelines (5e), PROSPECT / ERAS Guidelines
 */

export const MMA_PROCEDURES = [
  {
    id: "tka",
    name: "人工膝關節置換術 (TKA)",
    shortName: "🦵 膝關節 TKA",
    badge: "保留肌力首選",
    primaryBlock: "內收肌管持續導管 (Adductor Canal Block CPNB) + IPACK Block",
    alternativeBlock: "單次 ACB + 關節周圍局部浸潤止痛 (LIA)",
    motorSparing: true,
    motorNote: "✅ 高度保留股四頭肌肌力 (Motor-Sparing)，可於術後當日下床復健，大幅降低跌倒風險並顯著減少嗎啡與術後譫妄（優於傳統股神經阻斷 FNB）。",
    asraRisk: "compressible",
    asraRiskLabel: "低度出血風險（淺表可壓迫區域）",
    defaultAgentId: "ropivacaine",
    defaultConc: 0.2,
    defaultBolusMl: 20,
    defaultRateMlHr: 6,
    cpnbNote: "內收肌管中段置管（隱神經旁），常規給藥 0.2% Ropivacaine 5-8 mL/hr 或程控間歇推注 (PIB 6-8 mL q1h)。合併外科關節周圍浸潤 (LIA) 時務必併入 LAST 毒性總量檢核！",
    reference: "PROSPECT TKA Guidelines / NYSORA / ASRA 5th Ed"
  },
  {
    id: "shoulder",
    name: "肩關節手術 (旋轉肌袖修補 / 人工肩關節)",
    shortName: "💪 肩關節手術",
    badge: "膈神經注意",
    primaryBlock: "斜角肌間臂神經叢導管 (Interscalene Block CPNB)",
    alternativeBlock: "肩胛上神經 + 腋神經阻斷 (Suprascapular + Axillary，保留膈神經功能)",
    motorSparing: false,
    motorNote: "⚠️ 傳統斜角肌間阻斷近 100% 造成同側膈神經麻痺 (肺活量降 25-30%)！重度 COPD、嚴重 OSA 或高齡肺儲備差者，應改採「肩胛上 + 腋神經」保留呼吸功能。",
    asraRisk: "intermediate",
    asraRiskLabel: "中度出血風險（鄰近頸部大血管，宜比照深部謹慎評估）",
    defaultAgentId: "ropivacaine",
    defaultConc: 0.2,
    defaultBolusMl: 15,
    defaultRateMlHr: 5,
    cpnbNote: "低容積 (10-15 mL) 搭配 0.2% Ropivacaine 4-6 mL/hr 可降低橫膈麻痺程度與反彈性疼痛 (Rebound pain)；建議術前或拔管前先銜接口服多模式止痛。",
    reference: "PROSPECT Rotator Cuff / NYSORA / ASRA 5th Ed"
  },
  {
    id: "hip",
    name: "髖關節手術 (人工髖關節 THA / 高齡股骨頸骨折)",
    shortName: "🦴 髖關節/股骨骨折",
    badge: "高齡防譫妄關鍵",
    primaryBlock: "PENG Block (關節囊周圍神經群阻斷) 或 髂筋膜間隙阻斷 (Supra-inguinal FICB)",
    alternativeBlock: "腰叢阻斷 (Lumbar Plexus，屬深部高出血風險)",
    motorSparing: true,
    motorNote: "✅ PENG Block 專攻前關節囊感覺神經分支，幾乎完全保留股四頭肌肌力！高齡股骨頸骨折於術前擺位即施行 PENG/FICB，實證可顯著降低術後譫妄發生率。",
    asraRisk: "deep",
    asraRiskLabel: "中～高度出血風險（PENG/髂腰肌深部，需嚴格檢核 ASRA 抗凝血停藥窗）",
    defaultAgentId: "ropivacaine",
    defaultConc: 0.2,
    defaultBolusMl: 20,
    defaultRateMlHr: 6,
    cpnbNote: "PENG 單次建議 0.2%-0.375% Ropivacaine 15-20 mL（切勿過量外溢至股神經導致肌無力）；若採 Supra-inguinal FICB 導管，注意總容積 30-40 mL 易逼近高齡低體重 LAST 安全上限。",
    reference: "PROSPECT THA / NYSORA / ESAIC POD Guidelines"
  },
  {
    id: "thoracic",
    name: "胸腔 / 乳房大手術 (VATS / 開胸 / 乳房切除)",
    shortName: "🫁 胸腔/乳房手術",
    badge: "深部/筋膜阻斷",
    primaryBlock: "豎脊肌平面導管 (ESP Block CPNB) 或 胸椎旁阻斷 (PVB) / PECS II",
    alternativeBlock: "胸段硬脊膜外導管 (Thoracic Epidural, TEA) 或 肋間神經阻斷",
    motorSparing: true,
    motorNote: "✅ 不影響四肢肌力，能顯著改善深呼吸、有效咳嗽排痰並降低術後肺炎與慢性開胸痛風險。",
    asraRisk: "deep",
    asraRiskLabel: "高度出血風險（PVB / TEA 屬深部不可壓迫區，必須完全符合 ASRA 停藥窗；ESP 屬中度）",
    defaultAgentId: "ropivacaine",
    defaultConc: 0.2,
    defaultBolusMl: 20,
    defaultRateMlHr: 7,
    cpnbNote: "ESP 導管安全性高且遠離脊髓與肋膜；若置放 PVB 或胸段硬脊膜外導管，置管與拔管皆須嚴格遵守 ASRA 抗凝血停藥與重啟時間。",
    reference: "PROSPECT VATS & Breast / ASRA 5th Ed"
  },
  {
    id: "abdominal",
    name: "腹部大手術 (結直腸 / 肝膽 / 婦科開腹或微創)",
    shortName: "🩺 腹部大手術",
    badge: "ERAS 核心",
    primaryBlock: "雙側腹橫肌平面阻斷 (TAP / Rectus Sheath) 或 腰方肌阻斷 (QLB)",
    alternativeBlock: "胸段硬脊膜外導管 (TEA，大型開腹首選) 或 靜脈 Lidocaine 輔助",
    motorSparing: true,
    motorNote: "✅ 保留下肢肌力（注意前位 QLB 偶爾會擴散至腰叢造成短暫股四頭肌無力），大幅減少術後腸阻塞 (Ileus) 與嗎啡用量。",
    asraRisk: "compressible",
    asraRiskLabel: "淺表可壓迫 (TAP/腹直肌鞘低風險；但深部 QLB / TEA 屬高風險需嚴查 ASRA)",
    defaultAgentId: "ropivacaine",
    defaultConc: 0.2,
    defaultBolusMl: 30,
    defaultRateMlHr: 6,
    cpnbNote: "雙側筋膜平面阻斷（如雙側 TAP 共 30-40 mL）屬高血管吸收區！體重低於 60 kg 或高齡病患務必使用 0.2% 稀釋濃度並送入 LAST 儀表板檢核累積毒性。",
    reference: "ERAS Colorectal & Gynecologic Guidelines / NYSORA"
  },
  {
    id: "foot_ankle",
    name: "足踝 / 小腿骨科手術",
    shortName: "🦶 足踝/小腿手術",
    badge: "可壓迫周邊",
    primaryBlock: "膕窩坐骨神經導管 (Popliteal Sciatic CPNB) + 隱神經阻斷 (Saphenous)",
    alternativeBlock: "踝部神經阻斷 (Ankle Block，完全保留小腿肌力)",
    motorSparing: false,
    motorNote: "⚠️ 膕窩坐骨阻斷會導致垂足 (Foot drop)，下床務必使用助行器並防壓瘡；單純前足手術可改採 Ankle Block 以保留行走能力。",
    asraRisk: "compressible",
    asraRiskLabel: "低度出血風險（周邊可壓迫區域）",
    defaultAgentId: "ropivacaine",
    defaultConc: 0.2,
    defaultBolusMl: 20,
    defaultRateMlHr: 5,
    cpnbNote: "建議導管置於坐骨神經分叉處正上方，0.2% Ropivacaine 4-6 mL/hr 可提供長達 48-72 小時穩定止痛並顯著減輕反彈痛。",
    reference: "NYSORA Regional Anesthesia / ASRA 5th Ed"
  }
];

export const CPNB_AGENTS = {
  ropivacaine: {
    id: "ropivacaine",
    name: "Ropivacaine (羅哌卡因 - CPNB 首選，心毒性較低)",
    maxBolusMgKg: 3.0,
    maxBolusCeilingMg: 225,
    maxHourlyMgKg: 0.4,
    maxHourlyCeilingMg: 28,
    concs: [0.2, 0.25, 0.375, 0.5]
  },
  bupivacaine_plain: {
    id: "bupivacaine_plain",
    name: "Bupivacaine (麻佳因 - 慎防心毒性與運動阻斷)",
    maxBolusMgKg: 2.0,
    maxBolusCeilingMg: 175,
    maxHourlyMgKg: 0.25,
    maxHourlyCeilingMg: 20,
    concs: [0.125, 0.25, 0.5]
  },
  levobupivacaine: {
    id: "levobupivacaine",
    name: "Levobupivacaine (左旋麻佳因)",
    maxBolusMgKg: 2.5,
    maxBolusCeilingMg: 150,
    maxHourlyMgKg: 0.3,
    maxHourlyCeilingMg: 20,
    concs: [0.125, 0.25, 0.5]
  }
};

export class MmaEngine {
  static getProcedure(procId) {
    return MMA_PROCEDURES.find(p => p.id === procId) || MMA_PROCEDURES[0];
  }

  static calculateCpnbSafety({ agentId = "ropivacaine", concPercent = 0.2, bolusMl = 20, rateMlHr = 6, weightKg = 70, ageYears = 40, highRisk = false }) {
    const agent = CPNB_AGENTS[agentId] || CPNB_AGENTS.ropivacaine;
    const isGeriatric = ageYears >= 65;
    const applyReduction = Boolean(highRisk || isGeriatric);
    const riskFactor = applyReduction ? 0.8 : 1.0;

    const mgPerMl = concPercent * 10;
    const bolusMg = Math.round(bolusMl * mgPerMl * 10) / 10;
    const bolusSafeMaxMg = Math.round(Math.min(agent.maxBolusCeilingMg, agent.maxBolusMgKg * weightKg) * riskFactor * 10) / 10;
    const bolusPercent = bolusSafeMaxMg > 0 ? Math.round((bolusMg / bolusSafeMaxMg) * 1000) / 10 : 0;

    const hourlyMg = Math.round(rateMlHr * mgPerMl * 10) / 10;
    const hourlyMgPerKg = weightKg > 0 ? Math.round((hourlyMg / weightKg) * 100) / 100 : 0;
    const hourlySafeMaxMg = Math.round(Math.min(agent.maxHourlyCeilingMg, agent.maxHourlyMgKg * weightKg) * riskFactor * 10) / 10;
    const hourlyPercent = hourlySafeMaxMg > 0 ? Math.round((hourlyMg / hourlySafeMaxMg) * 1000) / 10 : 0;
    const daily24hMg = Math.round(hourlyMg * 24);

    return {
      agent,
      concPercent,
      bolusMl,
      rateMlHr,
      bolusMg,
      bolusSafeMaxMg,
      bolusPercent,
      hourlyMg,
      hourlyMgPerKg,
      hourlySafeMaxMg,
      hourlyPercent,
      daily24hMg,
      applyReduction,
      isGeriatric,
      isBolusUnsafe: bolusPercent >= 100,
      isBolusCaution: bolusPercent >= 70 && bolusPercent < 100,
      isRateUnsafe: hourlyPercent >= 100,
      isRateCaution: hourlyPercent >= 75 && hourlyPercent < 100
    };
  }

  static evaluateAsraForBlock(procedure, asraDrug, hoursSinceLastDose, crCl, isAsraActive) {
    if (!isAsraActive || !asraDrug) {
      return {
        status: "INACTIVE",
        badgeClass: "text-slate-300 border-slate-700 bg-slate-900/60",
        title: "⚪ 目前未標記病患服用抗凝血劑",
        detail: `此術式阻斷屬「${procedure.asraRiskLabel}」。若病患有服用 DOAC / 抗血小板藥物，請點擊右側按鈕至 ASRA 頁面核對停藥時間。`
      };
    }

    const isRenalImpaired = Boolean(asraDrug.crClThreshold && crCl < asraDrug.crClThreshold);
    const requiredWaitHours = isRenalImpaired ? asraDrug.renalWarningWaitHours : asraDrug.standardWaitHours;
    const hoursRemaining = Math.max(0, requiredWaitHours - hoursSinceLastDose);

    if (requiredWaitHours === 0 || hoursRemaining === 0) {
      return {
        status: "SAFE",
        badgeClass: "text-emerald-300 border-emerald-500/50 bg-emerald-950/40",
        title: `✅ ASRA 核對通過 (${asraDrug.name.split(" ")[0]} 已停藥 ${hoursSinceLastDose}h ≥ ${requiredWaitHours}h)`,
        detail: `符合 ${procedure.asraRiskLabel} 之穿刺與置管安全條件。拔除導管前請確認距末次給藥 ≥ ${asraDrug.catheterRemovalWaitHours}h，拔管後 ≥ ${asraDrug.restartAfterRemovalHours}h 方可重啟。`
      };
    }

    if (procedure.asraRisk === "deep") {
      return {
        status: "UNSAFE",
        badgeClass: "text-rose-300 border-rose-500/60 bg-rose-950/50",
        title: `❌ ASRA 深部阻斷禁忌！(${asraDrug.name.split(" ")[0]} 尚缺 ${hoursRemaining} 小時)`,
        detail: `此術式對應阻斷屬深部不可壓迫區，距安全停藥時間 (${requiredWaitHours}h) 尚不足 ${hoursRemaining} 小時！嚴禁施打深部阻斷或硬脊膜外導管，建議改採淺表可壓迫阻斷或靜脈多模式止痛。`
      };
    }

    if (procedure.asraRisk === "intermediate") {
      return {
        status: "CAUTION",
        badgeClass: "text-amber-300 border-amber-500/50 bg-amber-950/40",
        title: `⚠️ ASRA 中度風險警戒 (${asraDrug.name.split(" ")[0]} 尚缺 ${hoursRemaining} 小時)`,
        detail: `此部位鄰近大血管（如斜角肌間），ASRA 建議審慎權衡深部出血風險，避免置放連續導管或改以遠端淺表阻斷替代。`
      };
    }

    return {
      status: "COMPRESSIBLE_OK",
      badgeClass: "text-cyan-300 border-cyan-500/50 bg-cyan-950/40",
      title: `ℹ️ 淺表可壓迫區域 (${asraDrug.name.split(" ")[0]} 未達神經軸停藥窗，尚缺 ${hoursRemaining}h)`,
      detail: `依 ASRA 指引，淺表可壓迫之周邊阻斷（如 ACB/TAP/膕窩）可由經驗醫師於超音波全程直視血管下評估施行；惟連續導管留置期間仍需嚴密觀察血腫。`
    };
  }

  static calculateMmaRegimen(weightKg, ageYears, crCl = 60) {
    const isPed = ageYears < 12;
    const isGeriatric = ageYears >= 65;
    const isLowWeight = weightKg < 50;
    const isRenalImpaired = crCl < 50;

    // 1. IV Acetaminophen
    const acetDose = (isPed || isLowWeight)
      ? `${Math.min(1000, Math.round(weightKg * 15))} mg IV q6h (15 mg/kg)`
      : `1000 mg IV q6h`;
    const acetMax = (isPed || isLowWeight)
      ? `每日上限 ${Math.min(3000, Math.round(weightKg * 60))} mg`
      : (isGeriatric ? "高齡建議每日上限 ≤ 3,000 mg (肝功能差者 ≤ 2,000 mg)" : "每日上限 4,000 mg");

    // 2. IV NSAID / COX-2
    const ketoDose = isPed
      ? `${Math.min(15, Math.round(weightKg * 0.5))} mg IV q6h (0.5 mg/kg)`
      : ((isGeriatric || isLowWeight) ? "15 mg IV q6h (高齡/低體重自動減半，上限 60 mg/day)" : "30 mg IV 單次 (或 15-30 mg q6h)");
    const parecoxibDose = isPed
      ? "小兒不常規使用"
      : ((isGeriatric || isLowWeight) ? "20 mg IV q12h (高齡/低體重減半)" : "40 mg IV 誘導/術末 (後續 20-40 mg q12h)");

    // 3. Dexamethasone (Adjuvant + PONV)
    const dexDose = isPed
      ? `${Math.min(8, Math.round(weightKg * 0.15 * 10) / 10)} mg IV (0.15 mg/kg)`
      : "4 - 8 mg IV 誘導時給予";

    return [
      {
        name: "IV Acetaminophen (乙醯胺酚 / 基礎非鴉片骨架)",
        dose: acetDose,
        status: "safe",
        tag: "🛡️ 護腦首選 / 減嗎啡 20-30%",
        note: `${acetMax}；無抗膽鹼與中樞譫妄風險，不影響血小板與腎功能，為高齡與 ERAS 最安全之基礎止痛藥。`
      },
      {
        name: "Ketorolac / Parecoxib (NSAID / COX-2 抗發炎止痛)",
        dose: isRenalImpaired ? "🚫 CKD 禁忌 / 建議停用" : `Ketorolac: ${ketoDose} ｜ Parecoxib: ${parecoxibDose}`,
        status: isRenalImpaired ? "danger" : (isGeriatric ? "caution" : "safe"),
        tag: isRenalImpaired ? "🚨 eGFR < 50 避免使用" : (isGeriatric ? "👵 高齡自動減半劑量" : "⚡ 強力減嗎啡"),
        note: isRenalImpaired
          ? `目前設定腎功能 CrCl ${crCl} mL/min (< 50)！NSAID/COX-2 易引發急性腎損傷 (AKI) 與高血鉀，強烈建議避開並加強神經阻斷與 Acetaminophen。`
          : "顯著降低手術部位發炎與鴉片需求；活動性消化道潰瘍、心衰竭、腎病變或冠狀動脈繞道術 (CABG) 禁用。"
      },
      {
        name: "Dexamethasone (類固醇佐劑 + PONV 雙效預防)",
        dose: dexDose,
        status: "safe",
        tag: "⏱️ 延長神經阻斷 6-8 小時",
        note: "單次靜脈注射 4-8 mg 同時達成止吐 (Apfel) 與延長周邊神經阻斷 (PNB) 止痛時效；糖尿病患需留意術後血糖監測。"
      },
      {
        name: "Dexmedetomidine (Precedex / 護腦鎮靜止痛輔助)",
        dose: "0.2 - 0.5 mcg/kg/hr (無需高劑量 Loading)",
        status: "safe",
        tag: "🧠 實證降低高齡術後譫妄",
        note: "高選擇性 alpha-2 促效劑，具類生理睡眠鎮靜與止痛輔助效果、無呼吸抑制；高齡請留意緩脈與低血壓，可一鍵至「輸注幫浦」精算流速。",
        jumpToInfusion: "dexmedetomidine"
      }
    ];
  }
}
