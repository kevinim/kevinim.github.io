'use strict';
/* School-district (ISD) comparison: Allen, McKinney, Prosper and Lewisville side by side,
 * with Frisco as an optional reference column. Collapsed at first; the data and
 * stylesheet load on first open. It reads no home address, assigns no school
 * and calculates no overall score. Unconfirmed facts are shown as 미확인. */
(function(root){
 const DATA_URL='./data/isd-compare-2026.json?v=4',STYLE_URL='./features/isd-compare.css?v=1';
 const LEVELS=[['elementary','초등학교'],['middle','중학교'],['high','고등학교']];
 const range=(s,unit)=>s.min+'~'+s.max+unit+' · 중앙값 '+s.median+unit;
 function gradeCell(tea,level){
  const x=tea.levels[level];
  const grades=Object.entries(x.grades).filter(([,n])=>n).map(([g,n])=>g+' '+n+'곳');
  if(x.notRated)grades.push('등급 없음 '+x.notRated+'곳');
  return {value:grades.join(' · ')||'미확인',note:x.score?'점수 '+range(x.score,'점'):'점수 미확인'};
 }
 function meetsCell(x,campuses){
  if(!x.reported)return {value:'미확인'};
  return {value:range(x,'%'),note:'초등 '+campuses+'곳 중 '+x.reported+'곳 공개'};
 }
 function factCell(fact){
  return {value:fact.text,unknown:fact.status==='unknown',url:fact.url,
   note:fact.checked?'확인일 '+fact.checked+(fact.via?' · '+fact.via+' 기준':''):undefined};
 }
 function cityCell(tea){
  return {value:tea.campusCities.map(c=>c.city+' '+c.campuses).join(' · ')||'미확인',
   note:tea.addressUnknown?'주소 미확인 '+tea.addressUnknown+'곳':undefined};
 }
 const ROWS=[
  {group:'학교 배정'},
  {label:'집 주소로 배정 학교 조회',cell:d=>factCell(d.facts.lookup)},
  {label:'지금 전입하는 신규 학생',cell:d=>factCell(d.facts.newStudent)},
  {label:'2027–28 경계 변경',cell:d=>factCell(d.facts.nextYear)},
  {label:'학군 밖에서 다닐 수 있는지',cell:d=>factCell(d.facts.transfer)},
  {label:'학교가 있는 도시',hint:'우편 주소 기준 학교 수',cell:d=>cityCell(d.tea)},
  {group:'TEA 2026 평가'},
  {label:'학군 전체 등급',cell:d=>({...factCell(d.facts.grade),note:(d.facts.grade.score?'점수 '+d.facts.grade.score+'점 · ':'점수는 미확인 · ')+d.facts.grade.via+' 기준'})},
  ...LEVELS.map(([key,label])=>({label:label+' 등급',cell:d=>gradeCell(d.tea,key)})),
  {group:'초등학교 시험 결과'},
  {label:'읽기 Meets 이상',hint:'STAAR 2025–26',cell:d=>meetsCell(d.tea.elementaryMeets.reading,d.tea.levels.elementary.campuses)},
  {label:'수학 Meets 이상',hint:'STAAR 2025–26',cell:d=>meetsCell(d.tea.elementaryMeets.math,d.tea.levels.elementary.campuses)}
 ];
 function visible(districts,withOptional){return districts.filter(d=>d.default||withOptional)}
 const api=Object.freeze({ROWS,visible,gradeCell,meetsCell,factCell,cityCell});
 if(typeof module==='object'&&module.exports)module.exports=api;
 if(!root)return;

 const doc=root.document;
 function el(tag,cls,text){
  const node=doc.createElement(tag);
  if(cls)node.className=cls;
  if(text!==undefined)node.textContent=text;
  return node;
 }
 function role(node,name){node.setAttribute('role',name);return node}
 function renderCell(district,cell){
  const td=role(el('td'),'cell');
  // Shown only in the stacked phone layout, where the column header is hidden.
  const name=el('span','isd-compare-name',district.name);
  name.setAttribute('aria-hidden','true');
  td.append(name,el('span','region-compare-value'+(cell.unknown?' isd-compare-unknown':''),cell.value));
  if(cell.note)td.append(el('span','region-compare-note',cell.note));
  const url=cell.url&&root.TrustedLinkPolicy?.official(cell.url);
  if(url){
   const link=el('a','isd-compare-link','공식 페이지');
   link.href=url;link.target='_blank';link.rel='noopener noreferrer';
   link.setAttribute('aria-label',district.name+' 공식 페이지, 새 창');
   td.append(link);
  }
  return td;
 }
 function renderTable(districts){
  // Explicit roles keep table semantics when the phone layout changes display.
  const table=role(el('table','region-compare-table isd-compare-table'),'table');
  table.append(el('caption','','학군별 배정, 평가, 시험 결과 비교'));
  const head=role(el('thead'),'rowgroup'),top=role(el('tr'),'row');
  const corner=role(el('th','region-compare-metric','항목'),'columnheader');corner.scope='col';
  top.append(corner);
  for(const d of districts){const th=role(el('th','',d.name),'columnheader');th.scope='col';top.append(th)}
  head.append(top);
  const body=role(el('tbody'),'rowgroup');
  for(const row of ROWS){
   const tr=role(el('tr'),'row');
   if(row.group){
    tr.className='region-compare-group';
    const th=role(el('th','',row.group),'rowheader');th.colSpan=districts.length+1;
    tr.append(th);
   }else{
    const th=role(el('th','region-compare-metric',row.label),'rowheader');th.scope='row';
    if(row.hint)th.append(el('span','region-compare-note',row.hint));
    tr.append(th,...districts.map(d=>renderCell(d,row.cell(d))));
   }
   body.append(tr);
  }
  table.append(head,body);
  return table;
 }
 function render(content,data){
  const intro=el('p','isd-compare-intro','같은 도시라도 주소에 따라 학군이 다릅니다. 집을 고를 때는 ');
  const link=el('a','','집 주소 조회');link.href='#homeForm';
  intro.append(link,'로 학군과 배정 학교를 먼저 확인하세요.');
  const label=el('label','isd-compare-toggle'),box=el('input');
  box.type='checkbox';box.id='isdCompareFrisco';
  label.append(box,' Frisco ISD도 함께 보기');
  const holder=el('div','region-compare-table-scroll isd-compare-holder');
  const draw=()=>holder.replaceChildren(renderTable(visible(data.districts,box.checked)));
  box.addEventListener('change',draw);
  draw();
  const foot=el('p','region-compare-foot',
   '등급과 시험 결과는 TEA 2026 자료(2025–26학년도)의 학교별 값을 센 것입니다. 중앙값은 학교를 점수순으로 놓았을 때 가운데 값이며 학군 공식 점수가 아닙니다. '+
   'Meets는 학년 기대 수준을 충족한 시험의 비율입니다. 2026–27부터 일반 배정에서 빠진 학교, 유아 전용 학교, 대안 교육 시설은 제외했습니다. 새로 연 학교는 아직 등급이 없어 빠져 있을 수 있습니다. 이 표는 학군을 합산 점수로 순위 매기지 않습니다.');
  content.replaceChildren(intro,label,holder,foot);
 }
 function mount(){
  const section=doc.getElementById('txCompareSection');
  if(!section||doc.getElementById('isdCompare'))return;
  const panel=el('details','region-compare isd-compare');panel.id='isdCompare';
  const summary=el('summary','region-compare-summary');
  summary.append(el('span','region-compare-summary-title','학군(ISD) 비교'),
   el('span','region-compare-summary-hint','Allen · McKinney · Prosper · Lewisville · 배정, TEA 등급, 시험 결과'),
   el('span','region-compare-summary-chevron','열기'));
  const content=el('div','region-compare-content'),status=el('p','region-compare-status','학군 자료를 불러오는 중입니다.');
  status.setAttribute('role','status');
  content.append(status);panel.append(summary,content);section.prepend(panel);
  let loading=false,ready=false;
  panel.addEventListener('toggle',async()=>{
   summary.lastChild.textContent=panel.open?'닫기':'열기';
   if(!panel.open||loading||ready)return;
   loading=true;status.textContent='학군 자료를 불러오는 중입니다.';
   if(!doc.getElementById('isdCompareStyle')){
    const style=el('link');style.id='isdCompareStyle';style.rel='stylesheet';style.href=STYLE_URL;
    doc.head.append(style);
   }
   try{
    render(content,await root.TxBoundedJson.requestJson(DATA_URL,{cache:'default'}));
    ready=true;
   }catch(error){
    console.warn('ISD comparison unavailable:',error);
    status.textContent='학군 자료를 불러오지 못했습니다. 닫았다가 다시 열어 주세요.';
   }finally{loading=false}
  });
 }
 if(doc.readyState==='loading')doc.addEventListener('DOMContentLoaded',mount,{once:true});
 else mount();
})(typeof window!=='undefined'?window:null);
