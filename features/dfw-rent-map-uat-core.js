/* Rental search helpers: source links and saved conditions only, no live listing feed. */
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
  // What Redfin's own page did with each condition in the link, checked by hand in
  // a browser. A link that is built correctly is not proof that Redfin applies it.
  //   applied     - Redfin showed the condition as selected
  //   unsupported - Redfin ignored it; it is left out of the link
  //   unchecked   - not looked at yet
  const FILTER_LABELS=Object.freeze({minPrice:'최소 월 렌트',maxPrice:'최대 월 렌트',minBeds:'최소 침실',maxBeds:'최대 침실',
    minBaths:'욕실',dogs:'반려견 허용',cats:'반려묘 허용',parking:'주차 가능',laundry:'실내 세탁기',
    furnished:'가구 포함',pool:'수영장',ac:'에어컨',dishwasher:'식기세척기'});
  const FILTER_CHECK=Object.freeze({checkedAt:'2026-12-22',results:Object.freeze({
    minPrice:'applied',maxPrice:'applied',minBeds:'applied',maxBeds:'applied',minBaths:'applied',dogs:'applied',cats:'applied',
    parking:'applied',laundry:'applied',furnished:'applied',pool:'applied',ac:'applied',dishwasher:'applied'})});
  function filterState(key,check=FILTER_CHECK) { return check.results[key]||'unchecked'; }
  const isSet=value=>value!==null&&value!==false;
  function filtersInState(filters,wanted,check=FILTER_CHECK) {
    const f=normalizeRentalFilters(filters);
    return Object.keys(FILTER_LABELS).filter(key=>isSet(f[key])&&filterState(key,check)===wanted);
  }
  // Saved conditions: this browser only, conditions only (no ZIP or address).
  const FILTER_KEY='tx-dashboard-rent-filters-v1';
  function loadFilters(storage) {
    try{
      const data=JSON.parse(storage.getItem(FILTER_KEY));
      return data?.version===1&&data.filters&&typeof data.filters==='object'?normalizeRentalFilters(data.filters):null;
    }catch(_){return null;}
  }
  function saveFilters(storage,filters) {
    const set=Object.fromEntries(Object.entries(normalizeRentalFilters(filters)).filter(([,value])=>isSet(value)));
    try{
      if(Object.keys(set).length)storage.setItem(FILTER_KEY,JSON.stringify({version:1,filters:set}));
      else storage.removeItem(FILTER_KEY);
      return true;
    }catch(_){return false;}
  }
  function redfinPrice(value) {
    if(value<1000)return String(value);
    const thousands=Math.floor(value/1000);
    const decimals=String(value%1000).padStart(3,'0').replace(/0+$/,'');
    return thousands+(decimals?'.'+decimals:'')+'k';
  }
  function redfinUrl(zip,kind,filters,check=FILTER_CHECK) {
    const z=safeZip(zip);
    if (!z)return '';
    if(kind!=='houses'&&kind!=='apartments')return '';
    const f=normalizeRentalFilters(filters);
    for(const key of filtersInState(f,'unsupported',check))f[key]=typeof f[key]==='boolean'?false:null;
    const prefix='https://www.redfin.com/zipcode/'+z;
    const hasAny=Object.values(f).some(isSet);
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
  return {FILTER_KEY,FILTER_LABELS,FILTER_CHECK,filterState,filtersInState,loadFilters,saveFilters,
    cities,referencePlaces,safeZip,redfinUrl,normalizeRentalFilters,cityByKey,mapScaleLabel};
});
