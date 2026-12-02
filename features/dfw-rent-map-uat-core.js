/* Rental search helpers (promoted from UAT 2026-12-02): Redfin source links only,
   no live listing feed, no automated listing collection/API. File name kept for cache/CSP stability. */
(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.DfwRentMapUatCore = api;
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';
  const cities = Object.freeze([
    {key:'all',label:'DFW 북부',lat:33.10,lng:-96.81,zoom:10},
    {key:'plano',label:'Plano',lat:33.057,lng:-96.747,zoom:11},
    {key:'frisco',label:'Frisco',lat:33.15,lng:-96.82,zoom:11},
    {key:'allen',label:'Allen',lat:33.105,lng:-96.674,zoom:11},
    {key:'carrollton',label:'Carrollton',lat:32.99,lng:-96.89,zoom:11},
    {key:'irving',label:'Irving',lat:32.90,lng:-96.96,zoom:11}
  ]);
  // Geographic reference neighborhoods ONLY; these are not building pins
  // or recorded family destinations. Users must verify exact addresses/routes.
  const referencePlaces = Object.freeze([
    {label:'Plano 업무지구 인근',lat:33.078,lng:-96.826,color:'#2563eb',detail:'Communications Pkwy 인근 · 대략적 위치'},
    {label:'Irving Las Colinas',lat:32.887,lng:-96.959,color:'#7c3aed',detail:'Las Colinas 지역 · 대략적 위치'},
    {label:'Dallas Mockingbird',lat:32.836,lng:-96.775,color:'#dc6916',detail:'E Mockingbird Ln 지역 · 대략적 위치'}
  ]);
  function safeZip(value) {
    const z=String(value??'').trim();
    return /^[0-9]{5}$/.test(z) ? z : '';
  }
  // Redfin canonical rental URL filters, confirmed using its own Price and
  // Beds/baths controls. Values are monthly USD; never concatenate raw input.
  function numberOrNull(value,label,max) {
    if (value===undefined||value===null||String(value).trim()==='')return null;
    const raw=String(value).trim();
    if(!/^[0-9]+$/.test(raw))throw new RangeError(label+'은 0 이상의 정수여야 합니다.');
    const number=Number(raw);
    if(!Number.isSafeInteger(number)||number>max)throw new RangeError(label+' 범위를 확인하세요.');
    return number;
  }
  function normalizeRentalFilters(filters) {
    const f=filters||{};
    const minPrice=numberOrNull(f.minPrice,'최소 월 렌트',50000);
    const maxPrice=numberOrNull(f.maxPrice,'최대 월 렌트',50000);
    const minBeds=numberOrNull(f.minBeds,'최소 침실 수',5);
    const maxBeds=numberOrNull(f.maxBeds,'최대 침실 수',5);
    if(minPrice!==null&&maxPrice!==null&&minPrice>maxPrice)
      throw new RangeError('최소 월 렌트는 최대 월 렌트보다 클 수 없습니다.');
    if(minBeds!==null&&maxBeds!==null&&minBeds>maxBeds)
      throw new RangeError('최소 침실 수는 최대 침실 수보다 클 수 없습니다.');
    const bathsRaw=String(f.minBaths??'').trim();
    const minBaths=bathsRaw===''?null:Number(bathsRaw);
    if(minBaths!==null&&![1,1.5,2,2.5,3,4].includes(minBaths))
      throw new RangeError('욕실 수는 제공된 선택지에서만 선택하세요.');
    const dogs=f.dogs===true,cats=f.cats===true,parking=f.parking===true,
      laundry=f.laundry===true,furnished=f.furnished===true,pool=f.pool===true,
      ac=f.ac===true,dishwasher=f.dishwasher===true;
    return {minPrice,maxPrice,minBeds,maxBeds,minBaths,dogs,cats,parking,laundry,furnished,pool,ac,dishwasher};
  }
  function redfinPrice(value) {
    if(value<1000)return String(value);
    const thousands=Math.floor(value/1000);
    const decimals=String(value%1000).padStart(3,'0').replace(/0+$/,'');
    return thousands+(decimals?'.'+decimals:'')+'k';
  }
  function redfinUrl(zip,kind,filters) {
    const z=safeZip(zip);
    if (!z)return '';
    if(kind!=='houses'&&kind!=='apartments')return '';
    const f=normalizeRentalFilters(filters);
    const prefix='https://www.redfin.com/zipcode/'+z;
    const hasAny=Object.values(f).some(v=>v===true||(v!==null&&v!==false));
    if(!hasAny)return prefix+(kind==='apartments'?'/apartments-for-rent':'/houses-for-rent');
    // Apartment filter is called 'multifamily' by Redfin's own rental UI.
    const tokens=['property-type='+(kind==='apartments'?'multifamily':'house')];
    if(f.minPrice!==null)tokens.push('min-price='+redfinPrice(f.minPrice));
    if(f.maxPrice!==null)tokens.push('max-price='+redfinPrice(f.maxPrice));
    if(f.minBeds!==null)tokens.push('min-beds='+f.minBeds);
    if(f.maxBeds!==null)tokens.push('max-beds='+f.maxBeds);
    if(f.minBaths!==null)tokens.push('min-baths='+f.minBaths);
    // Exact token names observed after applying Redfin's own rental filters.
    if(f.pool)tokens.push('has-pool');
    if(f.dogs)tokens.push('dogs-allowed');
    if(f.cats)tokens.push('cats-allowed');
    if(f.ac)tokens.push('air-conditioning');
    if(f.laundry)tokens.push('washer-dryer-in-unit');
    if(f.dishwasher)tokens.push('has-dishwasher');
    if(f.parking)tokens.push('has-parking');
    if(f.furnished)tokens.push('is-furnished');
    return prefix+'/rentals/filter/'+tokens.join(',');
  }
  function cityByKey(key) { return cities.find(c=>c.key===key)||null; }
  function mapScaleLabel(zoom) {
    if (!Number.isFinite(zoom)) return '지도 준비 중';
    if (zoom <= 11) return '도시 중심 보기';
    if (zoom <= 12) return '세부 지역 보기';
    return '도로·학교 상세 보기';
  }
  // Browser-local filter persistence. Stores ONLY the 13 normalized filter
  // values (no ZIP, address or listing data). Invalid/corrupt -> empty filters.
  const FILTER_KEY='tx-dashboard-rent-filters-v1';
  const FILTER_FIELDS=Object.freeze(['minPrice','maxPrice','minBeds','maxBeds','minBaths',
    'dogs','cats','parking','laundry','furnished','pool','ac','dishwasher']);
  function emptyFilters() {
    return {minPrice:null,maxPrice:null,minBeds:null,maxBeds:null,minBaths:null,
      dogs:false,cats:false,parking:false,laundry:false,furnished:false,pool:false,ac:false,dishwasher:false};
  }
  function isEmptyFilters(f) {
    return FILTER_FIELDS.every(k=>f?.[k]===null||f?.[k]===false||f?.[k]===undefined);
  }
  function browserStorage() {
    try { return typeof window!=='undefined'&&window.localStorage?window.localStorage:null; }
    catch (_) { return null; }
  }
  function loadRentFilters(storage) {
    try {
      const raw=storage?.getItem(FILTER_KEY);
      if(!raw)return emptyFilters();
      const parsed=JSON.parse(raw);
      if(!parsed||typeof parsed!=='object'||Array.isArray(parsed))return emptyFilters();
      const picked={};
      for(const k of FILTER_FIELDS){
        const v=parsed[k];
        if(typeof v==='boolean')picked[k]=v;
        else if(typeof v==='number'&&Number.isFinite(v))picked[k]=String(v);
      }
      return normalizeRentalFilters(picked);
    } catch (_) { return emptyFilters(); }
  }
  function saveRentFilters(storage,filters) {
    if(!storage)return false;
    try {
      const f=normalizeRentalFilters(filters);
      if(isEmptyFilters(f)){storage.removeItem(FILTER_KEY);return true;}
      const out={};
      for(const k of FILTER_FIELDS)if(f[k]!==null&&f[k]!==false)out[k]=f[k];
      storage.setItem(FILTER_KEY,JSON.stringify(out));
      return true;
    } catch (_) { return false; }
  }
  function clearRentFilters(storage) {
    try { storage?.removeItem(FILTER_KEY); return true; } catch (_) { return false; }
  }
  // Rent -> school link. FAIL-CLOSED: a ZIP never determines an assigned
  // school. Campus names are only mirrored from the address-level assignment
  // panel (which owns all exception/boundary/feeder review logic) and only
  // when the looked-up address lies inside the selected ZIP.
  const FINDER_NOTE='공식 학군 Finder에서 주소·학년·학년도 확인 필요';
  function rentSchoolLinkModel(input) {
    const i=input||{};
    const zip=safeZip(i.selectedZip);
    const homeZips=Array.isArray(i.homeZips)?i.homeZips.map(safeZip).filter(Boolean):[];
    const schools=Array.isArray(i.schools)?i.schools
      .map(x=>({name:String(x?.name||'').trim().slice(0,120),detail:String(x?.detail||'').trim().slice(0,120)}))
      .filter(x=>x.name).slice(0,6):[];
    const status=String(i.priorityStatus||'').trim().slice(0,160);
    const base={zip,finderNote:FINDER_NOTE,schools:[],status};
    if(!zip)return {...base,state:'no-zip',title:'ZIP 선택 필요',
      detail:'지도나 지역 선택 메뉴에서 ZIP을 고르세요.'};
    if(!i.homePresent)return {...base,state:'no-address',title:'매물 주소 미입력 · 배정 학교 표시 안 함',
      detail:'ZIP만으로는 배정 초·중·고를 정할 수 없습니다(한 ZIP에 여러 학군·학교 구역이 겹침). Redfin에서 고른 매물 주소를 "집 또는 매물 주소"에 입력하면 그 주소 기준으로 조회합니다.'};
    if(homeZips.length!==1)return {...base,state:'zip-unknown',title:'검색한 주소의 ZIP 확인 불가 · 배정 학교 표시 안 함',
      detail:'검색한 주소가 ZIP 경계 하나에 정확히 들어가지 않습니다. 아래 주소별 배정 패널과 공식 Finder를 확인하세요.'};
    if(homeZips[0]!==zip)return {...base,state:'zip-mismatch',title:'검색한 주소는 ZIP '+homeZips[0]+' · 선택 ZIP과 다름',
      detail:'선택 ZIP '+zip+'의 렌트 검색과 검색한 주소의 배정 결과를 섞어 보여주지 않습니다. 이 ZIP의 매물 주소를 입력하거나 지역 선택을 '+homeZips[0]+'로 바꾸세요.',homeZip:homeZips[0]};
    if(i.priorityHidden||!schools.length)return {...base,state:'withheld',
      title:status||'이 주소의 배정 학교 자동 표시 안 함',
      detail:'자료 대기·경계 인접·아파트 예외·학군 미지원 등으로 학교 이름을 표시하지 않습니다. 학교가 없다는 뜻은 아닙니다.'};
    return {...base,state:'mirrored',schools,title:status||'주소 기준 배정 후보',
      detail:'아래 학교는 검색한 매물 주소 기준 후보입니다. 렌트 조건은 학교 배정에 영향을 주지 않습니다.'};
  }
  return {cities,referencePlaces,safeZip,redfinUrl,normalizeRentalFilters,cityByKey,mapScaleLabel,
    FILTER_KEY,FILTER_FIELDS,emptyFilters,isEmptyFilters,browserStorage,loadRentFilters,saveRentFilters,
    clearRentFilters,rentSchoolLinkModel,FINDER_NOTE};
});
