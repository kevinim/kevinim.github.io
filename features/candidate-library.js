'use strict';
// Saved-candidate list, JSON backup and the side-by-side table.
// All user text is written with textContent / value; nothing here sends data.
(function(){
 const book=window.CandidateBook,store=window.CandidateStore;
 if(!book||!store)return;
 const rows=new Map();
 let list,table,count,exportButton,clearButton,undoButton;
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
  const fields={
   listingUrl:make('input',{type:'url',maxLength:2048,autocomplete:'off',placeholder:'https://…'}),
   monthlyRent:make('input',{type:'number',inputMode:'numeric',min:'1',max:'30000',step:'1'}),
   visitStatus:choices(store.VISIT),
   leaseStatus:choices(store.LEASE),
   memo:make('textarea',{rows:3,maxLength:store.MAX_MEMO})
  };
  const problems={listingUrl:'매물 링크는 https:// 로 시작하는 전체 주소를 입력하세요.',
   monthlyRent:'월 임대료는 1~30,000달러 정수를 입력하거나 비워 주세요.'};
  for(const [key,input] of Object.entries(fields)){
   input.dataset.libraryField=key;
   input.addEventListener('change',()=>{
    const ok=book.update(id,key,input.value);
    input.setAttribute('aria-invalid',String(!ok));
    if(!ok)book.announce(problems[key]+' 이전 값이 그대로 저장되어 있습니다.');
   });
  }
  const field=(text,input,className='')=>make('label',{className},text,input);
  const node=make('li',{className:'candidate-library-item'},
   make('label',{className:'candidate-library-pick'},compare,make('span',{},'비교')),
   make('div',{className:'candidate-library-main'},make('strong',{textContent:address}),facts,link),
   make('details',{className:'candidate-library-edit'},make('summary',{},'링크·상태·메모 수정'),
    make('div',{className:'candidate-library-fields'},
     field('매물 링크',fields.listingUrl,'wide'),field('월 임대료 ($)',fields.monthlyRent),
     field('방문 상태',fields.visitStatus),field('계약 검토 상태',fields.leaseStatus),
     field('메모',fields.memo,'wide')),
    make('div',{className:'candidate-library-actions'},
     button('지도에서 보기',()=>book.openOnMap(book.items().find(x=>x.id===id))),
     button('후보 삭제',()=>{book.remove(id);undoButton.focus();}))));
  return {node,compare,facts,link,fields,url:null};
 }
 function valueOf(item,key){
  return key==='monthlyRent'?String(item.homeNotes?.monthlyRent??''):item[key]||'';
 }
 function updateRow(row,item){
  row.compare.checked=item.compared;
  const rent=item.homeNotes?.monthlyRent,commute=window.CandidateCommute?.estimateFor(item);
  row.facts.replaceChildren(...[rent?'월 '+money(rent):'임대료 미입력',store.VISIT[item.visitStatus],store.LEASE[item.leaseStatus],
    ...(commute?['통근 추정 '+commute.outMinutes+'분 (교통량 제외)']:[])]
   .map(textContent=>make('span',{textContent})));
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
 function drawTable(){
  const items=book.compared();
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
  const commutes=items.map(item=>commute?.estimateFor(item)??null);
  const both=x=>x.outMinutes+x.backMinutes,shortest=lowest(commutes,x=>x?both(x):NaN);
  const commuteCells=commutes.map(x=>!x?[missing('미계산')]:[
   '출근 약 '+x.outMinutes+'분 · 퇴근 약 '+x.backMinutes+'분',
   make('small',{textContent:'편도 '+x.outMiles.toFixed(1)+' / '+x.backMiles.toFixed(1)+'마일'+(x.approximate?' · 건물·호수 위치 미확인':'')}),
   ...(both(x)===shortest?[make('span',{className:'candidate-table-best',textContent:'가장 짧음'})]:[])]);
  const fuels=items.map(item=>commute?.fuelFor(item)??null);
  const fuelCells=fuels.map((x,i)=>[x?'약 '+money(Math.round(x.usd)):missing(commutes[i]?'유가 자료·연비·출근일 확인 필요':'미계산')]);
  const linkCells=items.map((item,i)=>{
   const links=commute?.directions(item)||[];
   return links.length?links.map(({label,href})=>{
    const link=make('a',{href,target:'_blank',rel:'noopener noreferrer',textContent:label+' ↗',className:'candidate-table-link'});
    link.setAttribute('aria-label','후보 '+'ABC'[i]+' '+label+' 경로를 Google 지도에서 보기');
    return link;
   }):[missing('목적지 없음')];
  });
  const minutes=key=>amounts(item=>item.travelMinutes?.[key]??NaN,value=>value+'분','가장 짧음');
  const lines=[
   ['월 임대료',amounts(item=>item.homeNotes?.monthlyRent??NaN,money,'가장 낮음')],
   ['통근 추정 (교통량 제외)',commuteCells],['월 유류비 추정',fuelCells],['Google 지도 경로',linkCells],
   ['출근 시간 (직접 확인)',minutes('commute')],['교회',minutes('church')],['발레 수업',minutes('ballet')],
   ['학교 (참고)',items.map((item,i)=>schoolCell(i))],
   ['방문',items.map(item=>[store.VISIT[item.visitStatus]])],
   ['계약 검토',items.map(item=>[store.LEASE[item.leaseStatus]])],
   ['매물',items.map((item,i)=>[item.listingUrl?listingLink(item.listingUrl,'매물 보기 ↗','후보 '+'ABC'[i]):make('span',{className:'candidate-table-missing',textContent:'링크 없음'})])],
   ['메모',items.map(item=>[item.memo?make('span',{className:'candidate-table-memo',textContent:item.memo}):make('span',{className:'candidate-table-missing',textContent:'없음'})])]
  ];
  // Explicit roles: the phone layout changes display, which drops table semantics.
  const cell=(tag,role,...children)=>{const node=make(tag,{},...children);node.setAttribute('role',role);return node;};
  const head=cell('tr','row',cell('td','cell'),...items.map((item,i)=>
   cell('th','columnheader',make('b',{textContent:'후보 '+'ABC'[i]}),make('span',{textContent:item.typedAddress}))));
  const body=lines.map(([label,cells])=>cell('tr','row',cell('th','rowheader',label),...cells.map(parts=>cell('td','cell',...parts))));
  const grid=make('table',{},make('caption',{textContent:'나란히 비교 · 임대료와 직접 확인한 이동시간은 입력한 값'}),
   cell('thead','rowgroup',head),cell('tbody','rowgroup',...body));
  grid.setAttribute('role','table');
  grid.style.setProperty('--candidates',items.length);
  table.replaceChildren(grid);
  const basis=fuels.find(Boolean);
  if(basis){
   const note=make('p',{className:'source',textContent:'월 유류비: 월 '+basis.days+'일 왕복, '+basis.mpg+' MPG, AAA '+basis.priceDate+' 지역 평균 $'+basis.price.toFixed(2)+
   '/gal 기준이며 통행료·주차비는 빠져 있습니다. 출근일과 연비는 출퇴근 경로의 월 출퇴근 비용에서 바꿉니다.'});
   note.dataset.footnotesKeep='';
   table.append(note);
  }
 }

 function draw(){
  const items=book.items();
  if(items.length&&!document.querySelector('link[data-candidate-library-css]')){
   const css=make('link',{rel:'stylesheet',href:'./features/candidate-library.css?v=2'});
   css.dataset.candidateLibraryCss='1';
   // Only people with saved homes need the commute module.
   document.head.append(css,make('script',{src:'./features/candidate-commute.js?v=1'}));
  }
  count.textContent='저장된 후보 '+items.length+'곳 · 이 브라우저에만 저장';
  for(const [id,row] of rows)if(!items.some(x=>x.id===id)){row.node.remove();rows.delete(id);}
  items.forEach((item,i)=>{
   if(!rows.has(item.id))rows.set(item.id,createRow(item));
   const row=rows.get(item.id);
   updateRow(row,item);
   if(list.children[i]!==row.node)list.insertBefore(row.node,list.children[i]||null);
  });
  exportButton.hidden=clearButton.hidden=!items.length;
  undoButton.hidden=!book.canUndo();
  drawTable();
 }

 function exportFile(){
  const now=new Date(),pad=n=>String(n).padStart(2,'0');
  const url=URL.createObjectURL(new Blob([book.exportText()],{type:'application/json'}));
  const link=make('a',{href:url,download:'tx-home-candidates-'+now.getFullYear()+'-'+pad(now.getMonth()+1)+'-'+pad(now.getDate())+'.json'});
  document.body.append(link);link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),10000);
  book.announce('후보 '+book.items().length+'곳을 JSON 파일로 내보냈습니다. 집 주소와 메모가 들어 있으니 공개된 곳에 올리지 마세요.');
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
  table=make('div',{className:'candidate-table',hidden:true});
  const file=make('input',{type:'file',accept:'.json,application/json',hidden:true,id:'candidateImportFile'});
  file.addEventListener('change',()=>importFile(file));
  exportButton=button('JSON 내보내기',exportFile);
  clearButton=button('전체 삭제',()=>{book.clear();undoButton.focus();});
  undoButton=button('삭제 되돌리기',()=>book.undo());
  exportButton.id='candidateExport';clearButton.id='candidateClear';undoButton.id='candidateUndo';
  const importButton=button('JSON 가져오기',()=>file.click());
  importButton.id='candidateImport';
  const section=make('section',{className:'candidate-library'},
   make('div',{className:'candidate-library-bar'},count,' ',exportButton,' ',importButton,' ',clearButton,' ',undoButton,file),list);
  section.setAttribute('aria-label','저장된 집 후보');
  status.after(section);
  cards.before(table);
  book.subscribe(draw);
 });
})();
