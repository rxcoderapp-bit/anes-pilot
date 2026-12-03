/**
 * AnesPilot - Cloud Sync & Google Auth Service
 * Powered by Google Firebase (v10 Modular SDK)
 * Supports Offline-First data synchronization across phones, tablets, and PCs.
 */

// Default Firebase Configuration for AnesPilot
const DEFAULT_FIREBASE_CONFIG = {
  apiKey: "AIzaSyCfqiHXlkg8LL9MUf9uEZYCP_jaXLQl8jc",
  authDomain: "anes-pilot.firebaseapp.com",
  projectId: "anes-pilot",
  storageBucket: "anes-pilot.firebasestorage.app",
  messagingSenderId: "713624096054",
  appId: "1:713624096054:web:47358fbb4835b7558d7797",
  measurementId: "G-CKQGY29D97"
};

class CloudSyncService {
  constructor() {
    this.app = null;
    this.auth = null;
    this.db = null;
    this.currentUser = null;
    this.syncStatus = "offline"; // 'offline', 'connected', 'syncing', 'error'
    this.authListeners = [];
    this.syncListeners = [];
    this.lastSyncTime = localStorage.getItem("anes_last_sync_time") || null;
  }

  getConfig() {
    try {
      const custom = localStorage.getItem("anes_firebase_config");
      if (custom) return JSON.parse(custom);
    } catch (e) {}
    return DEFAULT_FIREBASE_CONFIG;
  }

  saveConfig(config) {
    localStorage.setItem("anes_firebase_config", JSON.stringify(config));
    // Re-initialize
    this.app = null;
    this.auth = null;
    this.db = null;
    return this.init();
  }

  async init() {
    try {
      if (!navigator.onLine) {
        this.setSyncStatus("offline");
        return false;
      }

      // Dynamically load Firebase modules to preserve 100% offline capability
      const { initializeApp } = await import("https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js");
      const { getAuth, onAuthStateChanged, GoogleAuthProvider, signInWithPopup, signOut } = await import("https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js");
      const { getFirestore, doc, getDoc, setDoc, serverTimestamp, increment } = await import("https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js");

      this.firebaseModules = {
        GoogleAuthProvider,
        signInWithPopup,
        signOut,
        doc,
        getDoc,
        setDoc,
        serverTimestamp,
        increment
      };

      const config = this.getConfig();
      this.app = initializeApp(config);
      this.auth = getAuth(this.app);
      this.db = getFirestore(this.app);

      // Silently record anonymous site pageview (non-blocking, zero PII)
      this.recordPageView().catch(() => {});

      onAuthStateChanged(this.auth, async (user) => {
        this.currentUser = user;
        if (user) {
          this.setSyncStatus("connected");
          this.notifyAuthListeners(user);
          // Auto sync on login
          await this.pullAndMerge();
        } else {
          this.setSyncStatus("offline");
          this.notifyAuthListeners(null);
        }
      });

      return true;
    } catch (err) {
      console.warn("[CloudSync] Firebase initialization in local mode:", err);
      this.setSyncStatus("offline");
      return false;
    }
  }

  async loginWithGoogle() {
    if (!this.auth) {
      const initialized = await this.init();
      if (!initialized || !this.auth) {
        throw new Error("請先設定您的 Firebase 金鑰（或確認網路已連線）。");
      }
    }

    const { GoogleAuthProvider, signInWithPopup } = this.firebaseModules;
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });

    try {
      this.setSyncStatus("syncing");
      const result = await signInWithPopup(this.auth, provider);
      this.currentUser = result.user;
      this.setSyncStatus("connected");
      this.notifyAuthListeners(this.currentUser);
      await this.pullAndMerge();
      return result.user;
    } catch (error) {
      this.setSyncStatus("error");
      console.error("Google Login Error:", error);
      throw error;
    }
  }

  async logout() {
    if (this.auth && this.firebaseModules?.signOut) {
      await this.firebaseModules.signOut(this.auth);
    }
    this.currentUser = null;
    this.setSyncStatus("offline");
    this.notifyAuthListeners(null);
  }

  async pullAndMerge() {
    if (!this.currentUser || !this.db) return null;

    try {
      this.setSyncStatus("syncing");
      const { doc, getDoc, setDoc } = this.firebaseModules;
      const userRef = doc(this.db, "users", this.currentUser.uid);
      const snapshot = await getDoc(userRef);

      let localCases = JSON.parse(localStorage.getItem("anes_cases") || "[]");
      let localDrugs = JSON.parse(localStorage.getItem("anes_custom_infusion_drugs") || "{}");

      if (snapshot.exists()) {
        const cloudData = snapshot.data();
        const cloudCases = cloudData.cases || [];
        const cloudDrugs = cloudData.customDrugs || {};

        // Smart merge cases by ID
        const caseMap = new Map();
        cloudCases.forEach(c => caseMap.set(c.id, c));
        localCases.forEach(c => caseMap.set(c.id, c)); // Local overrides/merges
        const mergedCases = Array.from(caseMap.values()).sort((a, b) => (b.id || 0) - (a.id || 0));

        // Smart merge custom drugs
        const mergedDrugs = { ...cloudDrugs, ...localDrugs };

        localStorage.setItem("anes_cases", JSON.stringify(mergedCases));
        localStorage.setItem("anes_custom_infusion_drugs", JSON.stringify(mergedDrugs));

        // Push unified state back to cloud
        await setDoc(userRef, {
          email: this.currentUser.email,
          displayName: this.currentUser.displayName,
          photoURL: this.currentUser.photoURL,
          cases: mergedCases,
          customDrugs: mergedDrugs,
          lastSyncAt: new Date().toISOString()
        }, { merge: true });

        this.lastSyncTime = new Date().toLocaleTimeString();
        localStorage.setItem("anes_last_sync_time", this.lastSyncTime);
        this.setSyncStatus("connected");

        return { cases: mergedCases, customDrugs: mergedDrugs };
      } else {
        // First time cloud sync: push all local data to cloud
        await setDoc(userRef, {
          email: this.currentUser.email,
          displayName: this.currentUser.displayName,
          photoURL: this.currentUser.photoURL,
          cases: localCases,
          customDrugs: localDrugs,
          lastSyncAt: new Date().toISOString()
        });

        this.lastSyncTime = new Date().toLocaleTimeString();
        localStorage.setItem("anes_last_sync_time", this.lastSyncTime);
        this.setSyncStatus("connected");
        return { cases: localCases, customDrugs: localDrugs };
      }
    } catch (e) {
      console.error("[CloudSync] Pull and merge error:", e);
      this.setSyncStatus("error");
      return null;
    }
  }

  async pushCases(cases) {
    if (!this.currentUser || !this.db) return;
    try {
      this.setSyncStatus("syncing");
      const { doc, setDoc } = this.firebaseModules;
      const userRef = doc(this.db, "users", this.currentUser.uid);
      await setDoc(userRef, {
        cases: cases,
        lastSyncAt: new Date().toISOString()
      }, { merge: true });

      this.lastSyncTime = new Date().toLocaleTimeString();
      localStorage.setItem("anes_last_sync_time", this.lastSyncTime);
      this.setSyncStatus("connected");
    } catch (e) {
      console.warn("[CloudSync] pushCases error:", e);
      this.setSyncStatus("error");
    }
  }

  async pushCustomDrugs(drugs) {
    if (!this.currentUser || !this.db) return;
    try {
      this.setSyncStatus("syncing");
      const { doc, setDoc } = this.firebaseModules;
      const userRef = doc(this.db, "users", this.currentUser.uid);
      await setDoc(userRef, {
        customDrugs: drugs,
        lastSyncAt: new Date().toISOString()
      }, { merge: true });

      this.lastSyncTime = new Date().toLocaleTimeString();
      localStorage.setItem("anes_last_sync_time", this.lastSyncTime);
      this.setSyncStatus("connected");
    } catch (e) {
      console.warn("[CloudSync] pushCustomDrugs error:", e);
      this.setSyncStatus("error");
    }
  }

  setSyncStatus(status) {
    this.syncStatus = status;
    this.syncListeners.forEach(fn => fn(status, this.lastSyncTime));
  }

  onAuthChange(callback) {
    this.authListeners.push(callback);
    if (this.currentUser) callback(this.currentUser);
  }

  onSyncChange(callback) {
    this.syncListeners.push(callback);
    callback(this.syncStatus, this.lastSyncTime);
  }

  notifyAuthListeners(user) {
    this.authListeners.forEach(fn => fn(user));
  }

  // --- Anonymous Traffic & Feature Analytics (Zero PII / Zero Patient Data) ---
  getLocalDateKey() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, "0");
    const d = String(now.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  async recordPageView() {
    if (!navigator.onLine || !this.db || !this.firebaseModules?.increment) return;
    if (this._pageViewRecorded) return;
    this._pageViewRecorded = true;

    try {
      const { doc, setDoc, serverTimestamp, increment } = this.firebaseModules;
      const dateKey = this.getLocalDateKey();
      const isNewSession = !sessionStorage.getItem("anes_session_counted");
      if (isNewSession) {
        sessionStorage.setItem("anes_session_counted", "1");
      }

      const summaryRef = doc(this.db, "analytics", "summary");
      const dailyRef = doc(this.db, "analytics", `daily_${dateKey}`);

      const summaryPayload = {
        totalViews: increment(1),
        lastVisitAt: serverTimestamp(),
        version: "1.6.1"
      };
      if (isNewSession) summaryPayload.totalSessions = increment(1);

      const dailyPayload = {
        date: dateKey,
        views: increment(1),
        updatedAt: serverTimestamp()
      };
      if (isNewSession) dailyPayload.sessions = increment(1);

      await Promise.all([
        setDoc(summaryRef, summaryPayload, { merge: true }),
        setDoc(dailyRef, dailyPayload, { merge: true })
      ]);
    } catch (e) {
      // Silently ignore if Firestore analytics rules are not yet enabled
    }
  }

  async recordTabView(tabId) {
    if (!tabId) return;
    // 1. GA4 anonymous event
    try {
      if (typeof window !== "undefined" && typeof window.gtag === "function") {
        window.gtag("event", "tab_view", { tab_name: tabId });
      }
    } catch (e) {}

    // 2. Firestore aggregate counter (once per tab per session to avoid noise)
    if (!navigator.onLine || !this.db || !this.firebaseModules?.increment) return;
    try {
      const key = `anes_tab_${tabId}`;
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");

      const { doc, setDoc, increment } = this.firebaseModules;
      const summaryRef = doc(this.db, "analytics", "summary");
      await setDoc(summaryRef, {
        tabs: { [tabId]: increment(1) }
      }, { merge: true });
    } catch (e) {
      // Silently ignore
    }
  }
}

export const cloudSync = new CloudSyncService();
