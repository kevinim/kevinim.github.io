'use strict';
// No state inferred from a ZIP or a statewide rectangle: the geocoder must explicitly confirm TX.
// Coordinates are used only to reject obviously misplaced geocoder responses.
function isTexasGeocode(c){
 const region=String(c?.attributes?.Region||'').trim().toUpperCase(),p=c?.location;
 return (region==='TX'||region==='TEXAS')
  &&Number.isFinite(p?.x)&&Number.isFinite(p?.y)
  &&p.x>=-106.7&&p.x<=-93.45&&p.y>=25.8&&p.y<=36.55;
}
// A unit-bearing request cannot be validated by a building-only PointAddress.
// Preserve the result only as a reference until Esri returns the same unit.
function residentialUnit(value){
 const m=/(?:\b(?:APT|APARTMENT|UNIT|SUITE|STE)\.?\s*|#\s*)([A-Z0-9]+(?:-[A-Z0-9]+)?)(?=\b|[,;]|$)/i.exec(String(value||''));
 return m?m[1].replace(/[^A-Z0-9]/gi,'').toUpperCase():null;
}
// Confidence score and ZIP cannot substitute for a matching civic house number.
function streetNumber(value){
 const m=/^\s*(\d{1,6}[A-Z]?)\b/i.exec(String(value||''));
 return m?m[1].toUpperCase():null;
}
// A five-digit civic number at the start is not a postal ZIP.
function trailingZip(value){
 // Autocomplete text ends in ", USA"; it must not hide the typed ZIP.
 const text=String(value||'').trim().replace(/[\s,]+(?:USA|UNITED STATES)\.?$/i,'');
 const m=/(?:^|[\s,])(\d{5})(?:-\d{4})?\s*$/.exec(text);
 return m?m[1]:null;
}
// A matching civic number is insufficient when Esri returns a different road.
// Compare the complete road name: numbered roads (County Road 123 / 124),
// trailing directions (Dr N / Dr S) and words after a suffix are significant.
// Ambiguous street comparison stays reference-only.
const ROAD_ALIASES=Object.freeze({
 NORTH:'N',SOUTH:'S',EAST:'E',WEST:'W',
 STREET:'ST',ROAD:'RD',DRIVE:'DR',LANE:'LN',AVENUE:'AVE',
 BOULEVARD:'BLVD',PARKWAY:'PKWY',COURT:'CT',CIRCLE:'CIR',
 PLACE:'PL',TRAIL:'TRL',TERRACE:'TER',HIGHWAY:'HWY',
 ROUTE:'RTE',CROSSING:'XING',ALLEY:'ALY',
 COVE:'CV',POINT:'PT',BEND:'BND',RIDGE:'RDG',CREEK:'CRK',SQUARE:'SQ',
 HOLLOW:'HOLW',VIEW:'VW',GROVE:'GRV',GLEN:'GLN',PLAZA:'PLZ',
 EXPRESSWAY:'EXPY',FREEWAY:'FWY'
});
const UNIT_TEXT=/(?:\b(?:APT|APARTMENT|UNIT|SUITE|STE)\b|\b(?:BLDG|BUILDING)\b\.?\s*#?\s*(?:[A-Z]?\d+[A-Z]?|[A-Z])\b|#).*$/i;
function addressTokens(value){
 return String(value||'').toUpperCase().replace(/[^A-Z0-9]+/g,' ')
  .trim().split(/\s+/).filter(Boolean).map(t=>ROAD_ALIASES[t]||t);
}
// {street,rest}: tokens of the first comma segment without the house number or
// unit, and tokens of what follows it (city, state, ZIP).
function addressParts(value){
 const segments=String(value||'').split(',');
 const first=segments[0].replace(UNIT_TEXT,'');
 const match=/^\s*\d{1,6}[A-Z]?\s+(.+)$/i.exec(first);
 return {street:match?addressTokens(match[1]):[],
  rest:addressTokens(segments.slice(1).map(x=>x.replace(UNIT_TEXT,'')).join(' '))};
}
function cityTokens(rest){
 const end=rest.findIndex(t=>t==='TX'||t==='TEXAS'||/^\d{5}$/.test(t));
 return end===-1?rest:rest.slice(0,end);
}
const startsWith=(tokens,prefix)=>prefix.every((t,i)=>tokens[i]===t);
// Tokens typed after the road without a comma may only be the returned city,
// state and ZIP; anything else means that the road itself is different.
function streetMatches(requested,returned){
 if(!requested.street.length||!returned.street.length||!returned.rest.length||
    !startsWith(requested.street,returned.street))return false;
 let extra=requested.street.slice(returned.street.length);
 const city=cityTokens(returned.rest);
 if(city.length&&startsWith(extra,city))extra=extra.slice(city.length);
 return /^(?:TX|TEXAS)?\s?(?:\d{5}(?: \d{4})?)?$/.test(extra.join(' '));
}
// A street typed without any city keeps the existing choice-list behavior; a
// typed city that differs from the returned one must not be silently replaced.
function cityMatches(requested,returned){
 const typed=cityTokens(requested.rest.length&&cityTokens(requested.rest).length
  ?requested.rest:requested.street.slice(returned.street.length));
 const city=cityTokens(returned.rest);
 return !typed.length||(typed.length===city.length&&startsWith(typed,city));
}
// Includes a bare unit typed as its own segment ("100 Main St, 204, Allen").
function mentionsUnit(value){
 return UNIT_TEXT.test(String(value||''))||/,\s*(?:\d{1,4}[A-Z]?|[A-Z]\d{1,4})\s*,/i.test(String(value||''));
}
function residentialBuilding(value){
 const m=/\b(?:BLDG|BUILDING)\b\.?\s*#?\s*([A-Z]?\d+[A-Z]?|[A-Z])\b/i.exec(String(value||''));
 return m?m[1].toUpperCase():null;
}
// A high-score road interpolation is still not a building / apartment placement.
function assessResidentialGeocode(requestedAddress,c){
 const a=c?.attributes||{},type=String(a.Addr_type||''),score=c?.score;
 const requestedUnit=residentialUnit(requestedAddress);
 const requestedNumber=streetNumber(requestedAddress);
 const returnedNumbers=[c?.address,a.Match_addr].map(streetNumber).filter(Boolean);
 const requested=addressParts(requestedAddress);
 const returned=[c?.address,a.Match_addr].filter(Boolean).map(addressParts);
 const requestedBuilding=residentialBuilding(requestedAddress);
 const returnedBuildings=[c?.address,a.Match_addr].map(residentialBuilding).filter(Boolean);
 const returnedUnits=[c?.address,a.Match_addr].map(residentialUnit).filter(Boolean);
 const inputZip=trailingZip(requestedAddress);
 const returnedZips=[a.Postal,c?.address].map(trailingZip).filter(Boolean);
 const candidateZip=returnedZips[0]||null;
 let reason=null;
 if(!c?.location||!Number.isFinite(c.location.x)||!Number.isFinite(c.location.y))reason='좌표를 확인하지 못했습니다.';
 else if(!isTexasGeocode(c))reason='텍사스 주와 좌표를 확인할 수 없습니다.';
 else if(!requestedNumber)reason='주거지 번지수를 확인할 수 없습니다.';
 else if(!returnedNumbers.length||returnedNumbers.some(n=>n!==requestedNumber))
  reason='입력한 주거지 번지수와 검색 결과가 일치하지 않습니다.';
 else if(!returned.length||returned.some(x=>!streetMatches(requested,x)))
  reason='입력한 도로명과 검색 결과 도로명이 일치하지 않습니다.';
 else if(returnedZips.length>1&&new Set(returnedZips).size>1)
  reason='검색 결과의 ZIP 정보가 서로 일치하지 않습니다.';
 else if(inputZip&&(!candidateZip||inputZip!==candidateZip))reason='입력 ZIP과 검색 결과 ZIP이 일치하지 않습니다.';
 else if(!inputZip&&returned.some(x=>!cityMatches(requested,x)))
  reason='입력한 도시와 검색 결과 도시가 일치하지 않습니다. ZIP을 포함해 다시 검색하세요.';
 else if(!Number.isFinite(score)||score<95)reason='주소 일치도가 95점 미만입니다.';
 else if(!['PointAddress','Subaddress'].includes(type))reason='건물 또는 호수 단위 주소가 아닌 추정 위치입니다.';
 else if(mentionsUnit(requestedAddress)&&!requestedUnit)reason='아파트 호수 입력이 불완전합니다.';
 else if(requestedUnit&&type!=='Subaddress')reason='입력한 호수와 일치하는 세부 주소 좌표가 확인되지 않았습니다.';
 else if(requestedUnit&&!returnedUnits.includes(requestedUnit))reason='검색 결과에서 동일한 아파트 호수를 확인하지 못했습니다.';
 else if(requestedBuilding&&!returnedBuildings.includes(requestedBuilding))reason='검색 결과에서 동일한 아파트 건물 번호를 확인하지 못했습니다.';
 return {usableForSchoolCandidate:reason===null,reason,score:Number.isFinite(score)?score:null,matchType:type||null,matchedZip:candidateZip};
}
// Prefer precisely matched residences, keep distinct Texas results, and avoid picking one
// of two nearly tied houses automatically. Manual selection does NOT verify school enrollment.
function rankTexasHomeCandidates(requestedAddress,raw){
 const score=c=>Number.isFinite(c?.score)?c.score:-1;
 const quality=c=>assessResidentialGeocode(requestedAddress,c).usableForSchoolCandidate;
 const seen=new Set();
 const candidates=(Array.isArray(raw)?raw:[]).filter(isTexasGeocode).sort((a,b)=>
  Number(quality(b))-Number(quality(a))||score(b)-score(a)
 ).filter(c=>{
  const key=String(c.address||'').trim().toUpperCase().replace(/\s+/g,' ');
  if(!key||seen.has(key))return false;
  seen.add(key);return true;
 }).slice(0,5);
 const first=candidates[0],second=candidates[1];
 const requiresSelection=!!(first&&second&&(
  !quality(first)||(quality(second)&&score(second)>=score(first)-2)
 ));
 return {candidates,requiresSelection};
}
// The address that a person confirms by choosing it from the list. "700 Coleman St"
// may be N or S; the choice answers that, so quality is judged against the chosen text.
// A different house number, unit or building is not answered by it: the typed text stays.
function confirmedHomeAddress(typedAddress,c){
 const typed=String(typedAddress||'').trim(),chosen=String(c?.address||'').trim();
 const same=read=>read(typed)===read(chosen);
 return same(streetNumber)&&same(residentialUnit)&&same(residentialBuilding)&&
  !(mentionsUnit(typed)&&!residentialUnit(typed)&&!residentialBuilding(typed))&&
  assessResidentialGeocode(chosen,c).usableForSchoolCandidate?chosen:typed;
}
if(typeof module!=='undefined')module.exports={isTexasGeocode,residentialUnit,assessResidentialGeocode,rankTexasHomeCandidates,confirmedHomeAddress};
