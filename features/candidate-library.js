'use strict';
// Saved-candidate list, JSON backup and the side-by-side table.
// All user text is written with textContent / value; nothing here sends data.
(function(){
 const book=window.CandidateBook,store=window.CandidateStore;
 if(!book||!store)return;
 const rows=new Map();
 let list,checksNote,table,workplaceForm,count,exportButton,clearButton,undoButton,destinationForm;
 function make(tag,props,...children){
  const node=Object.assign(document.createElement(tag),props);
  node.append(...children);
  return node;
 }
 function button(text,action){
  const node=make('button',{type:'button',className:'mini-btn',textContent:text});
  node.addEventListener('click',action);
  return node;
 }
 const money=value=>'$'+value.toLocaleString('en-US');
 function listingLink(url,label,name){
  const link=make('a',{href:url,target:'_blank',rel:'noopener noreferrer',textContent:label});
  link.setAttribute('aria-label',name+' 매물 새 창에서 보기');
  return link;
 }
 function choices(labels){
  return make('select',{},...Object.entries(labels).map(([value,textContent])=>make('option',{value,textContent})));
 }

 // One list row is created per candidate and then updated in place, so typing in
 // a field is never interrupted by a redraw.
 function createRow(item){
  const id=item.id,address=item.typedAddress;
  const compare=make('input',{type:'checkbox'});
  compare.setAttribute('aria-label',address+' 비교에 넣기');
  compare.addEventListener('change',()=>{if(!book.setCompared(id,compare.checked))compare.checked=!compare.checked;});
  const facts=make('span',{className:'candidate-library-facts'}),link=make('span',{});
  const assignmentChecked=make('input',{type:'checkbox'}),finder=make('span',{});
  assignmentChecked.dataset.libraryField='assignmentChecked';
  assignmentChecked.addEventListener('change',()=>book.update(id,'assignmentChecked',assignmentChecked.checked));
  const fields={
   listingUrl:make('input',{type:'url',maxLength:2048,autocomplete:'off',placeholder:'https://…'}),
   monthlyRent:make('input',{type:'number',inputMode:'numeric',min:'1',max:'30000',step:'1'}),
   commute:make('input',{type:'number',inputMode:'numeric',min:'1',max:'240',step:'1'}),
   visitStatus:choices(store.VISIT),
   leaseStatus:choices(store.LEASE),
   memo:make('textarea',{rows:3,maxLength:store.MAX_MEMO}),
   ...Object.fromEntries(store.COSTS.map(key=>[key,make('input',{type:'number',inputMode:'numeric',min:'0',max:String(store.MAX_COST),step:'1'})]))
  };
  const problems={listingUrl:'매물 링크는 https:// 로 시작하는 전체 주소를 입력하세요.',
   monthlyRent:'월 임대료는 1~30,000달러 정수를 입력하거나 비워 주세요.',
   commute:'출근 이동시간은 1~240분의 정수로 입력하거나 비워 주세요.'};
  for(const [key,input] of Object.entries(fields)){
   input.dataset.libraryField=key;
   if(key==='monthlyRent'||store.COSTS.includes(key)){
    input.addEventListener('input',()=>preview(id,key,input.value));
    input.addEventListener('blur',()=>drafts.delete(id));
   }
   input.addEventListener('change',()=>{
    drafts.delete(id);
    const ok=book.update(id,key,input.value);
    input.setAttribute('aria-invalid',String(!ok));
    if(!ok)book.announce((problems[key]||'월 비용은 0~'+store.MAX_COST.toLocaleString('en-US')+'달러 정수를 입력하거나 비워 주세요.')+' 이전 값이 그대로 저장되어 있습니다.');
   });
  }
  const field=(text,input,className='')=>make('label',{className},text,input);
  // Filled in by updateRow once the cost module has loaded.
  const costHints=Object.fromEntries(store.COSTS.map(key=>[key,make('small',{})])),costNote=make('p',{className:'source'});
  const costLabels=Object.fromEntries(store.COSTS.map(key=>[key,make('span',{})]));
  costNote.dataset.footnotesKeep='';
  const costs=make('fieldset',{className:'candidate-library-costs wide',hidden:true},
   make('legend',{textContent:'월 비용 ($) · 비워 두면 추정치 사용'}),
   ...store.COSTS.map(key=>make('label',{},costLabels[key],fields[key],costHints[key])),costNote);
  // One button per check, in the same order for every home. It opens the field that closes the check.
  const target={school:()=>assignmentChecked,commute:()=>fields.commute,cost:()=>{
    const item=book.items().find(x=>x.id===id),empty=item.homeNotes?.monthlyRent?costOf(item)?.lines.find(x=>x.usd===null):null;
    return fields[empty?.key||'monthlyRent'];
   },visit:()=>fields.visitStatus,lease:()=>fields.leaseStatus};
  const checks=Object.fromEntries(Object.entries(target).map(([key,field])=>{
   const name=make('b',{}),detail=make('small',{}),node=make('button',{type:'button'},name,detail);
   node.dataset.check=key;
   node.addEventListener('click',()=>{edit.open=true;field().focus();});
   return [key,{node,name,detail}];
  }));
  const checkList=make('div',{className:'candidate-library-checks'},...Object.values(checks).map(x=>x.node));
  checkList.setAttribute('role','group');
  checkList.setAttribute('aria-label',address+' 남은 확인');
  const edit=make('details',{className:'candidate-library-edit'},make('summary',{},'링크·비용·상태·메모 수정'),
    make('div',{className:'candidate-library-fields'},
     field('매물 링크',fields.listingUrl,'wide'),
     make('div',{className:'candidate-library-assignment wide'},make('label',{},assignmentChecked,'학군 공식 검색기에서 배정 학교를 확인함'),finder),
     field('월 임대료 ($)',fields.monthlyRent),field('출근 시간대 이동시간 (분)',fields.commute),
     field('방문 상태',fields.visitStatus),field('계약 검토 상태',fields.leaseStatus),
     field('메모',fields.memo,'wide'),costs),
    make('div',{className:'candidate-library-actions'},
     button('지도에서 보기',()=>book.openOnMap(book.items().find(x=>x.id===id))),
     button('후보 삭제',()=>{book.remove(id);undoButton.focus();})));
  // The finder link needs a zone lookup, so it is worked out only for a form that is open.
  edit.addEventListener('toggle',()=>{
   const item=edit.open&&book.items().find(x=>x.id===id);
   if(item)updateRow(rows.get(id),item);
  });
  const node=make('li',{className:'candidate-library-item'},
   make('label',{className:'candidate-library-pick'},compare,make('span',{},'비교')),
   make('div',{className:'candidate-library-main'},make('strong',{textContent:address}),facts,link),checkList,edit);
  return {node,edit,checks,assignmentChecked,finder,compare,facts,link,fields,costs,costLabels,costHints,costNote,url:null};
 }
 function valueOf(item,key){
  if(store.COSTS.includes(key))return String(item.monthlyCosts?.[key]??'');
  if(key==='commute')return String(item.travelMinutes?.commute??'');
  return key==='monthlyRent'?String(item.homeNotes?.monthlyRent??''):item[key]||'';
 }
 // Amounts being typed count in the totals at once. They are saved when the field is left.
 const drafts=new Map();
 function shown(item){
  const draft=drafts.get(item.id);
  return !draft?item:{...item,homeNotes:{...item.homeNotes,...draft.homeNotes},monthlyCosts:{...item.monthlyCosts,...draft.monthlyCosts}};
 }
 function preview(id,key,value){
  const rent=key==='monthlyRent',amount=rent?window.parseCandidateRent(value):store.monthlyCost(value);
  // An amount that would be refused leaves the saved one in the totals.
  if(amount===null&&value.trim())drafts.delete(id);
  else drafts.set(id,rent?{homeNotes:{monthlyRent:amount}}:{monthlyCosts:{[key]:amount}});
  const item=book.items().find(x=>x.id===id);
  if(item)updateRow(rows.get(id),item);
  drawTable();
 }
 // null until the cost module has loaded.
 function costOf(item){
  return window.CandidateCosts?.summarize({address:item.typedAddress,rent:item.homeNotes?.monthlyRent,
   costs:item.monthlyCosts,fuelUsd:window.CandidateCommute?.fuelFor(item)?.usd??null})??null;
 }
 function checksOf(item,cost=costOf(item)){
  const travel=window.CandidateCommute;
  return window.remainingCandidateChecks(item,{cost,workplace:!!travel?.hasWorkplace(),estimated:!!travel?.estimateFor(item),
   pending:!!travel?.isPending(item,'commute'),visitLabels:store.VISIT,leaseLabels:store.LEASE});
 }
 function updateChecks(row,item,cost){
  for(const {id,label,done,detail} of checksOf(item,cost)){
   const {node,name,detail:text}=row.checks[id];
   node.dataset.done=String(done);
   name.textContent=(done?'✓ ':'○ ')+label;
   text.textContent=detail;
   node.setAttribute('aria-label',label+' '+(done?'확인함':'남음')+', '+detail+'. 입력 칸 열기');
  }
  row.assignmentChecked.checked=!!item.assignmentCheckedOn;
  if(!row.edit.open)return;
  const finder=book.finderFor(item);
  if(row.finderHref===(finder?.href??''))return;
  row.finderHref=finder?.href??'';
  row.finder.replaceChildren(finder?make('a',{href:finder.href,target:'_blank',rel:'noopener noreferrer',textContent:finder.label+' ↗'}):
   '위치·학교 조회를 하면 학군이 확인된 집에 공식 검색기 링크가 나옵니다.');
 }
 function fillCostNote(note,cities,intro=''){
  const {text,links}=window.CandidateCosts.explain(cities);
  note.replaceChildren(intro+text+' 출처: ',...links.flatMap(([textContent,href],i)=>
   [...(i?[' · ']:[]),make('a',{href,target:'_blank',rel:'noopener noreferrer',textContent})]));
 }
 function updateCosts(row,cost){
  row.costs.hidden=!cost;
  if(!cost)return;
  for(const {key,label,estimate} of cost.lines){
   row.costLabels[key].textContent=label;
   row.costHints[key].textContent=estimate?'추정 '+money(estimate.usd)+' · '+estimate.basis:'추정치 없음';
  }
  if(row.costCity===cost.city)return;
  row.costCity=cost.city;
  fillCostNote(row.costNote,[cost.city]);
 }
 function updateRow(row,saved){
  const item=shown(saved);
  const cost=costOf(item);
  updateCosts(row,cost);
  updateChecks(row,item,cost);
  row.compare.checked=item.compared;
  const rent=item.homeNotes?.monthlyRent,commute=window.CandidateCommute?.estimateFor(item);
  const trips=store.DESTINATIONS.map(slot=>[book.destinationLabel(slot),window.CandidateCommute?.estimateFor(item,slot)]).filter(x=>x[1]);
  row.facts.replaceChildren(make('span',{className:rent?'candidate-library-rent':'',textContent:rent?'월 '+money(rent):'임대료 미입력'}),
   ...[...(cost&&cost.total!==null?[make('b',{className:'candidate-library-total',textContent:'참고 월 총비용 약 '+money(cost.total)}),...(cost.missing.length?['빠짐: '+cost.missing.join(', ')]:[])]:[]),
    ...(commute?['통근 추정 '+commute.outMinutes+'분 (교통량 제외)']:[]),
    ...trips.map(([label,x])=>label+' '+x.outMinutes+'분 (교통량 제외)')]
   .map(x=>typeof x==='string'?make('span',{textContent:x}):x));
  if(row.url!==item.listingUrl){
   row.url=item.listingUrl;
   row.link.replaceChildren(...(item.listingUrl?[listingLink(item.listingUrl,'매물 보기 ↗',item.typedAddress)]:[]));
  }
  for(const [key,input] of Object.entries(row.fields)){
   // Keep text that is being typed or that was rejected and still needs fixing.
   if(input===document.activeElement||input.getAttribute('aria-invalid')==='true')continue;
   input.value=valueOf(item,key);
  }
 }

 function lowest(items,read){
  const values=items.map(read).filter(Number.isFinite);
  const min=Math.min(...values);
  return values.length>1&&values.some(v=>v!==min)?min:null;
 }
 function schoolCell(index){
  const source=document.querySelectorAll('#candidateCards .candidate-schools')[index];
  if(!source)return ['카드에서 확인'];
  // Reuse what the card decided to show, including its evidence warnings.
  const copy=source.cloneNode(true);
  copy.querySelectorAll('[id]').forEach(node=>node.removeAttribute('id'));
  return [...copy.childNodes].slice(2);
 }
 let costsOpen=false;
 function drawTable(){
  const items=book.compared().map(shown);
  drawWorkplaceForm(items.length);
  table.hidden=items.length<2;
  if(table.hidden){table.replaceChildren();return;}
  const amounts=(read,format,mark)=>{
   const min=lowest(items,read);
   return items.map(item=>{
    const value=read(item);
    if(!Number.isFinite(value))return [make('span',{className:'candidate-table-missing',textContent:'미입력'})];
    return value===min?[format(value),' ',make('span',{className:'candidate-table-best',textContent:mark})]:[format(value)];
   });
  };
  const missing=text=>make('span',{className:'candidate-table-missing',textContent:text});
  const commute=window.CandidateCommute;
  const best=()=>make('span',{className:'candidate-table-best',textContent:'가장 짧음'});
  const roadCells=(slot,out,back)=>{
   const estimates=items.map(item=>commute?.estimateFor(item,slot)??null);
   const both=x=>x.outMinutes+x.backMinutes,shortest=lowest(estimates,x=>x?both(x):NaN);
   return estimates.map((x,i)=>!x?[missing(commute===undefined||commute?.isPending(items[i],slot)?'계산 중…':'미계산')]:[
    out+' 약 '+x.outMinutes+'분 · '+back+' 약 '+x.backMinutes+'분',
    make('small',{textContent:'편도 '+x.outMiles.toFixed(1)+' / '+x.backMiles.toFixed(1)+'마일'+(x.approximate?' · 건물·호수 위치 미확인':'')}),
    ...(both(x)===shortest?[best()]:[])]);
  };
  // Without a workplace these two rows would be empty for every home.
  const workplace=!!commute?.hasWorkplace(),fuels=items.map(item=>commute?.fuelFor(item)??null);
  const typedFuel=items.map(item=>item.monthlyCosts?.fuel??null);
  const fuelCells=fuels.map((x,i)=>typedFuel[i]!==null?[money(typedFuel[i]),make('small',{textContent:'직접 입력'})]:[x?'약 '+money(Math.round(x.usd)):missing(commute?.estimateFor(items[i])?'유가 자료·연비·출근일 확인 필요':
   commute?.isPending(items[i],'commute')?'계산 중…':'미계산')]);
  const showFuel=workplace||typedFuel.some(x=>x!==null);
  const workplaceLines=workplace?[['통근 추정 (교통량 제외)',roadCells('commute','출근','퇴근')]]:[];
  // Reference total, with its items on request. Fuel moves into the open list, so that
  // the visible lines add up to the total.
  const costs=items.map(costOf),hasCosts=costs.every(Boolean);
  const costLines=[];
  if(hasCosts){
   const cheapest=window.CandidateCosts.comparable(costs)?lowest(costs,x=>x.total):null;
   const toggle=button(costsOpen?'항목 접기':'항목 보기',()=>{
    costsOpen=!costsOpen;drawTable();
    document.getElementById('candidateCostToggle')?.focus();
   });
   toggle.id='candidateCostToggle';
   toggle.setAttribute('aria-expanded',String(costsOpen));
   toggle.setAttribute('aria-label','월 총비용 '+toggle.textContent);
   costLines.push([['월 총비용 (참고) ',toggle],costs.map(x=>x.total===null?[missing('임대료를 입력하면 계산')]:
    [make('span',{className:'candidate-table-total',textContent:'약 '+money(x.total)}),...(x.total===cheapest?[' ',make('span',{className:'candidate-table-best',textContent:'가장 낮음'})]:[]),
     ...(x.missing.length?[make('small',{textContent:'빠짐: '+x.missing.join(', ')})]:[])])]);
   if(costsOpen)window.CandidateCosts.ITEMS.forEach(({key,label},i)=>{
    if(key==='fuel'&&showFuel){costLines.push(['· '+label,fuelCells]);return;}
    costLines.push(['· '+label,costs.map(({lines})=>lines[i].usd===null?[missing('빠짐')]:
     [money(lines[i].usd),make('small',{textContent:lines[i].basis})])]);
   });
  }
  if(showFuel&&!(hasCosts&&costsOpen))costLines.push(['월 유류비 추정',fuelCells]);
  const hasLinks=items.some(item=>commute?.directions(item).length);
  const linkCells=items.map((item,i)=>{
   const links=commute?.directions(item)||[];
   return links.length?links.map(({label,href})=>{
    const link=make('a',{href,target:'_blank',rel:'noopener noreferrer',textContent:label+' ↗',className:'candidate-table-link'});
    link.setAttribute('aria-label','후보 '+(i+1)+' '+label+' 경로를 Google 지도에서 보기');
    return link;
   }):[missing('목적지 없음')];
  });
  const minutes=key=>amounts(item=>item.travelMinutes?.[key]??NaN,value=>value+'분','가장 짧음');
  // Destinations A and B: road estimate when an address is saved, typed minutes when present.
  const destinationLines=store.DESTINATIONS.flatMap(slot=>{
   const label=book.destinationLabel(slot),typed=items.some(item=>item.travelMinutes?.[slot]);
   const set=!!book.destinations()[slot].address;
   return [...(set?[[label+' (교통량 제외)',roadCells(slot,'가는 길','오는 길')]]:[]),
    ...(typed?[[label+' (직접 확인)',minutes(slot)]]:[])];
  });
  const lines=[
   ['월 임대료',amounts(item=>item.homeNotes?.monthlyRent??NaN,value=>make('span',{className:'candidate-table-rent',textContent:money(value)}),'가장 낮음')],
   ...costLines,...workplaceLines,...(hasLinks?[['Google 지도 경로',linkCells]]:[]),
   ['출근 시간 (직접 확인)',minutes('commute')],...destinationLines,
   ['학교 (참고)',items.map((item,i)=>schoolCell(i))],
   ['남은 확인',items.map((item,i)=>{
    const open=checksOf(item,costs[i]).filter(x=>!x.done);
    return [open.length?open.map(x=>x.label).join(', '):'없음'];
   })],
   ['방문',items.map(item=>[store.VISIT[item.visitStatus]])],
   ['계약 검토',items.map(item=>[store.LEASE[item.leaseStatus]])],
   ['매물',items.map((item,i)=>[item.listingUrl?listingLink(item.listingUrl,'매물 보기 ↗','후보 '+(i+1)):make('span',{className:'candidate-table-missing',textContent:'링크 없음'})])],
   ['메모',items.map(item=>[item.memo?make('span',{className:'candidate-table-memo',textContent:item.memo}):make('span',{className:'candidate-table-missing',textContent:'없음'})])]
  ];
  // Explicit roles: the phone layout changes display, which drops table semantics.
  const cell=(tag,role,...children)=>{const node=make(tag,{},...children);node.setAttribute('role',role);return node;};
  const head=cell('tr','row',cell('td','cell'),...items.map((item,i)=>
   cell('th','columnheader',make('b',{textContent:'후보 '+(i+1)}),make('span',{textContent:item.typedAddress}))));
  const body=lines.map(([label,cells])=>cell('tr','row',cell('th','rowheader',...[label].flat()),...cells.map(parts=>cell('td','cell',...parts))));
  const grid=make('table',{},make('caption',{textContent:'나란히 비교 · 임대료와 직접 확인한 이동시간은 입력한 값'}),
   cell('thead','rowgroup',head),cell('tbody','rowgroup',...body));
  grid.setAttribute('role','table');
  grid.style.setProperty('--candidates',items.length);
  // A background redraw must not take the keyboard focus away from the toggle.
  const onToggle=document.activeElement?.id==='candidateCostToggle';
  table.replaceChildren(grid);
  if(onToggle)document.getElementById('candidateCostToggle')?.focus({preventScroll:true});
  if(hasCosts&&costsOpen){
   const note=make('p',{className:'source'});
   note.dataset.footnotesKeep='';
   fillCostNote(note,costs.map(x=>x.city),'월 총비용은 임대료에 항목별 추정치나 직접 입력한 금액을 더한 참고값입니다. 금액은 위 후보 목록의 수정에서 바꿉니다. ');
   table.append(note);
  }
  const basis=fuels.find((x,i)=>x&&typedFuel[i]===null);
  if(basis){
   const note=make('p',{className:'source',textContent:'월 유류비: 월 '+basis.days+'일 왕복, '+basis.mpg+' MPG, AAA '+basis.priceDate+' 지역 평균 $'+basis.price.toFixed(2)+
   '/gal 기준이며 통행료·주차비는 빠져 있습니다. 출근일과 연비는 출퇴근 경로의 월 출퇴근 비용에서 바꿉니다.'});
   note.dataset.footnotesKeep='';
   table.append(note);
  }
 }

 // Sits under the table and outlives its redraws, so typing here is never interrupted.
 function createWorkplaceForm(){
  const address=make('input',{type:'text',id:'candidateWorkplace',maxLength:200,autocomplete:'off',placeholder:'번지와 도로명 일부 입력'});
  const suggestions=make('div',{id:'candidateWorkplaceSuggestions',className:'home-suggestion-list',hidden:true});
  suggestions.setAttribute('role','listbox');
  suggestions.setAttribute('aria-label','직장 주소 추천');
  for(const [key,value] of Object.entries({role:'combobox','aria-autocomplete':'list','aria-haspopup':'listbox',
   'aria-expanded':'false','aria-controls':suggestions.id}))address.setAttribute(key,value);
  window.attachTexasAddressSuggestions?.(address,suggestions,()=>{});
  const status=make('p',{className:'source'});
  status.setAttribute('role','status');
  const about=make('p',{className:'source',textContent:'누르면 직장 주소와 위치를 아직 확인하지 않은 저장된 집 주소가 Esri로, 좌표가 OSRM으로 전송됩니다. 그 뒤로는 직장 주소를 지울 때까지 주소를 검색하거나 집·직장이 바뀌거나 새로고침할 때 자동으로 다시 계산합니다. 주소를 입력하는 동안에도 추천을 위해 Esri로 전송됩니다. 직장 주소는 이 브라우저에만 저장되며, 아래 출퇴근 경로에서 바꾸거나 지울 수 있습니다.'});
  about.dataset.footnotesKeep=status.dataset.footnotesKeep='';
  const form=make('form',{noValidate:true,hidden:true},
   make('div',{className:'home-address-autocomplete'},make('label',{},'직장 주소',address),suggestions),
   make('button',{type:'submit',className:'mini-btn',textContent:'저장하고 통근 계산'}),status,about);
  const open=button('직장 정하기',()=>{form.hidden=false;open.hidden=true;address.focus();});
  const intro=make('p',{className:'source'},'직장을 정하면 통근 추정과 월 유류비도 이 표에 나옵니다. ',open);
  intro.dataset.footnotesKeep='';
  form.addEventListener('submit',event=>{
   event.preventDefault();
   const ok=!!window.WorkplaceDestinations?.choose(address.value);
   address.setAttribute('aria-invalid',String(!ok));
   status.textContent=ok?'':'번지와 TX가 있는 주소를 입력하거나 추천 주소를 고르세요.';
   if(!ok){address.focus();return;}
   form.reset();form.hidden=true;open.hidden=false;
   window.CandidateCommute.calculate();
   table.focus({preventScroll:true});
  });
  return make('div',{className:'candidate-workplace',hidden:true},intro,form);
 }
 function drawWorkplaceForm(compared){
  workplaceForm.hidden=compared<2||!window.CandidateCommute||!window.WorkplaceDestinations||window.CandidateCommute.hasWorkplace();
 }

 function loadStyles(){
  if(document.querySelector('link[data-candidate-library-css]'))return;
  const css=make('link',{rel:'stylesheet',href:'./features/candidate-library.css?v=7'});
  css.dataset.candidateLibraryCss='1';
  document.head.append(css);
 }
 let optionalLoaded=false;
 function loadOptional(){
  if(optionalLoaded)return;
  optionalLoaded=true;
  loadStyles();
  const script=make('script',{src:'./features/candidate-commute.js?v=4'});
  script.addEventListener('error',()=>{window.CandidateCommute=null;book.refresh();});
  document.head.append(script);
  // Without it the rent still shows; only the reference total is left out.
  const costs=make('script',{src:'./features/candidate-costs.js?v=3'});
  costs.addEventListener('load',()=>book.refresh());
  document.head.append(costs);
 }

 // ---- Destinations A and B ----------------------------------------------
 function createDestinationForm(){
  const status=make('p',{className:'source',id:'candidateDestinationStatus'}),summary=make('summary',{});
  status.setAttribute('role','status');
  const fields={};
  let edited=false;
  const groups=store.DESTINATIONS.map((slot,i)=>{
   const title='목적지 '+'AB'[i];
   const name=make('input',{type:'text',maxLength:store.MAX_NAME,autocomplete:'off',placeholder:i?'예: 학원':'예: 교회'});
   const address=make('input',{type:'text',id:slot+'Address',maxLength:200,autocomplete:'off',placeholder:'번지와 도로명 일부 입력'});
   const suggestions=make('div',{id:slot+'Suggestions',className:'home-suggestion-list',hidden:true});
   suggestions.setAttribute('role','listbox');
   suggestions.setAttribute('aria-label',title+' 주소 추천');
   for(const [key,value] of Object.entries({role:'combobox','aria-autocomplete':'list','aria-haspopup':'listbox',
    'aria-expanded':'false','aria-controls':suggestions.id}))address.setAttribute(key,value);
   window.attachTexasAddressSuggestions?.(address,suggestions,()=>{edited=true;});
   fields[slot]={name,address};
   return make('fieldset',{},make('legend',{textContent:title}),make('label',{},'이름 (선택)',name),
    make('div',{className:'home-address-autocomplete'},make('label',{},'주소',address),suggestions));
  });
  const form=make('form',{noValidate:true},...groups,make('button',{type:'submit',className:'mini-btn',textContent:'목적지 저장'}),status,
   make('p',{className:'source',textContent:'저장하면 집 주소를 검색하거나 후보로 저장할 때마다 이동시간을 자동으로 계산합니다. 이때 집과 목적지 주소는 Esri로, 좌표는 OSRM으로 전송됩니다. 주소를 입력하는 동안에도 추천을 위해 Esri로 전송됩니다. 목적지는 이 브라우저와 직접 내보낸 JSON 파일에만 저장됩니다. 지우려면 칸을 비우고 저장하세요.'}));
  form.lastChild.dataset.footnotesKeep='';
  form.addEventListener('input',()=>{edited=true;});
  form.addEventListener('submit',event=>{
   event.preventDefault();
   const result=book.setDestinations(Object.fromEntries(Object.entries(fields).map(([slot,x])=>[slot,{name:x.name.value,address:x.address.value}])));
   for(const [slot,x] of Object.entries(fields))x.address.setAttribute('aria-invalid',String(slot===result.slot));
   status.textContent=result.message;
   if(result.ok){edited=false;sync();}else fields[result.slot].address.focus();
  });
  const node=make('details',{className:'candidate-destinations'},summary,form);
  node.addEventListener('toggle',()=>{if(node.open)loadStyles();});
  function sync(){
   const saved=book.destinations(),set=store.DESTINATIONS.filter(slot=>saved[slot].address);
   summary.textContent='목적지 A·B 설정 · '+(set.length?set.map(book.destinationLabel).join(', '):'저장된 목적지 없음');
   if(edited)return;
   for(const [slot,x] of Object.entries(fields)){x.name.value=saved[slot].name;x.address.value=saved[slot].address;}
  }
  return {node,sync};
 }

 function draw(){
  const items=book.items();
  // Only people with saved homes or destinations need the styles and the time module.
  if(items.length||Object.values(book.destinations()).some(x=>x.address))loadOptional();
  destinationForm.sync();
  count.textContent='저장된 후보 '+items.length+'곳 · 이 브라우저에만 저장';
  for(const [id,row] of rows)if(!items.some(x=>x.id===id)){row.node.remove();rows.delete(id);}
  items.forEach((item,i)=>{
   if(!rows.has(item.id))rows.set(item.id,createRow(item));
   const row=rows.get(item.id);
   updateRow(row,item);
   if(list.children[i]!==row.node)list.insertBefore(row.node,list.children[i]||null);
  });
  exportButton.hidden=clearButton.hidden=checksNote.hidden=!items.length;
  undoButton.hidden=!book.canUndo();
  drawTable();
 }

 function exportFile(){
  const now=new Date(),pad=n=>String(n).padStart(2,'0');
  const url=URL.createObjectURL(new Blob([book.exportText()],{type:'application/json'}));
  const link=make('a',{href:url,download:'tx-home-candidates-'+now.getFullYear()+'-'+pad(now.getMonth()+1)+'-'+pad(now.getDate())+'.json'});
  document.body.append(link);link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),10000);
  book.announce('후보 '+book.items().length+'곳을 JSON 파일로 내보냈습니다. 집 주소와 메모, 목적지 주소가 들어 있으니 공개된 곳에 올리지 마세요.');
 }
 async function importFile(input){
  const file=input.files[0];
  input.value='';
  if(!file)return;
  if(file.size>store.MAX_IMPORT_BYTES){book.announce('후보 파일이 너무 큽니다. 저장된 후보는 바뀌지 않았습니다.');return;}
  let text;
  try{text=await file.text();}catch{book.announce('파일을 읽지 못했습니다. 저장된 후보는 바뀌지 않았습니다.');return;}
  book.importText(text);
 }
 document.addEventListener('DOMContentLoaded',()=>{
  const status=document.getElementById('candidateStatus'),cards=document.getElementById('candidateCards');
  if(!status||!cards)return;
  count=make('strong',{});
  list=make('ul',{className:'candidate-library-list'});
  checksNote=make('p',{className:'source',hidden:true,textContent:'집마다 ○는 남은 확인, ✓는 끝난 확인입니다. 누르면 입력 칸이 열립니다. 점수나 순위가 아니며, 지도 자료와 교통량 제외 추정만으로는 확인으로 치지 않습니다.'});
  checksNote.dataset.footnotesKeep='';
  table=make('div',{className:'candidate-table',hidden:true});
  const file=make('input',{type:'file',accept:'.json,application/json',hidden:true,id:'candidateImportFile'});
  file.addEventListener('change',()=>importFile(file));
  exportButton=button('JSON 내보내기',exportFile);
  clearButton=button('전체 삭제',()=>{book.clear();undoButton.focus();});
  undoButton=button('삭제 되돌리기',()=>book.undo());
  destinationForm=createDestinationForm();
  exportButton.id='candidateExport';clearButton.id='candidateClear';undoButton.id='candidateUndo';
  const importButton=button('JSON 가져오기',()=>file.click());
  importButton.id='candidateImport';
  const section=make('section',{className:'candidate-library'},
   make('div',{className:'candidate-library-bar'},count,' ',exportButton,' ',importButton,' ',clearButton,' ',undoButton,file),destinationForm.node,checksNote,list);
  section.setAttribute('aria-label','저장된 집 후보');
  status.after(section);
  table.tabIndex=-1;
  workplaceForm=createWorkplaceForm();
  cards.before(table,workplaceForm);
  book.subscribe(draw);
 });
})();
