// =====================================================================
//  ADAPTADOR FIREBASE -> FLEXGRID CITY
//  El juego habla con "window.claude.use('db' | 'user' | 'room')".
//  Este archivo implementa esas tres piezas con Firebase (Firestore +
//  acceso anónimo), para poder alojar el juego en GitHub Pages.
//  Colecciones que usa (con el prefijo "fg_" para poder compartir el
//  mismo proyecto de Firebase con Shell City sin mezclar datos):
//    fg_players/{uid}   ficha de cada equipo (nombre, avatar, progreso, ayuda, log)
//    fg_presence/{uid}  quién está jugando ahora y en qué misión
//    fg_reacts/{uid}    última reacción enviada a la pantalla
//    fg_live/state      aviso del profesor, ronda y reto finalizado
// =====================================================================
(function () {
  "use strict";
  const cfg = window.FLEXGRID_FIREBASE;
  const PREFIX = (cfg && cfg.collectionPrefix) || "fg_";
  const P = (path) => PREFIX + path;
  if (!cfg || !cfg.apiKey || /^PEGA/.test(cfg.apiKey) || !window.firebase) {
    console.info("FlexGrid City: sin configuración de Firebase, modo un jugador.");
    return;
  }

  firebase.initializeApp(cfg);
  const auth = firebase.auth();
  const fs = firebase.firestore();

  // Sesión: anónima para los alumnos; el profesor puede entrar con Google.
  const ready = new Promise((resolve) => {
    let done = false;
    auth.onAuthStateChanged((u) => {
      if (done) return;
      if (u) { done = true; resolve(u); }
      else auth.signInAnonymously().catch((e) => { console.error(e); done = true; resolve(null); });
    });
  });
  const isTeacher = (u) =>
    !!(u && !u.isAnonymous && u.email && cfg.teacherEmail &&
       u.email.toLowerCase() === String(cfg.teacherEmail).toLowerCase());

  const clean = (d) => JSON.parse(JSON.stringify(d === undefined ? null : d));
  const mapErr = (e) => {
    const c = e && e.code ? String(e.code) : "";
    if (c.includes("permission-denied") || c.includes("not-found")) return "invalid_argument";
    if (c.includes("unavailable")) return "unavailable";
    if (c.includes("resource-exhausted")) return "resource_exhausted";
    return "unavailable";
  };
  const fail = (e) => Promise.reject({ code: mapErr(e), message: e && e.message });
  const snapDoc = (s) => ({ id: s.id, exists: s.exists, data: () => (s.exists ? s.data() : undefined), metadata: { fromCache: s.metadata.fromCache, hasPendingWrites: s.metadata.hasPendingWrites } });

  // ------------------------------------------------------------- db
  function docApi(path) {
    const r = fs.doc(P(path));
    return {
      id: r.id, path,
      get: () => r.get().then(snapDoc, fail),
      set: (d) => r.set(clean(d)).catch(fail),
      update: (d) => r.update(clean(d)).catch(fail),
      delete: () => r.delete().catch(fail),
      onSnapshot: (next, err) => {
        let un = () => {};
        ready.then(() => { un = r.onSnapshot((s) => next(snapDoc(s)), (e) => err && err({ code: mapErr(e), message: e.message })); });
        return () => un();
      },
      collection: (sub) => colApi(path + "/" + sub)
    };
  }
  function colApi(path) {
    const c = fs.collection(P(path));
    const wrapQ = (s) => ({ docs: s.docs.map(snapDoc), size: s.size, empty: s.empty, metadata: { fromCache: s.metadata.fromCache, hasPendingWrites: s.metadata.hasPendingWrites },
      docChanges: () => s.docChanges().map((ch) => ({ type: ch.type, doc: snapDoc(ch.doc), oldIndex: ch.oldIndex, newIndex: ch.newIndex })) });
    return {
      path,
      doc: (id) => docApi(path + "/" + (id || c.doc().id)),
      add: (d) => c.add(clean(d)).then((r) => docApi(path + "/" + r.id), fail),
      get: () => c.get().then(wrapQ, fail),
      onSnapshot: (next, err) => {
        let un = () => {};
        ready.then(() => { un = c.onSnapshot((s) => next(wrapQ(s)), (e) => err && err({ code: mapErr(e), message: e.message })); });
        return () => un();
      }
    };
  }
  const db = {
    doc: (p) => { const r = docApi(p); return { ...r, get: () => ready.then(() => r.get()), set: (d) => ready.then(() => r.set(d)), update: (d) => ready.then(() => r.update(d)), delete: () => ready.then(() => r.delete()) }; },
    collection: colApi
  };

  // ----------------------------------------------------------- user
  const user = {
    id: () => ready.then((u) => (u ? u.uid : null)),
    isOwner: () => ready.then(isTeacher),
    canEdit: () => ready.then(isTeacher),
    can: () => Promise.resolve(null),
    me: () => ready.then((u) => ({ id: u ? u.uid : null, name: "", avatarUrl: "", color: "#888", email: null, isOwner: isTeacher(u), canEdit: isTeacher(u) })),
    profiles: (ids) => Promise.resolve(Object.fromEntries([].concat(ids).map((id) => [id, { id, name: "", avatarUrl: "", color: "#888", email: null, isMe: false, guest: false }])))
  };

  // ----------------------------------------------------------- room
  const STALE = 100000; // un alumno cuenta como "jugando ahora" si dio señales en los últimos 100 s
  let presenceObj = {}, presTimer = null, peers = [];
  async function writePresence() {
    const u = await ready; if (!u) return;
    await fs.doc(P("presence/" + u.uid)).set({ p: clean(presenceObj), t: Date.now() }).catch(() => {});
  }
  window.addEventListener("pagehide", () => { ready.then((u) => { if (u && presTimer) fs.doc(P("presence/" + u.uid)).set({ p: clean(presenceObj), t: 0 }).catch(() => {}); }); });
  const room = {
    presence: async (patch) => {
      for (const k in patch) { if (patch[k] === null) delete presenceObj[k]; else presenceObj[k] = patch[k]; }
      await writePresence();
      if (!presTimer) presTimer = setInterval(writePresence, 45000);
    },
    peers: () => peers,
    onPeers: (fn, err) => {
      let un = () => {}, docs = [], me = null;
      const emit = () => {
        const now = Date.now();
        peers = docs.filter((x) => now - (x.t || 0) < STALE).map((x) => ({ peer: x.id, by: x.id, isMe: x.id === me, sameTab: x.id === me, kind: "viewer", guest: false, presence: x.p || {}, updatedAt: x.t || 0 }));
        fn({ peers, joined: [], left: [], updated: [] });
      };
      const iv = setInterval(emit, 30000);
      ready.then((u) => {
        me = u ? u.uid : null;
        un = fs.collection(P("presence")).onSnapshot((s) => { docs = s.docs.map((d) => ({ id: d.id, ...d.data() })); emit(); },
          (e) => err && err({ code: "upstream_error", message: e.message }));
      });
      return () => { clearInterval(iv); un(); };
    },
    emit: async (topic, data) => {
      const u = await ready; if (!u) return;
      await fs.doc(P("reacts/" + u.uid)).set({ topic, data: clean(data), t: Date.now() }).catch(() => {});
    },
    on: (topic, fn, err) => {
      const start = Date.now(); let un = () => {};
      ready.then(() => {
        un = fs.collection(P("reacts")).onSnapshot((s) => {
          s.docChanges().forEach((ch) => {
            if (ch.type === "removed") return;
            const d = ch.doc.data();
            if (d && d.topic === topic && d.t > start) fn({ topic, data: d.data, by: ch.doc.id, peer: ch.doc.id, isMe: false, sameTab: false, kind: "viewer", guest: false });
          });
        }, (e) => err && err({ code: "upstream_error", message: e.message }));
      });
      return () => un();
    },
    connected: () => true,
    onConnection: (fn) => { setTimeout(() => fn(true)); return () => {}; }
  };

  window.claude = { use: (name) => Promise.resolve({ db, user, room }[name] || null) };

  // -------------------------------------- botón "Soy el profesor" en la pantalla del aula
  function teacherButton() {
    const old = document.getElementById("fbTeacher");
    const isScreenPage = window.FLEXGRID_MODE === "pantalla" || location.hash === "#pantalla";
    if (!isScreenPage) { if (old) old.remove(); return; }
    ready.then((u) => {
      if (isTeacher(u) || document.getElementById("fbTeacher")) return;
      const b = document.createElement("button");
      b.id = "fbTeacher"; b.className = "btn-ghost small";
      b.textContent = "Soy el profesor: entrar con Google";
      b.style.cssText = "position:fixed;right:16px;bottom:16px;z-index:60;background:#140f27";
      b.onclick = () => {
        auth.signInWithPopup(new firebase.auth.GoogleAuthProvider())
          .then((r) => { if (!isTeacher(r.user)) alertBox("Esa cuenta no es la del profesor configurada en firebase-config.js."); location.reload(); })
          .catch((e) => alertBox("No se ha podido entrar: " + e.message));
      };
      document.body.appendChild(b);
    });
  }
  function alertBox(t) { const s = document.getElementById("scStatus"); if (s) s.textContent = t; }
  window.addEventListener("hashchange", teacherButton);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", teacherButton); else teacherButton();
})();
