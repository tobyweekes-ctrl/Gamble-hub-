/* Device storage that survives being blocked (private mode, disabled cookies): falls back to memory. */
(function (root) {
  const mem = {};
  let ls = null;
  try { const k = '__at_test'; root.localStorage.setItem(k, '1'); root.localStorage.removeItem(k); ls = root.localStorage; } catch (e) { ls = null; }
  const P = 'addedtime.';
  function get(k, def) {
    try { const v = ls ? ls.getItem(P + k) : mem[k]; return v == null ? def : JSON.parse(v); } catch (e) { return def; }
  }
  function set(k, v) {
    const s = JSON.stringify(v);
    mem[k] = s;
    try { if (ls) ls.setItem(P + k, s); } catch (e) { /* quota or blocked: memory copy is enough */ }
  }
  function del(k) {
    delete mem[k];
    try { if (ls) ls.removeItem(P + k); } catch (e) { /* nothing to do */ }
  }
  root.AT = root.AT || {};
  root.AT.store = { get, set, del, persistent: !!ls };
})(window);
