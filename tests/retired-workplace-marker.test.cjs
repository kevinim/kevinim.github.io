'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {containsRetiredWorkplaceAddress}=require('../scripts/retired-workplace-marker.cjs');

test('retired workplace detector ignores unrelated parkway addresses',()=>{
 for(const s of ['100 Example Pkwy, Plano','1234 Example Ln, Plano, TX 75024','5000 Legacy Parkway','',null])
  assert.equal(containsRetiredWorkplaceAddress(s),false);
});
test('detector source stores only a hash, never the plaintext street line',()=>{
 const src=fs.readFileSync(require.resolve('../scripts/retired-workplace-marker.cjs'),'utf8');
 assert.match(src,/RETIRED_STREET_SHA256 = '[0-9a-f]{64}'/);
 assert.equal(containsRetiredWorkplaceAddress(src),false);
});
