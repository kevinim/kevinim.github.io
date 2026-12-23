'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {context,response,flush}=require('./helpers/bounded-context.cjs');
async function load({claim=false}={}){
 let finish;const framed=[];const h=context(()=>new Promise(resolve=>{finish=resolve}));let fits=0;
 h.ctx.__map={fitBounds(){fits++}};h.ctx.L={featureGroup:shapes=>({getBounds(){framed.push(...shapes.map(s=>s.zip))}}),geoJSON:f=>({zip:f.properties.ZCTA5CE20,getBounds:()=>({isValid:()=>true,getCenter:()=>({lat:33,lng:-96})})})};
 h.run('map=__map;drawZip=()=>{};');
 const task=h.ctx.loadZipShapes();await flush();if(claim)h.ctx.claimMapViewport();
 const zips=JSON.parse(h.run('JSON.stringify(DATA.map(x=>x.z))'));
 finish(response({type:'FeatureCollection',features:zips.map(ZCTA5CE20=>({type:'Feature',properties:{ZCTA5CE20},geometry:{type:'Polygon',coordinates:[]}}))}));
 await task;return {fits,framed};
}
test('first map frames every start ZIP when no other view owns it',async()=>
 assert.deepEqual(await load(),{fits:1,framed:['75078','75013','75002','75069','75070','75071','75072','75022','75028','75067','75057','75077']}));
test('late ZIP geometry cannot overwrite an already claimed map viewport',async()=>assert.equal((await load({claim:true})).fits,0));
