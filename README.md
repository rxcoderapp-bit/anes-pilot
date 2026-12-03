# AnesPilot 麻醉副駕駛 (`v1.5.0`)

**手術室隨身臨床輔助系統・高齡護腦與術後譫妄（POD）預防・100% 離線 PWA**

🌐 **公開線上網址**：[https://rxcoderapp-bit.github.io/anes-pilot/](https://rxcoderapp-bit.github.io/anes-pilot/)  
⚖️ **醫療免責與隱私政策**：[legal.html](https://rxcoderapp-bit.github.io/anes-pilot/legal.html)

---

## 核心臨床功能

1. **⚡ 體重速查盤 & 👵 高齡護腦自動減量模式**
   - 小兒採用 **Traub & Kichen (1983)** 兒科理想體重公式（精準對應 CDC/WHO 第 50 百分位數），成人採用 **Devine** 麻醉金標準。
   - 內建 **Mapleson 年齡校正 MAC（Age-Adjusted MAC）**；年滿 65 歲自動啟動高齡護腦模式，下修 Propofol 與鴉片類誘導建議劑量，並依 **AGS Beers Criteria** 標示致譫妄警示與護腦友善藥物。
2. **🧠 術後譫妄 (POD) 風險評估 & 4AT 術後 48 小時快篩**
   - 整合 **ASA Brain Health Initiative / ESAIC 2024** 術前譫妄風險模型，自動生成「護腦麻醉包（BIS 40-60、減嗎啡阻斷、避開 BZD/Atropine、Precedex 輔助）」。
   - 內建床邊 2 分鐘 **4AT 譫妄篩檢表**（含 PINCH-ME 排查口訣），以及 **Apfel (PONV)**、**STOP-Bang (OSA)**、**RCRI** 完整術前量表。
3. **💉 超音波周邊神經阻斷導管 (CPNB) & 多模式止痛 (MMA)**
   - 依手術術式（TKA 人工膝關節、肩關節、髖關節/股骨骨折、胸腔/乳房、腹部大手術、足踝）推薦保留肌力阻斷方案（如內收肌管導管 ACB + IPACK、PENG Block）。
   - 內建 **CPNB Bolus + 持續幫浦安全檢核**，支援一鍵匯入 **LAST 局麻藥毒性儀表板**，並即時連動 **ASRA 第 5 版抗凝血停藥決策樹**。
4. **🤖 跨分頁副駕駛風險雷達 & 智慧 SBAR / ERAS 檢核**
   - 100% 離線規則引擎跨分頁即時整合所有風險警訊，一鍵產出個人化去識別化 **智慧 SBAR / APS 交班單**、**高齡家屬術前安心提醒卡** 與 **ERAS 48h 護腦檢核表**。
5. **🚨 危機應變、🧪 LAST 毒性、🩸 ASRA 抗凝血 & ⏱️ 升壓輸注幫浦**
   - 惡性高熱 (MH)、LAST 脂肪乳劑、過敏性休克、困難氣道 (DAS)、ACLS 110bpm 節拍器與雙向輸注幫浦計算（含自訂藥品與 Google 雲端同步）。

---

## 醫療免責與隱私聲明

本工具僅供具備執照之醫療專業人員作為臨床計算輔助與文獻速查參考，非主管機關核准之醫療器材軟體（Non-SaMD），不可取代醫師之獨立臨床判斷。所有臨床數值與病例日誌均預設 100% 本地離線儲存，請嚴格遵守去識別化原則，切勿輸入任何病患個人可識別資料。
