'use strict';
// #139: detect the retired personal workplace street line without storing it
// in plaintext. Candidates "<number> <word> Pkwy|Parkway" are normalized and
// compared by SHA-256. Never print a matched value.
const crypto = require('node:crypto');

const RETIRED_STREET_SHA256 = '91458aaaba07bedf7a34c94605d21febf3271b58d2d659fae56359961dcaf864';
const STREET_CANDIDATE = /\b(\d{3,6})\s+([A-Za-z]+)\s+(?:Pkwy|Parkway)\b/gi;

function containsRetiredWorkplaceAddress(text) {
  for (const m of String(text).matchAll(STREET_CANDIDATE)) {
    const line = m[1] + ' ' + m[2].toLowerCase() + ' pkwy';
    if (crypto.createHash('sha256').update(line).digest('hex') === RETIRED_STREET_SHA256) return true;
  }
  return false;
}

module.exports = {containsRetiredWorkplaceAddress};
