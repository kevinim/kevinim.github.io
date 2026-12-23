'use strict';
// Reference monthly cost of a saved home: the listed rent plus sourced estimates.
// Every estimate is a published statewide average or a city rate table, never a bill for
// this home or neighborhood. An amount the user typed always wins, including 0.
// Items without a reliable public figure stay missing and are named beside the total.
// Pure calculation: no network, no storage. Loaded by candidate-library.js once a home is saved.
(function(root){
 // Checked against the linked pages on 2026-12-23. How to refresh: docs/SAVED_HOME_CANDIDATES.md.
 const CHECKED='2026-12-23',REVIEW_FROM='2027-10-01';
 // Prosper bills this amount to homes that have no water history yet.
 const GALLONS=8000;
 const ITEMS=Object.freeze([
  ['electricity','전기'],['water','수도·하수·배수'],['trash','쓰레기'],['insurance','세입자 보험'],
  ['fuel','통근 유류비'],['gas','가스'],['internet','인터넷'],['tolls','통행료']
 ].map(([key,label])=>Object.freeze({key,label})));
 const TEXAS=Object.freeze({
  electricity:{usd:163.72,url:'https://www.eia.gov/electricity/sales_revenue_price/pdf/table_5a.pdf'},
  insurance:{usd:201/12,url:'https://www.iii.org/fact-statistic/facts-statistics-renters-insurance'}
 });
 // Inside-city, single-family, smallest meter, one trash and one recycling cart, before tax.
 // Allen and McKinney from 2026-10-01, Prosper water from 2026-10-15 and trash from 2026-02-01.
 // Lewisville prints no effective date. It bills a new customer's sewer for 5,025 gallons at most.
 // secondhand: the town page could not be opened, so the figures were copied from another site.
 // tiers: [up to this many gallons, dollars per 1,000]. included: gallons in the minimum charge.
 const CITIES=Object.freeze({
  Allen:{included:1500,waterBase:27.08,tiers:[[15000,6.15],[25000,7.69],[50000,9.61],[Infinity,12.01]],
   sewerBase:45.68,sewerRate:5.52,sewerCap:10000,drainage:5.25,trash:20.32+0.57,
   sources:[['Allen 요금표','https://www.cityofallen.org/departments/community_services/utility_billing/water_and_waste_service_rates.php']]},
  McKinney:{included:0,waterBase:21.60,tiers:[[7000,5.45],[20000,7.50],[40000,9.50],[Infinity,11.40]],
   sewerBase:31.20,sewerRate:8.65,sewerCap:8000,drainage:5.50,trash:20.99,
   sources:[['McKinney 요금표','https://www.mckinneytexas.org/1453/Rates---Residential']]},
  Prosper:{included:0,waterBase:16.42,tiers:[[10000,5.50],[20000,7.98],[35000,9.98],[Infinity,14.97]],
   sewerBase:44.72,sewerRate:7.71,sewerCap:Infinity,drainage:4.00,trash:23.33,
   sources:[['Prosper 수도·배수 요금표','https://ecode360.com/44919518'],['Prosper 쓰레기 요금표','https://www.prospertx.gov/DocumentCenter/View/2737']]},
  'Flower Mound':{secondhand:true,included:2000,waterBase:49.46,tiers:[[Infinity,5.62]],
   sewerBase:28.53,sewerRate:5.80,sewerCap:Infinity,drainage:6.50,trash:20.40,
   sources:[['Flower Mound 요금 정리','https://utility-rates.com/texas/flower-mound'],['Flower Mound 배수 요금 보도','https://communityimpact.com/flower-mound-highland-village-argyle/government/flower-mounds-452m-budget-includes-staff-raises-proposed-utility-rate-hikes/'],['Flower Mound 공식 요금표','https://www.flowermound.gov/596/Residential-Rates']]},
  Lewisville:{included:0,waterBase:19.79,tiers:[[8000,4.08],[20000,4.70],[35000,5.64],[Infinity,6.93]],
   sewerBase:13.00,sewerRate:3.50,sewerCap:5025,drainage:7.00,trash:15.76,
   sources:[['Lewisville 요금표','https://www.cityoflewisville.com/our-services/utility-service-information/rate-information']]}
 });
 // The city must stand right before the state or ZIP: "Allen St, Plano, TX" is not Allen.
 function cityOf(address){
  const found=String(address||'').match(/[\s,](allen|mckinney|prosper|flower\s+mound|lewisville)[\s,]+(?:(?:tx|texas)\b[\s,]*(?:\d{5}(?:-\d{4})?)?|\d{5}(?:-\d{4})?)[\s,]*(?:usa|united states)?\s*$/i);
  return found?Object.keys(CITIES).find(name=>name.toLowerCase()===found[1].toLowerCase().replace(/\s+/g,' ')):null;
 }
 function waterBill(name,gallons=GALLONS){
  const city=CITIES[name];
  let usd=city.waterBase,from=city.included;
  for(const [to,rate] of city.tiers){
   if(gallons<=from)break;
   usd+=(Math.min(gallons,to)-from)/1000*rate;
   from=to;
  }
  return usd+city.sewerBase+Math.max(0,Math.min(gallons,city.sewerCap)-city.included)/1000*city.sewerRate+city.drainage;
 }
 // Whole dollars, so the lines on screen add up to the total. null = no reliable figure.
 function estimate(key,city,fuelUsd=null){
  if(Object.hasOwn(TEXAS,key))return {usd:Math.round(TEXAS[key].usd),basis:'텍사스 평균'};
  const basis=city&&city+(CITIES[city].secondhand?' 요금(재확인 필요)':' 요금표');
  if(city&&key==='water')return {usd:Math.round(waterBill(city)),basis};
  if(city&&key==='trash')return {usd:Math.round(CITIES[city].trash),basis};
  if(key==='fuel'&&Number.isFinite(fuelUsd))return {usd:Math.round(fuelUsd),basis:'통근 거리 추정'};
  return null;
 }
 // total is null without the rent: a sum of utilities alone would look like a cheap home.
 function summarize({address,rent,costs,fuelUsd=null}){
  const city=cityOf(address);
  const lines=ITEMS.map(({key,label})=>{
   const guess=estimate(key,city,fuelUsd),typed=costs?.[key];
   if(Number.isInteger(typed))return {key,label,usd:typed,basis:'직접 입력',estimate:guess};
   return {key,label,usd:guess?.usd??null,basis:guess?.basis??null,estimate:guess};
  });
  return {city,lines,missing:lines.filter(x=>x.usd===null).map(x=>x.label),
   total:Number.isInteger(rent)?lines.reduce((sum,x)=>sum+(x.usd??0),rent):null};
 }
 // Totals are comparable only when every home has one and leaves out the same items.
 function comparable(summaries){
  return summaries.length>1&&summaries.every(x=>x.total!==null&&x.missing.join()===summaries[0].missing.join());
 }
 // {text, links:[[label,url]]} for the note beside the inputs and the table.
 function explain(cities,today=new Date().toISOString().slice(0,10)){
  const known=Object.keys(CITIES).filter(name=>cities.includes(name));
  return {
   text:'전기(EIA 2024년, 월 1,096kWh)와 세입자 보험(NAIC 2023년, 연 $201)은 텍사스 평균이며 이 동네 평균이 아닙니다. '+
    (known.length?'수도·하수·배수와 쓰레기는 '+known.join('·')+' 요금표(2026년)에 월 '+GALLONS.toLocaleString('en-US')+'갤런을 넣은 시내 단독주택 기준이고 세금은 빠져 있습니다. ':'')+
    (known.includes('Prosper')?'Prosper 쓰레기 요금에 붙는 유류 할증료는 금액이 공개되지 않아 빠져 있습니다. ':'')+
    (known.includes('Flower Mound')?'Flower Mound 요금은 공식 페이지를 열지 못해 요금 정리 사이트의 2026년 10월 값을 옮겼고, 배수 요금 $6.50은 2025년 10월 보도 값입니다. ':'')+
    (known.includes('Lewisville')?'Lewisville 요금표에는 적용 시작일이 없고, 하수는 신규 고객 상한(5,025갤런)으로 계산했습니다. ':'')+
    (cities.includes(null)?Object.keys(CITIES).join('·')+' 시내가 아닌 주소는 수도와 쓰레기를 추정하지 않습니다. ':'')+
    '가스·인터넷·통행료는 믿을 만한 지역 평균이 없어 추정하지 않습니다. 임대료에 포함된 항목은 0을 입력하세요.'+
    (today>=REVIEW_FROM?' 요금표를 확인한 지 오래되어('+CHECKED+') 지금 요금과 다를 수 있습니다.':''),
   links:[['전기 자료',TEXAS.electricity.url],['보험 자료',TEXAS.insurance.url],...known.flatMap(name=>CITIES[name].sources)]
  };
 }
 const api=Object.freeze({ITEMS,GALLONS,CHECKED,cityOf,waterBill,estimate,summarize,comparable,explain});
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.CandidateCosts=api;
})(typeof window!=='undefined'?window:globalThis);
