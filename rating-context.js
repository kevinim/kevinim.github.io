'use strict';
function unratedExplanation(r){
 if(!r||r.rating!=='Not Rated')return '';
 const name=String(r.officialName||r.name||'').toUpperCase();
 if(/\bJ\s*J\s*A\s*E\s*P\b|JUVENILE JUSTICE/.test(name))return '소년사법 대안교육기관';
 if(/\bD\s*A\s*E\s*P\b|DISCIPLINARY ALTERNATIVE|DISTRICT ALTERNATIVE EDUCATION PROGRAM/.test(name))return '징계 대안교육기관';
 return '';
}
// Campuses confirmed as opened too late for TEA's 2026 ratings, which use fall 2025
// enrollment. Add a campus only with a district source that it opened; a missing
// TEA row alone is never proof that a school is new.
const NEW_CAMPUSES_2026=Object.freeze([
 Object.freeze({district:'PROSPER',id:'043912048',names:Object.freeze(['jim bridges','bridges']),
  firstRating:'2027',opened:'2026년 가을',
  evidence:'개교 확인: Prosper ISD 2026년 9월 8일 소식지(9월 2일 개교 기념식)',
  source:'https://www.prosper-isd.net/article/3120181'})
]);
function newCampus(campus){
 if(!campus)return null;
 const key=String(campus.name||'').toLowerCase().replace(/[^a-z0-9]+/g,' ').replace(/\b(middle|school|ms)\b/g,' ').trim().replace(/\s+/g,' ');
 return NEW_CAMPUSES_2026.find(c=>campus.district===c.district&&
  (campus.id?campus.id===c.id:campus.type==='middle'&&c.names.includes(key)))||null;
}
// Why a school shows no A-F letter. Never substitutes the district's own rating.
// rating: the TEA value, or empty when the school has no TEA row.
function missingRatingInfo(campus,rating,loaded=true){
 if(['A','B','C','D','F'].includes(rating))return null;
 if(rating==='Not Rated'){
  const why=unratedExplanation({rating,name:campus?.name});
  return {kind:'not-rated',badge:'NR',label:'TEA 2026 미평가'+(why?' · '+why:''),
   note:'TEA가 2026년 등급을 매기지 않은 학교입니다. 등급이 낮다는 뜻은 아닙니다.',evidence:''};
 }
 const fresh=newCampus(campus);
 if(fresh)return {kind:'new',badge:'신설',label:'신설 학교 · 아직 등급 없음',
  note:fresh.opened+'에 문을 열었습니다. TEA 2026년 등급은 2025년 가을 재학생 자료로 매겨서 이 학교는 대상이 아니었습니다. 첫 등급은 '+fresh.firstRating+'년 발표에 나올 예정입니다. 등급이 낮다는 뜻은 아닙니다.',
  evidence:fresh.evidence};
 if(!loaded)return {kind:'not-loaded',badge:'확인 전',label:'등급 자료를 아직 읽지 못함',
  note:'TEA 등급 자료를 읽지 못했습니다. 잠시 뒤에도 그대로면 새로고침하세요.',evidence:''};
 return {kind:'unknown',badge:'미확인',label:'등급 자료 없음 · 이유 미확인',
  note:'TEA 2026 자료에서 이 학교를 찾지 못했고 이유는 확인되지 않았습니다. 등급이 낮다는 뜻은 아닙니다. 학교나 학군에 물어보세요.',evidence:''};
}
if(typeof module!=='undefined')module.exports={unratedExplanation,missingRatingInfo,NEW_CAMPUSES_2026};
