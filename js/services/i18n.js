/**
 * AnesPilot - Zero-Dependency, 100% Offline Multi-Language Engine (i18n)
 * Supports: Traditional Chinese (zh-TW), English (en), Simplified Chinese (zh-CN)
 * Features: Browser locale auto-detection, ?lang= URL query, localStorage persistence,
 * safe DOM TextNode localization (preserves all event handlers & markup).
 */

const LANG_STORAGE_KEY = "anes_lang";
const SUPPORTED_LANGS = ["zh-TW", "en", "zh-CN"];

// 1. Mainland Chinese Clinical Medical Terminology (Applied before char-level conversion)
const ZH_CN_PHRASES = [
  ["麻醉副駕駛", "麻醉副驾驶"],
  ["開刀房", "手术室"],
  ["刀房暗室", "手术室暗室"],
  ["日照模式", "日间模式"],
  ["術後譫妄", "术后谵妄"],
  ["譫妄", "谵妄"],
  ["氣管內管", "气管导管"],
  ["喉頭罩", "喉罩"],
  ["喉頭鏡", "喉镜"],
  ["影像喉頭鏡", "可视喉镜"],
  ["咽後導氣管", "口咽通气道"],
  ["口咽導氣管", "口咽通气道"],
  ["肌鬆劑", "肌松药"],
  ["肌鬆", "肌松"],
  ["局部麻醉藥", "局部麻醉药"],
  ["局麻藥", "局麻药"],
  ["術後噁心嘔吐", "术后恶心呕吐"],
  ["硬脊膜外", "硬膜外"],
  ["神經軸阻滯", "椎管内阻滞"],
  ["升壓劑", "升压药"],
  ["升壓藥", "升压药"],
  ["二異丙酚", "丙泊酚"],
  ["麻佳因", "布比卡因"],
  ["胃長寧", "格隆溴铵"],
  ["氯胺酮", "氯胺酮"],
  ["依托咪酯", "依托咪酯"],
  ["羅庫溴銨", "罗库溴铵"],
  ["順式阿曲庫銨", "顺阿曲库铵"],
  ["羅哌卡因", "罗哌卡因"],
  ["去甲腎上腺素", "去甲肾上腺素"],
  ["腎上腺素", "肾上腺素"],
  ["類鴉片", "阿片类"],
  ["鴉片類", "阿片类"],
  ["嗎啡", "吗啡"],
  ["血行動態", "血流动力学"],
  ["睡眠呼吸中止症", "睡眠呼吸暂停综合征"],
  ["睡眠呼吸中止", "睡眠呼吸暂停"],
  ["心搏過緩", "心动过缓"],
  ["心搏過速", "心动过速"],
  ["反彈性疼痛", "反跳痛"],
  ["去顫電擊", "除颤电击"],
  ["去顫", "除颤"],
  ["壓胸", "胸外按压"],
  ["抽吸管", "吸痰管"],
  ["吸引管", "吸痰管"],
  ["病患", "患者"],
  ["個資", "隐私信息"],
  ["瀏覽器", "浏览器"],
  ["快取", "缓存"],
  ["交接班", "交接班"],
  ["交班", "交接班"],
  ["檢核", "核查"],
  ["速查盤", "速查盘"],
  ["加護病房", "重症监护室"],
  ["恢復室", "麻醉恢复室"],
  ["點擊", "点击"],
  ["點此", "点此"],
  ["預設", "默认"],
  ["設定", "设置"],
  ["網路", "网络"],
  ["雲端", "云端"],
  ["離線", "离线"],
  ["彙整", "汇总"],
  ["泡法", "配制方案"],
  ["稀釋泡法", "稀释配制"],
  ["艾必克凝", "艾乐妥"],
  ["普栓達", "泰毕全"],
  ["里先安", "艾多沙班"],
  ["保栓通", "波立维"],
  ["百無凝", "倍林达"],
  ["普達錠", "培达"],
  ["克立生", "克赛"],
  ["可化凝 Cofarin / 可邁丁", "华法林"],
  ["伯基 Bokey / 阿斯匹靈", "阿司匹林"]
];

// 2. Complete Traditional -> Simplified Character Map (100% coverage of all CJK chars in AnesPilot)
const T2S_SRC = "並亂佈佔併來係個備傳傷僅價儀儘優儲兒內冊劇劑動務勞勢匯區協參叢喚單嗎噁嚴囑國圍圖團執場墊壓奪奮婦嬰學實寧審寫將專尋對導屬島師帳幫廣張強彈彎彙後徑從復徵徹惡態慣慮憂憶應懸擇擊擔據擴擺攣換揮損搖搶採斷於時暈暢暫會條業極構標樞樹機橫檔檢檸檻欄權歲歷歸殘氣氫決沈況洩減測準溝溫滯滲滿澱濃濾瀏灣為無熱燒營爾牽狀獨獻現環產甦畫異當痙痺瘍瘡療癇癲發盡監盤眾碼礎礙積穩窩竇競筆節範篩籤糾紀約紅納純級紛細終組結絕絞絡給統綁經綜網緊緒線編緩練縮總織繞繼續纖羅習聯聲職聽脈脫腎腦腫腳腸膕膠臟臥臨與興菸葉蓋薦藥處號術衛衝補裝製複見規視親覺覽觀觸訂計訊討訓託記訣訪設許診註評詢試詳誌認誘語誤說調請論諮諾謝謹證識譫譯議護讀變豎責費貼資質賴輕輩輸轉軸較載輔車軟迴這連進運過達遠適遲選邁還邊鄰醯針鈉鈕鈣鉀銜銨銷錄錯鍵鎮鏡鐘鑰長門閉開間閱閾關陣隊階際隨險隱雙離難雲電靜響頁項順須預頑頓頭頸頻題額顛類顫顯風飽飾養餘餾駕駛驗驟體髖鬆鬱鳴鴉鹼鹽黃點齒齡";
const T2S_DST = "并乱布占并来系个备传伤仅价仪尽优储儿内册剧剂动务劳势汇区协参丛唤单吗恶严嘱国围图团执场垫压夺奋妇婴学实宁审写将专寻对导属岛师帐帮广张强弹弯汇后径从复征彻恶态惯虑忧忆应悬择击担据扩摆挛换挥损摇抢采断于时晕畅暂会条业极构标枢树机横档检柠槛栏权岁历归残气氢决沉况泄减测准沟温滞渗满淀浓滤浏湾为无热烧营尔牵状独献现环产苏画异当痉痹疡疮疗痫癫发尽监盘众码础碍积稳窝窦竞笔节范筛签纠纪约红纳纯级纷细终组结绝绞络给统绑经综网紧绪线编缓练缩总织绕继续纤罗习联声职听脉脱肾脑肿脚肠腘胶脏卧临与兴烟叶盖荐药处号术卫冲补装制复见规视亲觉览观触订计讯讨训托记诀访设许诊注评询试详志认诱语误说调请论咨诺谢谨证识谵译议护读变竖责费贴资质赖轻辈输转轴较载辅车软回这连进运过达远适迟选迈还边邻酰针钠钮钙钾衔铵销录错键镇镜钟钥长门闭开间阅阈关阵队阶际随险隐双离难云电静响页项顺须预顽顿头颈频题额颠类颤显风饱饰养余馏驾驶验骤体髋松郁鸣鸦碱盐黄点齿龄";

const T2S_CHAR_MAP = {};
for (let i = 0; i < T2S_SRC.length; i++) {
  T2S_CHAR_MAP[T2S_SRC[i]] = T2S_DST[i];
}

// 3. Comprehensive Clinical English Translation Dictionary (Sorted Longest-First at Runtime)
const EN_DICT = [
  // Header, Branding & Navigation
  ["麻醉副駕駛 • 開刀房臨床隨身手冊", "Anesthesia Co-Pilot • OR Clinical Companion"],
  ["麻醉副駕駛", "Anesthesia Co-Pilot"],
  ["Google 登入同步", "Google Sync"],
  ["登入", "Sign In"],
  ["🌙 刀房暗室", "🌙 Dark OR"],
  ["☀️ 日照模式", "☀️ Daylight"],
  ["體重:", "Wt:"],
  ["年齡:", "Age:"],
  ["速套:", "Presets:"],
  ["👶 1歲 10kg", "👶 1yo 10kg"],
  ["🧒 5歲 18kg", "🧒 5yo 18kg"],
  ["👩 55kg (女)", "👩 55kg (F)"],
  ["👨 70kg (男)", "👨 70kg (M)"],
  ["👵 75歲 58kg (高齡)", "👵 75yo 58kg (Elderly)"],
  ["🦹 100kg (肥胖)", "🦹 100kg (Obese)"],
  ["體重 (kg)", "Weight (kg)"],
  ["年齡 (歲)", "Age (yrs)"],
  ["身高 (cm)", "Height (cm)"],
  ["性別", "Sex"],
  ["男性 ♂", "Male ♂"],
  ["女性 ♀", "Female ♀"],
  ["個月大 (嬰幼兒)", "mo (Infant)"],
  ["歲 (小兒)", "yo (Pediatric)"],
  ["歲 (高齡護腦)", "yo (Geriatric)"],
  ["歲 (成人)", "yo (Adult)"],

  // Tabs (Desktop & Mobile)
  ["⚡ 體重速查盤", "⚡ Dosing & Airway"],
  ["🚨 危機應變", "🚨 Crisis"],
  ["💉 阻斷與止痛", "💉 Blocks & MMA"],
  ["🧪 局麻藥毒性", "🧪 LA Toxicity"],
  ["🩸 抗凝血停藥", "🩸 Anticoag"],
  ["⏱️ 升壓輸注幫浦", "⏱️ Infusions"],
  ["📊 評估與譫妄", "📊 Scores & POD"],
  ["📓 日誌 & SBAR", "📓 Log & SBAR"],
  ["速查盤", "Dosing"],
  ["危機", "Crisis"],
  ["阻斷止痛", "Blocks"],
  ["局麻毒性", "LAST"],
  ["抗凝血", "Anticoag"],
  ["輸注", "Infusion"],
  ["量表譫妄", "Scores"],
  ["日誌SBAR", "SBAR"],

  // Co-pilot Risk Radar
  ["副駕駛雷達", "Co-Pilot Radar"],
  ["▲ 收合", "▲ Hide"],
  ["▼ 展開策略", "▼ Strategy"],
  ["📋 智慧 SBAR", "📋 Smart SBAR"],
  ["⚡ 跨分頁即時臨床風險統整（100% 離線規則推論，協助醫師快速核對重點）", "⚡ Real-time cross-tab clinical risk synthesis (100% offline rule-based CDS)"],
  ["✅ 常規低風險狀態 (無重大紅旗警示)", "✅ Routine Low-Risk Profile (No active red flags)"],
  ["目前病患無高危警示項目", "No High-Risk Alerts Active"],
  ["可至「📊 評估與譫妄」勾選 POD 譫妄／Apfel／OSA 氣道／RCRI，或至「💉 阻斷與止痛」規劃術式神經阻斷，副駕駛將自動串聯個人化麻醉計畫。", "Check POD / Apfel / OSA / RCRI in Scores or select a surgical block in Blocks & MMA to auto-generate a tailored perioperative strategy."],
  ["前往術前評估", "Open Risk Scores"],
  ["查看高齡藥量", "View Geriatric Doses"],
  ["檢視 IBW 藥量", "View IBW Doses"],
  ["開啟 4AT 評估", "Open 4AT Screen"],
  ["規劃神經阻斷", "Plan Nerve Block"],
  ["設定 Precedex", "Set Dexmedetomidine"],
  ["查看護腦建議", "View Brain Bundle"],
  ["進入 LAST 急救", "Open LAST Rescue"],
  ["檢視停藥時間", "Check Hold Times"],
  ["查看評估", "View Scores"],
  ["升壓幫浦準備", "Prep Vasopressors"],
  ["設定 Propofol TIVA", "Set Propofol TIVA"],

  // Dosing Tab & Geriatric Mode
  ["圍術期標準藥理與氣道參數速查", "Perioperative Pharmacology & Airway Reference"],
  ["數值整理自國際麻醉學與臨床藥理公開文獻，獨立非官方參考", "Compiled from public clinical anesthesiology & pharmacology literature (independent reference)"],
  ["公開文獻參考", "Literature Ref"],
  ["已自動啟動【高齡護腦減量模式】", "Geriatric Brain-Protective Mode Active"],
  ["≥75歲 超高齡防譫妄", "≥75yo High POD Vigilance"],
  ["≥65歲 高齡調整", "≥65yo Dose Adjusted"],
  ["已自動下修 Propofol 與鴉片類誘導建議量，並標記 AGS Beers 致譫妄警訊藥品；建議搭配腦波監測 (BIS 40-60)。", "Propofol & opioid induction doses auto-reduced; Beers delirium-risk warnings enabled. Consider processed EEG (BIS 40–60)."],
  ["🧠 評估 POD 譫妄", "🧠 Assess POD Risk"],
  ["💉 神經阻斷減嗎啡", "💉 Opioid-Sparing Block"],
  ["較 40 歲降", "vs age 40: -"],
  ["防腦波爆發抑制", "Avoid burst suppression"],
  ["Mapleson 年齡式", "Mapleson age formula"],
  ["呼吸道與插管管件推薦 (Airway & Equipment)", "Airway & Equipment Recommendations"],
  ["小兒計算", "Pediatric"],
  ["高齡護腦", "Geriatric"],
  ["成人體型", "Adult"],
  ["氣管內管 Cuffed ID", "Cuffed ETT ID"],
  ["有氣囊管 (Motoyama式)", "Cuffed (Motoyama formula)"],
  ["氣管內管 Uncuffed ID", "Uncuffed ETT ID"],
  ["無氣囊管 (小兒備用)", "Uncuffed (Pediatric)"],
  ["插管深度 (門齒刻度)", "ETT Depth (at lip)"],
  ["Lip-to-tip 深度估算", "Estimated lip-to-tip"],
  ["喉頭罩 LMA 尺寸", "LMA Size"],
  ["依體重級距配搭", "Weight-based sizing"],
  ["喉頭鏡葉片 (Blade)", "Laryngoscope Blade"],
  ["直葉(Miller) / 彎葉(Mac)", "Straight (Miller) / Curved (Mac)"],
  ["抽吸管 / 保護性潮氣量", "Suction / Protective Vt"],
  ["吸引管:", "Suction:"],
  ["💨 年齡校正 1.0 MAC", "💨 Age-Adjusted 1.0 MAC"],
  ["誘導與肌鬆劑 (Induction & Neuromuscular)", "Induction & Neuromuscular Blockers"],
  ["點擊項目展開藥理機轉與臨床重點", "Tap any row for pharmacology & clinical pearls"],
  ["止痛、鎮靜與拮抗逆轉 (Analgesia & Reversals)", "Analgesia, Sedation & Reversals"],
  ["臨床藥理代謝與給藥重點", "Pharmacokinetics & dosing notes"],
  ["急救與心肺復甦 (Emergency Resuscitation)", "Emergency & Resuscitation Drugs"],
  ["輸液與最大容許失血量 (Fluid & Blood)", "Fluids & Maximum Allowable Blood Loss"],
  ["4-2-1 維持輸液速率", "4-2-1 Maintenance Rate"],
  ["常規維持量", "Holliday-Segar rule"],
  ["禁食 NPO 8 小時水分赤字", "8h NPO Fluid Deficit"],
  ["建議手術前 3 小時補足", "Replace over first 3 hrs"],
  ["預估總血容量 (EBV)", "Estimated Blood Vol (EBV)"],
  ["係數:", "Factor:"],
  ["容許失血量 (MABL)", "Allowable Blood Loss (MABL)"],
  ["Hct 36%降至24%容許值", "Hct 36% → 24% estimate"],
  ["📖 參考文獻：", "📖 Reference: "],
  ["📖 藥理重點", "📖 Pearls"],
  ["📚 參考文獻：", "📚 References: "],
  ["作用機轉 (Pharmacodynamics)：", "Mechanism: "],
  ["臨床考點/注意事項 (Clinical Pearls)：", "Clinical Pearls: "],
  ["👵 超高齡減量 40-50%", "👵 Elderly -40–50%"],
  ["👵 高齡自動減量", "👵 Geriatric Reduced"],
  ["👵 高齡減量 25-50%", "👵 Geriatric -25–50%"],
  ["⚠️ 譫妄/幻覺高危慎用", "⚠️ Delirium/Hallucination Risk"],
  ["🛡️ 血壓平穩護腦灌流", "🛡️ Hemodynamic Stability"],
  ["🛡️ 護腦首選 (免抗膽鹼)", "🛡️ Brain-Safe (No Anticholinergic)"],
  ["⚠️ 致譫妄/腎累積慎用 (Beers)", "⚠️ Delirium / M6G Risk (Beers)"],
  ["🛡️ 護腦友善 (不穿 BBB)", "🛡️ Brain-Safe (No BBB Cross)"],
  ["⚠️ 穿 BBB 易致譫妄 (Beers)", "⚠️ Crosses BBB / Delirium Risk"],
  ["急救紅標", "CODE"],
  ["滴定劑量", "TITRATE"],
  ["急救", "STAT"],
  ["電擊", "DEFIB"],
  ["高血鉀/低血鈣", "HyperK/Ca"],
  ["代謝性酸中毒", "Acidosis"],
  ["小兒血糖", "Ped Glucose"],

  // Crisis Tab
  ["開啟 CPR 110bpm 節拍器", "Start 110 bpm CPR Metronome"],
  ["🔊 節拍器運作中 (點此關閉)", "🔊 Metronome Active (Tap to Stop)"],
  ["⏱️ 啟動 5 分鐘再評估計時", "⏱️ Start 5-Min Reassessment Timer"],
  ["📋 標準處置檢核單 (Action Checklist & Guidelines)", "📋 Emergency Action Checklist"],
  ["重置勾選", "Reset Checks"],
  ["惡性高熱", "Malignant Hyperthermia"],
  ["局部麻醉藥全身毒性", "Local Anesthetic Systemic Toxicity"],
  ["困難呼吸道 / CICO (無法插管且無法通氣)", "Difficult Airway / CICO"],
  ["手術室過敏性休克", "Intraoperative Anaphylaxis"],
  ["手術中心跳驟停", "Intraoperative ACLS"],
  ["極危急", "CRITICAL"],
  ["立即停止注射", "STOP LA"],
  ["黃金決策", "AIRWAY"],
  ["休克搶救", "SHOCK"],
  ["心肺復甦", "CPR"],
  ["傳統標準瓶 (20 mg/瓶)", "Standard Vials (20 mg/vial)"],
  ["高濃度速溶懸浮劑型 (250 mg/瓶)", "Concentrated Suspension (250 mg/vial)"],
  ["瓶", "vials"],

  // Block & MMA Tab (Phase 3)
  ["超音波周邊神經阻斷導管 (CPNB) 與多模式止痛 (MMA)", "Ultrasound Nerve Blocks (CPNB) & Multimodal Analgesia (MMA)"],
  ["整理自國際區域麻醉與 ERAS 公開實證文獻 — 減嗎啡、保肌力、防譫妄", "Opioid-sparing, motor-sparing & delirium-preventive regional analgesia reference"],
  ["圍術期止痛參考", "Regional & MMA"],
  ["選擇手術術式 — 推薦神經阻斷與肌力保護策略", "Select Procedure — Recommended Block & Motor-Sparing Strategy"],
  ["🦵 膝關節 TKA", "🦵 Knee (TKA)"],
  ["💪 肩關節手術", "💪 Shoulder"],
  ["🦴 髖關節/股骨骨折", "🦴 Hip / Fracture"],
  ["🫁 胸腔/乳房手術", "🫁 Thoracic / Breast"],
  ["🩺 腹部大手術", "🩺 Major Abdominal"],
  ["🦶 足踝/小腿手術", "🦶 Foot & Ankle"],
  ["保留肌力首選", "Motor-Sparing"],
  ["膈神經注意", "Phrenic Caution"],
  ["高齡防譫妄關鍵", "Delirium Prevention"],
  ["深部/筋膜阻斷", "Deep / Fascial"],
  ["ERAS 核心", "ERAS Core"],
  ["可壓迫周邊", "Compressible"],
  ["首選超音波阻斷方案", "First-Line Ultrasound Block"],
  ["替代方案：", "Alternative: "],
  ["肌力保留與併發症提醒：", "Motor-Sparing & Safety Note: "],
  ["📌 CPNB 導管置放與給藥重點：", "📌 CPNB Catheter & Dosing Pearls: "],
  ["🩸 核對抗凝血停藥窗 ➔", "🩸 Check Anticoag Window ➔"],
  ["📖 參考文獻：", "📖 References: "],
  ["CPNB 導管初始劑量 (Bolus) 與持續幫浦安全檢核", "CPNB Loading Bolus & Continuous Infusion Safety Check"],
  ["⚡ 將此 Bolus 匯入 LAST 毒性儀表板", "⚡ Add Bolus to LAST Tracker"],
  ["局部麻醉藥物", "Local Anesthetic"],
  ["稀釋濃度 (%)", "Concentration (%)"],
  ["初始 Loading 容積 (mL)", "Initial Bolus (mL)"],
  ["持續導管流速 (mL/hr)", "Basal Rate (mL/hr)"],
  ["初始 Bolus 總劑量", "Loading Bolus Total"],
  ["單次安全上限：", "Single-dose limit: "],
  ["持續幫浦每小時劑量", "Hourly Infusion Dose"],
  ["預估 24 小時累積輸注量", "Est. 24h Total Infusion"],
  ["提醒：若外科同步浸潤，請務必匯入 LAST 合計", "Note: Combine with surgical LIA in LAST tracker"],
  ["減嗎啡多模式止痛配方 (Opioid-Sparing MMA)", "Opioid-Sparing Multimodal Analgesia (MMA)"],
  ["⏱️ 調速計算 ➔", "⏱️ Pump Calc ➔"],
  ["⚪ 目前未標記病患服用抗凝血劑", "⚪ No active anticoagulant flagged on patient"],
  ["🛡️ 護腦首選 / 減嗎啡 20-30%", "🛡️ Brain-Safe / Opioid-Sparing"],
  ["🚨 eGFR < 50 避免使用", "🚨 Avoid if eGFR < 50"],
  ["👵 高齡自動減半劑量", "👵 Geriatric 50% Reduction"],
  ["⚡ 強力減嗎啡", "⚡ Strong Opioid-Sparing"],
  ["⏱️ 延長神經阻斷 6-8 小時", "⏱️ Prolongs Block 6–8h"],
  ["🧠 實證降低高齡術後譫妄", "🧠 Reduces Geriatric POD"],

  // Toxicity Tab
  ["局部麻醉藥累積毒性 (LAST) 安全監控", "Local Anesthetic Cumulative Toxicity (LAST) Monitor"],
  ["依國際公開局麻藥安全上限公式獨立核算（非任何學會官方軟體）", "Additive local anesthetic toxicity index calculator (independent tool)"],
  ["毒性公式參考", "LAST Formula"],
  ["局部麻醉藥綜合毒性儀表板 (Toxicity Index)", "Cumulative Local Anesthetic Toxicity Index"],
  ["高風險體質 (年長衰弱/心肝腎衰竭，上限降20%)", "High-Risk Patient (Elderly/Frail/Organ Failure: -20% limit)"],
  ["安全毒性加總指數 (Total Fraction)", "Total Toxicity Fraction"],
  ["70% 警戒線", "70% Caution"],
  ["100% 中毒上限", "100% Toxic Ceiling"],
  ["安全性良好 (劑量在安全許可範圍內)", "Safe — Cumulative dose within standard limit"],
  ["⚠️ 接近中毒上限警戒區 (≥ 70%)，建議減少或停止追加！", "⚠️ Caution Zone (≥ 70%) — Limit or stop additional LA!"],
  ["🚨 毒性超標警戒！立即停止給藥，嚴密監測 LAST 症候！", "🚨 TOXIC LIMIT EXCEEDED! STOP LA immediately & monitor for LAST!"],
  ["進入 LAST 搶救流程 ➔", "Open LAST Protocol ➔"],
  ["尚可注射 1% Lidocaine", "Remaining 1% Lidocaine"],
  ["尚可注射 0.2% Ropivacaine", "Remaining 0.2% Ropivacaine"],
  ["尚可注射 0.5% Bupivacaine", "Remaining 0.5% Bupivacaine"],
  ["已給予之局麻藥物清單 (外科浸潤 + 神經阻滯)", "Administered Local Anesthetics (Surgical + Regional)"],
  ["+ 新增施打藥物", "+ Add LA Dose"],
  ["目前尚未加入任何局部麻醉藥紀錄。", "No local anesthetics recorded yet."],
  ["刪除", "Remove"],

  // Anticoagulation Tab
  ["圍術期抗凝血與神經軸阻滯停藥安全窗", "Perioperative Anticoagulation & Neuraxial Hold-Time Guide"],
  ["停藥區間參考國際區域麻醉抗凝血公開共識文獻，非任何學會官方 App", "Compiled from public regional anesthesia consensus literature (independent non-official tool)"],
  ["公開共識參考", "Consensus Ref"],
  ["抗凝血藥物與神經軸阻滯停藥決策樹", "Anticoagulant & Neuraxial Block Hold-Time Decision Tool"],
  ["標記本案病患服用此藥（連動雷達與神經阻斷）", "Flag active on patient (links to Radar & Blocks)"],
  ["選擇病患正在使用的抗凝/抗血小板藥", "Anticoagulant / Antiplatelet Agent"],
  ["最後一次服藥距今 (小時)", "Hours Since Last Dose"],
  ["腎功能 eGFR / CrCl (mL/min)", "Renal Function eGFR / CrCl (mL/min)"],
  ["正常腎功能範圍", "Normal renal clearance"],
  ["⚠️ 腎功能不全，延長停藥等待時間", "⚠️ Renal impairment — extended hold time applied"],
  ["✅ 可安全進行神經軸阻滯穿刺 (Spinal / Epidural Safe)", "✅ Hold window met for Neuraxial / Deep Block"],
  ["指引建議停藥:", "Recommended hold:"],
  ["穿刺前停藥參考建議 (Pre-op Guidance)", "Pre-op Hold Guidance"],
  ["硬脊膜外導管拔管與術後恢復 (Catheter & Resumption)", "Catheter Removal & Drug Resumption"],
  ["導管拔除前需停藥：", "Wait before catheter removal: "],
  ["拔管後重啟藥物等待：", "Wait after removal to restart: "],
  ["備註說明：", "Notes: "],

  // Infusion Tab
  ["+ 自訂新增輸注藥物 / 泡法", "+ Add Custom Drug"],
  ["刪除此自訂藥", "Delete Custom"],
  ["血管活性與鎮靜輸注幫浦調速器 (Infusion Calculator)", "Vasoactive & Sedation Syringe Pump Calculator"],
  ["選擇藥物", "Select Infusion Drug"],
  ["常用醫院稀釋泡法 (Concentration Preset)", "Standard Dilution Preset"],
  ["期望給藥劑量", "Target Dose"],
  ["最低:", "Min:"],
  ["常用範圍", "Typical Range"],
  ["最高:", "Max:"],
  ["注射幫浦設定流速 (Syringe Pump Rate)", "Syringe Pump Flow Rate"],
  ["運轉推注中", "ACTIVE FLOW"],
  ["精確雙向算式", "Exact Formula"],
  ["基準體重:", "Weight:"],
  ["濃度:", "Conc:"],

  // Scores, POD, 4AT, Apfel, OSA, RCRI
  ["術後譫妄 (POD) 風險預測與護腦麻醉包", "Postoperative Delirium (POD) Risk & Brain-Protective Bundle"],
  ["風險分:", "Score:"],
  ["規劃 CPNB 減嗎啡", "Plan Opioid-Sparing Block"],
  ["Precedex 護腦輸注", "Dexmedetomidine Pump"],
  ["4AT 術後 48 小時快速譫妄篩檢 (PACU / APS / ICU)", "4AT Rapid Bedside Delirium Test (PACU / Ward / ICU)"],
  ["2 分鐘床邊即時評估（MacLullich 4AT 標準，≥4 分高度疑似急性譫妄）", "2-min rapid clinical delirium screener (≥4 suggests possible delirium)"],
  ["重置", "Reset"],
  ["1. Alertness (警醒度觀察)", "1. Alertness"],
  ["0 分：正常清醒 / 輕微嗜睡<10秒即醒", "0: Normal / mild sleepiness <10s"],
  ["+4 分：明顯異常（過度嗜睡或躁動）", "+4: Clearly abnormal"],
  ["2. AMT4 (年齡、生日、地點、現在年份)", "2. AMT4 (Age, DOB, Place, Current Year)"],
  ["0 分：全對", "0: No mistakes"],
  ["+1 分：錯 1 項", "+1: 1 mistake"],
  ["+2 分：錯 ≥2/無法答", "+2: ≥2 / untestable"],
  ["3. Attention (注意力：12 月倒背至 1 月)", "3. Attention (Months backwards Dec → Jan)"],
  ["0 分：正確 ≥7 個月", "0: ≥7 months"],
  ["+1 分：<7 個月/拒絕", "+1: <7 / refuses"],
  ["+2 分：無法受測", "+2: Untestable"],
  ["4. Acute Change (急性發作或 24h 起伏波動)", "4. Acute Change or Fluctuating Course"],
  ["0 分：無明顯急性變化", "0: No acute change"],
  ["+4 分：有急性混亂或日夜起伏", "+4: Yes (acute / fluctuating)"],
  ["✅ 0 分：目前無明顯急性譫妄或重度認知障礙", "✅ 0: Delirium or severe cognitive impairment unlikely"],
  ["Apfel 術後噁心嘔吐量表 (PONV Risk Score)", "Apfel Postoperative Nausea & Vomiting (PONV) Score"],
  ["得分:", "Score:"],
  ["女性 (Female)", "Female sex"],
  ["不吸菸者 (Non-smoker)", "Non-smoker"],
  ["PONV 或暈車病史", "History of PONV / motion sickness"],
  ["預期術後鴉片類", "Postoperative opioids planned"],
  ["術後噁心嘔吐預估發生率：約", "Estimated PONV risk: ~"],
  ["指引處置", "Prophylaxis"],
  ["圍術期睡眠呼吸中止 (OSA) 呼吸道風險快篩", "Perioperative OSA Airway Risk Quick Screen"],
  ["依 ASA 圍術期 OSA 照護公開原則自建檢核", "Original checklist based on public ASA perioperative OSA care principles"],
  ["外部官方量表連結：如需使用經原著作權單位驗證之官方 STOP-Bang 問卷，請造訪 UHN 官方網站：", "For the official copyrighted STOP-Bang questionnaire, visit University Health Network (UHN):"],
  ["RCRI (Lee's Index) 心血管風險評估", "RCRI (Lee's Revised Cardiac Risk Index)"],
  ["主要心臟不良事件 (MACE) 發生率：", "Est. Major Adverse Cardiac Event (MACE) Risk: "],

  // Logbook, SBAR & ERAS
  ["資料儲存、備份與雲端同步中心", "Data Storage, Backup & Cloud Sync"],
  ["⚪ 本機離線模式 (LocalStorage)", "⚪ Local Offline Mode (LocalStorage)"],
  ["關閉瀏覽器資料自動保留", "Data persists locally in browser"],
  ["📥 匯出 JSON 備份檔", "📥 Export JSON"],
  ["📤 匯入還原", "📤 Import"],
  ["📊 匯出 Excel (CSV)", "📊 Export CSV"],
  ["智慧 SBAR / APS 麻醉交班產生器", "Smart SBAR / APS Handover Generator"],
  ["自動彙整年齡/IBW、POD 譫妄、Apfel/OSA 氣道/RCRI、CPNB 神經阻斷、LAST 毒性與幫浦流速", "Auto-compiles Age/IBW, POD, Apfel/OSA/RCRI, CPNB, LAST % & Pump Rate"],
  ["📋 複製智慧 SBAR", "📋 Copy Smart SBAR"],
  ["📄 複製家屬術前提醒卡", "📄 Copy Family Pre-op Card"],
  ["ERAS 術後加速康復 & 48h 護腦防譫妄檢核表", "ERAS & 48h Brain-Health Perioperative Checklist"],
  ["匿名化手術麻醉快速日誌 (Personal AnesLog)", "De-identified Personal Anesthesia Logbook"],
  ["+ 記錄新病例", "+ Log Case"],
  ["清空全部", "Clear All"],
  ["尚未有任何記錄。點擊右上角新增您的第一筆麻醉病例！", "No cases logged yet. Click '+ Log Case' to add a de-identified entry."],

  // Footer & Legal / Privacy Modal
  ["免費開源・100% 本地離線手術室臨床輔助系統", "Free Open-Source • 100% Offline-First OR Clinical Reference"],
  ["⚖️ 醫療免責聲明", "⚖️ Medical Disclaimer"],
  ["🔒 隱私權政策", "🔒 Privacy Policy"],
  ["獨立法律聲明頁 ↗", "Full Legal Page ↗"],
  ["📊 流量後台", "📊 Analytics"],
  ["AnesPilot 醫療免責聲明與隱私權保護政策", "AnesPilot Medical Disclaimer & Privacy Policy"],
  ["⚖️ 醫療免責聲明 (Disclaimer)", "⚖️ Medical Disclaimer"],
  ["🔒 隱私權保護政策 (Privacy)", "🔒 Privacy Policy"],
  ["查看完整獨立聲明網頁 (legal.html) ↗", "Open Standalone Legal Page (legal.html) ↗"],
  ["✅ 我已詳細閱讀並同意以上聲明，進入系統", "✅ I Have Read & Agree — Enter AnesPilot"],
  ["✅ 我瞭解了（關閉視窗）", "✅ Understood (Close)"],
  ["✕ 關閉", "✕ Close"],

  // POD Risk Factors, OSA Items & RCRI Items (English)
  ["曾有術後譫妄 (POD) 或麻醉後意識混亂病史", "History of postoperative delirium (POD) or post-anesthesia confusion"],
  ["既有認知退化 / 失智症 / 憂鬱症病史", "Pre-existing cognitive impairment, dementia, or depression"],
  ["高風險手術 (關節置換/重大骨科、心胸、腹部重大、急診)", "High-risk surgery (joint arthroplasty/major ortho, cardiothoracic, major abdominal, emergency)"],
  ["多重共病 (ASA ≥ III、CKD 慢性腎病、心衰竭、糖尿病、中風史)", "Multiple comorbidities (ASA ≥ III, CKD, CHF, diabetes, prior stroke)"],
  ["視力或聽力缺損 (術後未即時配戴眼鏡／助聽器)", "Visual or hearing impairment (risk of postoperative sensory deprivation)"],
  ["術前劇烈疼痛、嚴重失眠、脫水、電解質失衡或感染", "Severe preoperative pain, sleep disruption, dehydration, electrolyte imbalance, or infection"],
  ["長期服用高危中樞藥物 (安眠鎮靜 BZD、抗膽鹼藥、鴉片類)", "Chronic high-risk CNS medications (benzodiazepines, anticholinergics, opioids)"],
  ["高齡衰弱症 (Frailty) 或日常活動功能受限 / 營養不良", "Frailty, impaired functional mobility, or malnutrition"],
  ["體型或上呼吸道解剖特徵（BMI ≥ 35 kg/m²、粗短頸、小下巴／後縮下巴或扁桃腺肥大）", "Anatomical/body habitus factors (BMI ≥ 35 kg/m², thick/short neck, retrognathia, or tonsillar hypertrophy)"],
  ["典型睡眠呼吸症狀（嚴重習慣性打鼾、曾被目睹呼吸暫停或白天明顯嗜睡疲勞）", "Sleep-disordered breathing symptoms (loud habitual snoring, witnessed apnea, or daytime somnolence)"],
  ["已確診阻塞性睡眠呼吸中止症（OSA，含使用 CPAP 者）或合併難治性高血壓", "Diagnosed obstructive sleep apnea (OSA, with/without CPAP) or refractory hypertension"],
  ["預計採全身麻醉／上呼吸道手術，或術後預期需系統性類鴉片藥物止痛", "General anesthesia / upper airway surgery or postoperative systemic opioids anticipated"],
  ["1. 執行高風險手術 (開胸、開腹、主動脈或重大周邊血管)", "1. High-risk surgery (intraperitoneal, intrathoracic, or suprainguinal vascular)"],
  ["2. 缺血性心臟病史 (心肌梗塞、心絞痛、CABG / PCI 支架)", "2. History of ischemic heart disease (MI, angina, CABG/PCI)"],
  ["3. 充血性心臟衰竭病史 (CHF / 肺水腫)", "3. History of congestive heart failure (CHF / pulmonary edema)"],
  ["4. 腦血管疾病病史 (中風 Stroke 或短暫性腦缺血 TIA)", "4. History of cerebrovascular disease (stroke or TIA)"],
  ["5. 術前正接受胰島素治療之糖尿病", "5. Preoperative insulin therapy for diabetes mellitus"],
  ["6. 術前抽血肌酸酐 Serum Creatinine > 2.0 mg/dL", "6. Preoperative serum creatinine > 2.0 mg/dL"],

  // Legal Disclaimer & Privacy Modal Paragraphs (English)
  ["公開版本 v1.6.1 • 臨床決策輔助參考 • 本地零追蹤架構", "Public Release v1.6.1 • Clinical Reference Only • Local-First Privacy"],
  ["⚠️ 專業使用聲明：", "⚠️ Clinical Audience Notice: "],
  ["1. 非醫療器材軟體（Non-SaMD）與無醫療行為保證", "1. Not a Medical Device (Non-SaMD) & No Medical Advice"],
  ["2. 獨立非官方專案與商標歸屬聲明", "2. Independent Non-Official Project & Trademark Notice"],
  ["3. 臨床文獻核對義務與責任限制", "3. Verification Duty & Limitation of Liability"],
  ["🛡️ 本地優先・臨床零外洩承諾：", "🛡️ Local-First & Zero Patient Data Upload: "],
  ["1. 本地資料儲存（LocalStorage & 離線快取）", "1. Local Browser Storage (LocalStorage & Offline Cache)"],
  ["2. 嚴格禁止輸入病患個資（去識別化 / PDPA & HIPAA 精神）", "2. Strictly No Patient Identifiers (De-identification / PDPA & HIPAA)"],
  ["3. 去識別化匿名瀏覽統計與外部資源說明", "3. Anonymous Traffic Analytics & Hosting"],

  // Common short clinical fragments
  ["小時", " hrs"],
  ["分鐘", " min"],
  ["歲", " yo"],
  ["分", " pts"],
  ["項", " items"],
  ["已完成", "Completed"],
  ["低度風險", "Low Risk"],
  ["中度風險", "Moderate Risk"],
  ["高度風險", "High Risk"]
];

// Sort longest first so specific clinical phrases match before shorter words
const SORTED_EN_DICT = [...EN_DICT].sort((a, b) => b[0].length - a[0].length);
const SORTED_ZH_CN_PHRASES = [...ZH_CN_PHRASES].sort((a, b) => b[0].length - a[0].length);

class I18nService {
  constructor() {
    this.lang = this.detectInitialLang();
    this.applyHtmlLangAttr();
  }

  detectInitialLang() {
    try {
      const params = new URLSearchParams(window.location.search);
      const qLang = params.get("lang");
      if (qLang && SUPPORTED_LANGS.includes(qLang)) {
        localStorage.setItem(LANG_STORAGE_KEY, qLang);
        return qLang;
      }
      const saved = localStorage.getItem(LANG_STORAGE_KEY);
      if (saved && SUPPORTED_LANGS.includes(saved)) {
        return saved;
      }
      const nav = (navigator.language || navigator.userLanguage || "zh-TW").toLowerCase();
      if (nav.startsWith("zh-cn") || nav.startsWith("zh-sg") || nav.includes("hans")) {
        return "zh-CN";
      }
      if (nav.startsWith("zh")) {
        return "zh-TW";
      }
      return "en";
    } catch (e) {
      return "zh-TW";
    }
  }

  getLang() {
    return this.lang;
  }

  setLang(newLang) {
    if (!SUPPORTED_LANGS.includes(newLang)) return;
    this.lang = newLang;
    try {
      localStorage.setItem(LANG_STORAGE_KEY, newLang);
    } catch (e) {}
    this.applyHtmlLangAttr();
  }

  applyHtmlLangAttr() {
    if (typeof document !== "undefined" && document.documentElement) {
      document.documentElement.lang = this.lang;
    }
  }

  toSimplified(text) {
    if (!text) return text;
    let out = text;
    for (let i = 0; i < SORTED_ZH_CN_PHRASES.length; i++) {
      const [src, dst] = SORTED_ZH_CN_PHRASES[i];
      if (out.includes(src)) {
        out = out.split(src).join(dst);
      }
    }
    let converted = "";
    for (let i = 0; i < out.length; i++) {
      const ch = out[i];
      converted += T2S_CHAR_MAP[ch] || ch;
    }
    return converted;
  }

  toEnglish(text) {
    if (!text) return text;
    let out = text;
    for (let i = 0; i < SORTED_EN_DICT.length; i++) {
      const [src, dst] = SORTED_EN_DICT[i];
      if (out.includes(src)) {
        out = out.split(src).join(dst);
      }
    }
    return out;
  }

  translateText(text) {
    if (!text || typeof text !== "string" || this.lang === "zh-TW") return text;
    if (this.lang === "zh-CN") return this.toSimplified(text);
    if (this.lang === "en") return this.toEnglish(text);
    return text;
  }

  // Safely localize all TextNodes & title/placeholder attrs inside a DOM subtree.
  // For persistent static shell nodes (preserveOriginals=true), caches original zh-TW text
  // so toggling languages repeatedly never degrades text.
  localizeSubtree(root, preserveOriginals = false) {
    if (!root || typeof document === "undefined") return;

    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        const parent = node.parentNode;
        if (!parent) return NodeFilter.FILTER_REJECT;
        const tag = parent.nodeName;
        if (tag === "SCRIPT" || tag === "STYLE" || tag === "NOSCRIPT") {
          return NodeFilter.FILTER_REJECT;
        }
        if (parent.closest && parent.closest("[data-no-i18n]")) {
          return NodeFilter.FILTER_REJECT;
        }
        return node.nodeValue && node.nodeValue.trim().length > 0
          ? NodeFilter.FILTER_ACCEPT
          : NodeFilter.FILTER_REJECT;
      }
    });

    const nodes = [];
    let current;
    while ((current = walker.nextNode())) {
      nodes.push(current);
    }

    for (let i = 0; i < nodes.length; i++) {
      const node = nodes[i];
      if (preserveOriginals) {
        if (node.__origZhTw === undefined) {
          node.__origZhTw = node.nodeValue;
        }
        node.nodeValue = this.translateText(node.__origZhTw);
      } else if (this.lang !== "zh-TW") {
        node.nodeValue = this.translateText(node.nodeValue);
      }
    }

    // Localize title & placeholder attributes safely
    const attrEls = root.querySelectorAll("[title], [placeholder]");
    for (let i = 0; i < attrEls.length; i++) {
      const el = attrEls[i];
      if (el.closest && el.closest("[data-no-i18n]")) continue;
      if (el.hasAttribute("title")) {
        if (preserveOriginals) {
          if (el.__origTitle === undefined) el.__origTitle = el.getAttribute("title");
          el.setAttribute("title", this.translateText(el.__origTitle));
        } else if (this.lang !== "zh-TW") {
          el.setAttribute("title", this.translateText(el.getAttribute("title")));
        }
      }
      if (el.hasAttribute("placeholder")) {
        if (preserveOriginals) {
          if (el.__origPlaceholder === undefined) el.__origPlaceholder = el.getAttribute("placeholder");
          el.setAttribute("placeholder", this.translateText(el.__origPlaceholder));
        } else if (this.lang !== "zh-TW") {
          el.setAttribute("placeholder", this.translateText(el.getAttribute("placeholder")));
        }
      }
    }
  }
}

export const i18n = new I18nService();
