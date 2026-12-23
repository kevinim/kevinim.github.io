(function(root,factory){
 const api=factory();
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
 if(root)root.TxZipBoundaries=api;
})(typeof window!=='undefined'?window:null,function(){
 'use strict';
 // Smaller download of dfw-zcta-boundaries.geojson with every coordinate kept.
 // Lines that neighboring ZIPs share are stored once. All points form one walk:
 // x and y hold integer steps as text, lengths says how many points each line has.
 // Regenerate with: node scripts/build-zip-boundary-compact.cjs
 const FILE='./data/dfw-zcta-boundaries.compact.json';
 const FORMAT='tx-zip-arcs-1';

 // Each step is zigzag-signed base-32 digits, lowest first, offset to printable ASCII.
 function readSteps(text){
  const steps=[];
  let value=0,shift=0;
  for(let i=0;i<text.length;i++){
   const digit=text.charCodeAt(i)-63;
   if(!(digit>=0&&digit<64)||shift>25)throw Error('ZIP boundary step');
   value|=(digit&31)<<shift;
   if(digit&32)shift+=5;
   else{steps.push(value&1?-(value>>1)-1:value>>1);value=0;shift=0}
  }
  if(shift)throw Error('ZIP boundary step');
  return steps;
 }

 function decode(compact){
  if(compact?.format!==FORMAT||!(compact.scale>0)||!Array.isArray(compact.lengths)||
   !Array.isArray(compact.zips)||!compact.zips.length)throw Error('ZIP boundary format');
  const xs=readSteps(compact.x),ys=readSteps(compact.y);
  if(xs.length!==ys.length||xs.length!==compact.lengths.reduce((n,v)=>n+v,0))throw Error('ZIP boundary points');
  let at=0,x=0,y=0;
  const arcs=compact.lengths.map(length=>{
   const points=[];
   for(const end=at+length;at<end;at++){
    x+=xs[at];y+=ys[at];
    points.push([x/compact.scale,y/compact.scale]);
   }
   return points;
  });
  // A negative reference ~i walks arc i backwards.
  const ring=refs=>{
   const out=[];
   for(const ref of refs){
    const arc=arcs[ref<0?~ref:ref];
    if(!arc)throw Error('ZIP boundary arc');
    const count=arc.length;
    for(let i=out.length?1:0;i<count;i++){
     const p=arc[ref<0?count-1-i:i];
     out.push([p[0],p[1]]);
    }
   }
   return out;
  };
  return {type:'FeatureCollection',features:compact.zips.map(([zip,polygons,multi])=>{
   const coordinates=polygons.map(rings=>rings.map(ring));
   return {type:'Feature',
    geometry:multi?{type:'MultiPolygon',coordinates}:{type:'Polygon',coordinates:coordinates[0]},
    properties:{ZCTA5:zip,ZCTA5CE20:zip}};
  })};
 }

 // Resolves to null on any failure so the caller reads the original GeoJSON.
 async function load(){
  try{
   const res=await fetch(FILE,{cache:'default'});
   if(!res.ok)throw Error('HTTP '+res.status);
   return decode(await res.json());
  }catch(e){
   console.warn('Compact ZIP boundaries unavailable, reading the original file:',e);
   return null;
  }
 }
 return {FILE,FORMAT,decode,load};
});
