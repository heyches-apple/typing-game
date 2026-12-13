// ===== MODULE: util =====
// Purpose:    tiny shared helpers
// Public API: util.esc(s)  -> HTML-escaped string
//             util.uuid()  -> id string (crypto.randomUUID when available)
// Depends on: none
// Spec:       HANDOFF §6.2 (UUIDs for exerciseId / levelRunId)
(() => {
'use strict';

function esc(s) {
  return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}

function uuid() {
  try { if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID(); }
  catch (_) { /* fall through */ }
  return 'id-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
}

KW.util = Object.freeze({ esc, uuid });
})();
