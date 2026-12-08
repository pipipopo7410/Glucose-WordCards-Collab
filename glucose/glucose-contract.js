(function(root){'use strict';
const ORGANS = [
 {name:'口腔',bg:'#fff0f3',bd:'#e9afbf',fg:'#87344b'},
 {name:'小腸',bg:'#fff0df',bd:'#e8bf85',fg:'#845216'},
 {name:'血管',bg:'#ffe8e9',bd:'#e7a6aa',fg:'#8d353c'},
 {name:'肝臟',bg:'#fff0e7',bd:'#dba491',fg:'#884c32'},
 {name:'肌肉組織',bg:'#eee8ff',bd:'#b8a5e2',fg:'#63458d'},
 {name:'脂肪組織',bg:'#fff4d9',bd:'#ebce83',fg:'#7d611b'},
 {name:'細胞粒線體',bg:'#e3faed',bd:'#94d6b1',fg:'#236c4c'}
];
const MATTERS=[
 {name:'澱粉',fg:'#fcd34d'},{name:'葡萄糖',fg:'#fdba74'},{name:'肝糖',fg:'#fca5a5'},
 {name:'脂肪',fg:'#fef08a'},{name:'氧氣',fg:'#67e8f9'}
];
const HORMONES=[{name:'胰島素',bg:'#79334f',bd:'#52213d',fg:'#ffffff'},{name:'升糖素',bg:'#f8b6c4',bd:'#df8198',fg:'#70263e'}]; // 腎上腺素僅在運動動畫裡暫時出現
const RULES=[
 {from:'口腔',to:'小腸',h:'',source:'澱粉',target:['澱粉','葡萄糖'],required:true},
 {from:'小腸',to:'血管',h:'',source:['澱粉','葡萄糖'],target:'葡萄糖',required:true},
 {from:'血管',to:'肝臟',h:'胰島素',source:'葡萄糖',target:'肝糖',required:true},
 {from:'肝臟',to:'血管',h:'升糖素',source:'肝糖',target:'葡萄糖',required:true},
 {from:'血管',to:'肌肉組織',h:'胰島素',source:'葡萄糖',target:'肝糖',required:true},
 {from:'血管',to:'脂肪組織',h:'胰島素',source:'葡萄糖',target:'脂肪',required:false},
 {from:'血管',to:'細胞粒線體',h:'胰島素',source:'葡萄糖',target:'葡萄糖',required:false}
];
const ALLOWED_MATTER={口腔:['澱粉'],小腸:['澱粉','葡萄糖'],血管:['葡萄糖'],肝臟:['肝糖'],肌肉組織:['肝糖'],脂肪組織:['脂肪'],細胞粒線體:['葡萄糖']};

const names=ORGANS.map(o=>o.name), matters=MATTERS.map(m=>m.name), hormones=HORMONES.map(h=>h.name);
const pairs=[]; for(let from=1;from<=7;from++)for(let to=1;to<=7;to++)if(from!==to)pairs.push({from,to,id:'l'+(pairs.length+1)});
const cardIds=names.map((_,i)=>'c'+(i+1));
const blank=()=>({schemaVersion:2,scenario:'glucose',revision:0,cards:Object.fromEntries(cardIds.map(id=>[id,{active:0,x:0,y:0,matter:'',respiration:0}])),links:Object.fromEntries(pairs.map(p=>[p.id,{active:0,from:0,to:0,hormone:''}]))});
const int=(v,lo,hi)=>Number.isInteger(v)&&v>=lo&&v<=hi;
function valid(b){if(!b||b.schemaVersion!==2||b.scenario!=='glucose'||!int(b.revision,0,1000000)||!b.cards||!b.links||Object.keys(b.cards).length!==7||Object.keys(b.links).length!==42)return false;
return cardIds.every((id,i)=>{const c=b.cards[id];return c&&Object.keys(c).length===5&&int(c.active,0,1)&&int(c.x,0,854)&&int(c.y,0,530)&&['',...matters].includes(c.matter)&&int(c.respiration,0,1)&&(!c.respiration||(i===6&&!c.matter&&c.active===1))&&(c.active===1||(!c.matter&&!c.respiration&&c.x===0&&c.y===0));})&&pairs.every(({from,to,id})=>{const l=b.links[id];return l&&Object.keys(l).length===4&&(l.active===0?l.from===0&&l.to===0&&l.hormone==='':l.active===1&&l.from===from&&l.to===to&&['',...hormones].includes(l.hormone)&&b.cards['c'+from].active===1&&b.cards['c'+to].active===1);});}
const counts=b=>({cards:cardIds.filter(id=>b.cards[id].active).length,links:pairs.filter(p=>b.links[p.id].active).length});
const match=(actual,expected)=>Array.isArray(expected)?expected.includes(actual):actual===expected;
function evaluate(b){if(!valid(b))throw Error('血糖快照格式不符');let core=0,extension=0,errors=[],relations=[];const used=new Set();
for(const r of RULES){const from=names.indexOf(r.from)+1,to=names.indexOf(r.to)+1,p=pairs.find(p=>p.from===from&&p.to===to),l=b.links[p.id],f=b.cards['c'+from],t=b.cards['c'+to];used.add(p.id);const causes=[];
if(!l.active){if(r.required)causes.push('MISSING_LINK');}else{if(l.hormone!==r.h)causes.push(l.hormone?'WRONG_HORMONE':'MISSING_HORMONE');if(!match(f.matter,r.source))causes.push(f.matter?'WRONG_SOURCE_MATTER':'MISSING_SOURCE_MATTER');if(!(match(t.matter,r.target)||(r.to==='細胞粒線體'&&t.respiration)))causes.push(t.matter?'WRONG_TARGET_MATTER':'MISSING_TARGET_MATTER');}
const state=!l.active?'missing':causes.length?'wrong':'correct';if(state==='correct'){if(r.required)core++;else extension++;}else if(r.required||l.active)errors.push({label:r.from+' → '+r.to,causes});relations.push({id:p.id,label:r.from+' → '+r.to,required:r.required,state,causes});}
for(const p of pairs)if(b.links[p.id].active&&!used.has(p.id))errors.push({label:names[p.from-1]+' → '+names[p.to-1],causes:['WRONG_LINK']});
for(const [i,id] of cardIds.entries()){const c=b.cards[id];if(c.active&&c.matter&&!ALLOWED_MATTER[names[i]].includes(c.matter))errors.push({label:names[i]+'（物質）',causes:['WRONG_MATTER']});}
return {core,extension,errors,relations,complete:core===5&&errors.length===0};}
const labels={MISSING_LINK:'尚未建立連線',WRONG_LINK:'不符合教材的方向／關係',MISSING_HORMONE:'尚未配置激素',WRONG_HORMONE:'激素錯誤',MISSING_SOURCE_MATTER:'起點物質未配置',WRONG_SOURCE_MATTER:'起點物質錯誤',MISSING_TARGET_MATTER:'終點物質未配置',WRONG_TARGET_MATTER:'終點物質錯誤',WRONG_MATTER:'物質錯誤'};
function result(b){const e=evaluate(b);return {evaluation:'glucose-v311',core:e.core,extension:e.extension,errors:e.errors.length,complete:e.complete?1:0};}
function draw(svg,b,{graded=false}={}){if(!valid(b))throw Error('快照格式不符');const ns='http://www.w3.org/2000/svg',mk=(tag,a={},t)=>{const n=document.createElementNS(ns,tag);for(const[k,v]of Object.entries(a))n.setAttribute(k,v);if(t!==undefined)n.textContent=t;return n;};const e=evaluate(b),states=new Map(e.relations.map(r=>[r.id,r.state]));svg.replaceChildren();svg.setAttribute('viewBox','0 0 1000 600');const defs=mk('defs'),base='garr-'+(svg.id||'map');for(const [k,color] of [['neutral','#64748b'],['correct','#087c61'],['wrong','#c34545']]){const m=mk('marker',{id:base+k,viewBox:'0 0 10 10',refX:9,refY:5,markerWidth:6,markerHeight:6,orient:'auto'});m.append(mk('path',{d:'M0 0L10 5L0 10Z',fill:color}));defs.append(m);}svg.append(defs,mk('rect',{width:1000,height:600,fill:'#f2f7fa',rx:12}));const tags=[];
for(const p of pairs){const l=b.links[p.id];if(!l.active)continue;const a=b.cards['c'+p.from],z=b.cards['c'+p.to],ax=a.x+73,ay=a.y+35,zx=z.x+73,zy=z.y+35,dx=zx-ax,dy=zy-ay,d=Math.hypot(dx,dy)||1,ux=dx/d,uy=dy/d,rev=pairs.find(q=>q.from===p.to&&q.to===p.from),shift=b.links[rev.id].active?13:0,trim=Math.min(d*.42,Math.min(73/Math.max(Math.abs(ux),.001),35/Math.max(Math.abs(uy),.001))),x1=ax+ux*trim-uy*shift,y1=ay+uy*trim+ux*shift,x2=zx-ux*trim-uy*shift,y2=zy-uy*trim+ux*shift,state=graded?(states.get(p.id)==='correct'?'correct':'wrong'):'neutral',color=state==='correct'?'#087c61':state==='wrong'?'#c34545':'#64748b';svg.append(mk('line',{x1,y1,x2,y2,stroke:color,'stroke-width':3,'marker-end':`url(#${base+state})`}));if(l.hormone)tags.push({x:(x1+x2)/2,y:(y1+y2)/2,t:l.hormone});}
for(const [i,id] of cardIds.entries()){const c=b.cards[id];if(!c.active)continue;const o=ORGANS[i];svg.append(mk('rect',{x:c.x,y:c.y,width:146,height:70,rx:12,fill:o.bg,stroke:o.bd,'stroke-width':2}),mk('text',{x:c.x+73,y:c.y+28,'text-anchor':'middle','font-size':22,fill:o.fg,'font-weight':700},o.name),mk('text',{x:c.x+73,y:c.y+53,'text-anchor':'middle','font-size':18,fill:'#233e4e'},c.respiration?'呼吸完成':c.matter||'未放物質'));}
for(const t of tags){const h=HORMONES.find(h=>h.name===t.t);svg.append(mk('rect',{x:t.x-42,y:t.y-12,width:84,height:24,rx:12,fill:h.bg,stroke:h.bd}),mk('text',{x:t.x,y:t.y+6,'text-anchor':'middle','font-size':17,fill:h.fg},t.t));}}
root.BioGlucose=Object.freeze({names,matters,hormones,pairs,cardIds,blank,valid,counts,evaluate,result,draw,labels});
})(globalThis);