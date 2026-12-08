(function(root){'use strict';
const G=root.BioGlucose, copy=b=>JSON.parse(JSON.stringify(b)), other=a=>a==='A'?'B':'A';
const boardKey=b=>JSON.stringify([G.cardIds.map(id=>{const c=b.cards[id];return [c.active,c.x,c.y,c.matter,c.respiration]}),G.pairs.map(p=>{const l=b.links[p.id];return [l.active,l.from,l.to,l.hormone]})]);
// Empty organ placement/removal is layout; deleting an organ with matter or links changes knowledge.
const knowledgeKey=b=>JSON.stringify([G.cardIds.map(id=>[b.cards[id].matter,b.cards[id].respiration]),G.pairs.map(p=>[b.links[p.id].active,b.links[p.id].hormone])]);
const assert=(v,m)=>{if(!v)throw Error(m)};
function start(board=G.blank()){assert(G.valid(board),'快照格式錯誤');return {mode:'single',phase:'edit',actor:'A',board:copy(board),proposal:null,online:{A:true,B:true},counts:{A:{agree:0,unclear:0,disagree:0},B:{agree:0,unclear:0,disagree:0}},checks:[],seq:0,clarifyAt:null,reviewNote:'',last:null};}
const canEdit=(s,a)=>s.phase==='edit'&&s.actor===a&&s.online[a]&&(s.mode==='single'||s.online[other(a)]);
const canReview=(s,a)=>s.mode==='guided'&&['review','clarify'].includes(s.phase)&&a===other(s.actor)&&s.online.A&&s.online.B;
function step(prev,event){const s=copy(prev),a=event.actor;switch(event.type){
case 'enable':assert(s.mode==='single','已在引導模式');assert(s.online.A&&s.online.B,'雙方必須在線');s.mode='guided';s.actor='A';s.phase='edit';s.last='已啟用引導式協作';break;
case 'disable':assert(s.mode==='guided','尚未啟用');s.mode='single';s.actor='A';s.phase='edit';s.proposal=null;s.clarifyAt=null;s.reviewNote='';s.last='已回到單機；未確認提案已撤回';break;
case 'connection':assert(a==='A'||a==='B','裝置不明');s.online[a]=!!event.online;s.last=s.online[a]?'裝置已重新連線':'裝置暫時斷線';break;
case 'change':{assert(canEdit(s,a),'沒有操作權或等待連線');assert(G.valid(event.board),'快照格式錯誤');let b=copy(event.board);if(boardKey(b)===boardKey(s.board))return prev;b.revision=s.board.revision+1;assert(G.valid(b),'作答版本超出範圍');if(s.mode==='single'||knowledgeKey(b)===knowledgeKey(s.board)){s.board=b;s.last='作答已更新';}else{s.proposal=b;s.phase='review';s.reviewNote='';s.last='等待同伴審核';}break;}
case 'review':{assert(canReview(s,a),'沒有審核權或等待連線');assert(['agree','unclear','disagree'].includes(event.choice),'未知審核選項');s.counts[a][event.choice]++;if(event.choice==='unclear'){s.phase='clarify';s.clarifyAt=s.clarifyAt??(event.now??Date.now());s.reviewNote='請同伴口頭解釋';s.last='正在釐清概念';}else{if(event.choice==='agree'){s.board=s.proposal;s.last='提案成立；交換操作權';}else s.last='原提案撤回；新操作者自由操作';s.proposal=null;s.actor=a;s.phase='edit';s.clarifyAt=null;s.reviewNote='';}break;}
case 'check':assert(canEdit(s,a),'目前不能檢查');s.checks.push({actor:a,revision:s.board.revision,result:G.result(s.board)});s.last='已記錄檢查結果';break;
default:throw Error('未知事件');}s.seq++;return s;}
root.GuidedCore=Object.freeze({start,step,canEdit,canReview,other,boardKey,knowledgeKey});
})(globalThis);
