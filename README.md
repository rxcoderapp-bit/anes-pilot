# AnesPilot 麻醉副駕駛 (`v1.6.0`)

**手術室隨身臨床輔助系統・高齡護腦與術後譫妄（POD）預防・三語系（繁中 / English / 简中）・100% 離線 PWA**

🌐 **公開線上網址**：[https://rxcoderapp-bit.github.io/anes-pilot/](https://rxcoderapp-bit.github.io/anes-pilot/)  
⚖️ **醫療免責、商標與隱私政策**：[legal.html](https://rxcoderapp-bit.github.io/anes-pilot/legal.html)

---

## 核心臨床功能

1. **🌐 多語言即時切換（繁體中文 / English / 简体中文）**
   - 支援瀏覽器語系自動偵測、頂部一鍵切換與 URL 參數（`?lang=en` / `?lang=zh-CN` / `?lang=zh-TW`），100% 本地離線零依賴。
2. **⚡ 體重速查盤 & 👵 高齡護腦自動減量模式**
   - 小兒採用 **Traub & Kichen (1983)** 兒科理想體重公式，成人採用 **Devine (1974)** 公式。
   - 內建 **Mapleson 年齡校正 MAC（Age-Adjusted MAC）**；年滿 65 歲自動啟動高齡護腦模式，下修 Propofol 與鴉片類誘導建議劑量，並標示致譫妄警示與護腦友善藥物。
3. **🧠 術後譫妄 (POD) 風險評估 & 4AT 術後 48 小時快篩**
   - 整合術前譫妄風險模型與「護腦麻醉包（BIS 40-60、減嗎啡阻斷、避開 BZD/Atropine、Dexmedetomidine 輔助）」。
   - 內建床邊 2 分鐘 **4AT 譫妄篩檢表**（改作自 4AT © 2011–2014 Alasdair MacLullich et al., CC BY 4.0），以及 **Apfel (PONV)**、**圍術期 OSA 呼吸道風險快篩**（附 `stopbang.ca` 官方連結）與 **RCRI**。
4. **💉 超音波周邊神經阻斷導管 (CPNB) & 多模式止痛 (MMA)**
   - 依手術術式（TKA 人工膝關節、肩關節、髖關節/股骨骨折、胸腔/乳房、腹部大手術、足踝）推薦保留肌力阻斷方案（如內收肌管導管 ACB + IPACK、PENG Block）。
   - 內建 **CPNB Bolus + 持續幫浦安全檢核**，一鍵匯入 **LAST 局麻藥毒性儀表板**，並即時連動 **抗凝血停藥安全窗決策樹**。
5. **🤖 跨分頁副駕駛風險雷達 & 智慧 SBAR / ERAS 檢核**
   - 100% 離線規則引擎跨分頁整合所有風險警訊，一鍵產出個人化去識別化 **智慧 SBAR / APS 交班單**、**高齡家屬術前安心提醒卡** 與 **ERAS 48h 護腦檢核表**。

---

## 獨立非官方聲明、授權與免責

本工具為完全獨立開發之免費開源臨床參考專案，與 McGraw-Hill、ASRA Pain Medicine、NYSORA、MHAUS、AHA、DAS、UHN (STOP-Bang) 及各藥廠無任何隸屬或背書關係。本系統非核准醫療器材軟體（Non-SaMD），不可取代醫師之獨立臨床判斷。所有臨床數值與病例日誌均預設 100% 本地離線儲存，請嚴格遵守去識別化原則，切勿輸入任何病患個人可識別資料。
