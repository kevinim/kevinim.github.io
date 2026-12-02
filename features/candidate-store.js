/* Home-candidate comparison storage (browser-local only, 2026-12-02).
 * Saved ONLY after the explicit "집 비교함에 추가" action or an edit to an
 * already-added candidate; typing/searching an address never writes here.
 * Stored: address, typed address (kept for Allen apartment-split fail-closed
 * checks), map point, geocode-quality flags, user-entered minutes and rent
 * notes. NOT stored: school assignment results, parcel/official review state
 * (always recomputed live so stale assignments can never be shown).
 */
(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.CandidateStore = api;
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';
  const KEY = 'tx-dashboard-candidates-v1';
  const MAX = 3;
  const TRAVEL = ['commute', 'church', 'ballet'];
  const FEES = ['included', 'separate'];
  function int(value, min, max) {
    if (value === null || value === undefined || String(value).trim() === '') return null;
    const n = Number(value);
    return Number.isInteger(n) && n >= min && n <= max ? n : null;
  }
  function text(value, max) {
    const s = String(value ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim();
    return s && s.length <= max ? s : '';
  }
  function normalizeQuality(q) {
    if (!q || typeof q !== 'object') return null;
    return {
      usableForSchoolCandidate: q.usableForSchoolCandidate === true,
      reason: typeof q.reason === 'string' ? q.reason.slice(0, 80) : null,
      score: Number.isFinite(q.score) ? q.score : null,
      matchType: typeof q.matchType === 'string' ? q.matchType.slice(0, 40) : null,
      matchedZip: /^[0-9]{5}$/.test(String(q.matchedZip || '')) ? String(q.matchedZip) : null
    };
  }
  function normalizeNotes(n) {
    const notes = n && typeof n === 'object' ? n : {};
    return {
      monthlyRent: int(notes.monthlyRent, 1, 30000),
      deposit: int(notes.deposit, 0, 60000),
      monthlyFees: int(notes.monthlyFees, 0, 5000),
      feesIncluded: FEES.includes(notes.feesIncluded) ? notes.feesIncluded : null,
      photosReviewed: notes.photosReviewed === true
    };
  }
  // DFW-scale sanity box; a point outside cannot be a dashboard candidate.
  function validPoint(ll) {
    return Array.isArray(ll) && ll.length === 2 && ll.every(Number.isFinite) &&
      ll[0] > 31.5 && ll[0] < 34.5 && ll[1] > -98.5 && ll[1] < -95.5;
  }
  function normalizeCandidates(value) {
    if (!Array.isArray(value)) return [];
    const seen = new Set(), out = [];
    for (const c of value) {
      if (out.length === MAX) break;
      if (!c || typeof c !== 'object') continue;
      const address = text(c.address, 200);
      const key = address.replace(/\s+/g, ' ').toLocaleLowerCase('en-US');
      if (!address || seen.has(key) || !validPoint(c.ll)) continue;
      seen.add(key);
      const minutes = {};
      for (const k of TRAVEL) minutes[k] = int(c.travelMinutes?.[k], 1, 240);
      out.push({
        address,
        typedAddress: text(c.typedAddress, 200) || address,
        ll: [c.ll[0], c.ll[1]],
        geocodeQuality: normalizeQuality(c.geocodeQuality),
        parcel: null, officialReview: null, officialDraft: null,
        travelMinutes: minutes,
        homeNotes: normalizeNotes(c.homeNotes)
      });
    }
    return out;
  }
  function browserStorage() {
    try { return typeof window !== 'undefined' && window.localStorage ? window.localStorage : null; }
    catch (_) { return null; }
  }
  function load(storage = browserStorage()) {
    try { return normalizeCandidates(JSON.parse(storage?.getItem(KEY) || '[]')); }
    catch (_) { return []; }
  }
  function save(items, storage = browserStorage()) {
    if (!storage) return false;
    try {
      const list = normalizeCandidates(items);
      if (!list.length) storage.removeItem(KEY);
      else storage.setItem(KEY, JSON.stringify(list));
      return true;
    } catch (_) { return false; }
  }
  function clear(storage = browserStorage()) {
    try { storage?.removeItem(KEY); return true; } catch (_) { return false; }
  }
  return { KEY, MAX, normalizeCandidates, normalizeNotes, load, save, clear };
});
