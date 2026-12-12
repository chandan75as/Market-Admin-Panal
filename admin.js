const firebaseConfig = {
  apiKey: "AIzaSyDJpAJnpDwmgoTKFQfPcM-_viLC_2PsIBs",
  authDomain: "baharagora-market.firebaseapp.com",
  projectId: "baharagora-market",
  storageBucket: "baharagora-market.firebasestorage.app",
  messagingSenderId: "880763988361",
  appId: "1:880763988361:web:987f88ff6ee4acba955958",
  measurementId: "G-7J2D6YGGJY"
};

// Authorized Founder / Super Admin Emails (plus Firestore admins/{uid} fallback)
const ADMIN_EMAILS = [
  "baharagoramarket@gmail.com",
  "admin@baharagoramarket.com"
];

if (!firebase.apps.length) {
  firebase.initializeApp(firebaseConfig);
}

const auth = firebase.auth();
const db = firebase.firestore();

const BGA = {
  user: null,
  isAuthorized: false,
  lang: localStorage.getItem("bga_lang") || "en",
  stores: [],
  orders: [],
  users: [],
  riders: [],
  unsubs: [],

  loadCache() {
    try {
      const s = localStorage.getItem("bga_stores");
      const o = localStorage.getItem("bga_orders");
      const u = localStorage.getItem("bga_users");
      const r = localStorage.getItem("bga_riders");
      if (s) this.stores = JSON.parse(s);
      if (o) this.orders = JSON.parse(o);
      if (u) this.users = JSON.parse(u);
      if (r) this.riders = JSON.parse(r);
    } catch (e) {}
  },

  saveCache() {
    try {
      localStorage.setItem("bga_stores", JSON.stringify(this.stores));
      localStorage.setItem("bga_orders", JSON.stringify(this.orders));
      localStorage.setItem("bga_users", JSON.stringify(this.users));
      localStorage.setItem("bga_riders", JSON.stringify(this.riders));
    } catch (e) {}
  },

  clearCache() {
    localStorage.removeItem("bga_stores");
    localStorage.removeItem("bga_orders");
    localStorage.removeItem("bga_users");
    localStorage.removeItem("bga_riders");
    this.stores = [];
    this.orders = [];
    this.users = [];
    this.riders = [];
  },

  t(en, hi) {
    return this.lang === "hi" ? hi : en;
  },

  toggleLang() {
    this.lang = this.lang === "en" ? "hi" : "en";
    localStorage.setItem("bga_lang", this.lang);
    if (typeof window.onBgaUpdate === "function") window.onBgaUpdate();
  },

  async signInGoogle() {
    const provider = new firebase.auth.GoogleAuthProvider();
    return auth.signInWithPopup(provider);
  },

  async logout() {
    this.unsubs.forEach((fn) => { try { fn(); } catch (e) {} });
    this.unsubs = [];
    this.clearCache();
    await auth.signOut();
    window.location.href = "index.html";
  },

  async checkAdminAccess(user) {
    if (!user) return false;
    const email = (user.email || "").toLowerCase();
    if (ADMIN_EMAILS.map(e => e.toLowerCase()).includes(email)) {
      return true;
    }
    try {
      const doc = await db.collection("admins").doc(user.uid).get();
      if (doc.exists && doc.data().active !== false) return true;
    } catch (e) {}
    return false;
  },

  startListeners() {
    this.unsubs.forEach((fn) => { try { fn(); } catch (e) {} });
    this.unsubs = [];

    this.unsubs.push(
      db.collection("stores").onSnapshot((snap) => {
        const arr = [];
        snap.forEach(d => arr.push({ id: d.id, ...d.data() }));
        this.stores = arr;
        this.saveCache();
        if (typeof window.onBgaUpdate === "function") window.onBgaUpdate();
      })
    );

    this.unsubs.push(
      db.collection("orders").onSnapshot((snap) => {
        const arr = [];
        snap.forEach(d => arr.push({ id: d.id, ...d.data() }));
        arr.sort((a, b) => (b.ts || 0) - (a.ts || 0));
        this.orders = arr;
        this.saveCache();
        if (typeof window.onBgaUpdate === "function") window.onBgaUpdate();
      })
    );

    this.unsubs.push(
      db.collection("users").onSnapshot((snap) => {
        const arr = [];
        snap.forEach(d => arr.push({ id: d.id, ...d.data() }));
        this.users = arr;
        this.saveCache();
        if (typeof window.onBgaUpdate === "function") window.onBgaUpdate();
      })
    );

    this.unsubs.push(
      db.collection("riders").onSnapshot((snap) => {
        const arr = [];
        snap.forEach(d => arr.push({ id: d.id, ...d.data() }));
        this.riders = arr;
        this.saveCache();
        if (typeof window.onBgaUpdate === "function") window.onBgaUpdate();
      })
    );
  },

  init(options = {}) {
    this.loadCache();
    if (typeof window.onBgaUpdate === "function") window.onBgaUpdate();

    auth.onAuthStateChanged(async (user) => {
      const isLoginPage = Boolean(options.isLoginPage);
      if (!user) {
        this.user = null;
        this.isAuthorized = false;
        if (!isLoginPage) {
          window.location.href = "index.html";
        } else if (typeof window.onAdminAuth === "function") {
          window.onAdminAuth(null, false);
        }
        return;
      }

      const allowed = await this.checkAdminAccess(user);
      this.user = user;
      this.isAuthorized = allowed;

      if (!allowed) {
        if (!isLoginPage) {
          await auth.signOut();
          window.location.href = "index.html?unauthorized=1";
          return;
        }
        if (typeof window.onAdminAuth === "function") window.onAdminAuth(user, false);
        return;
      }

      if (isLoginPage) {
        window.location.href = "dashboard.html";
        return;
      }

      if (typeof window.onAdminAuth === "function") window.onAdminAuth(user, true);
      this.startListeners();
    });
  },

  openLogoModal() {
    const m = document.getElementById("logoModal");
    if (m) m.classList.add("open");
  },

  closeLogoModal() {
    const m = document.getElementById("logoModal");
    if (m) m.classList.remove("open");
  }
};
