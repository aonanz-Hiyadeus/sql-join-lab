import React,{useState as use,useEffect,useRef} from 'react'
import {createRoot} from 'react-dom/client'
import {ReactFlow,MiniMap,Background,Controls,Handle,Position,BaseEdge,getSmoothStepPath,useNodesState,MarkerType} from '@xyflow/react'
let english=false
const sayUI=(zh,en)=>english?en:zh
const captions={
 '足球数据库':'Football','电商数据库':'Retail','模拟赛程 · 6 场比赛':'Sample season · 6 matches','模拟交易 · 金额单位为元':'Sample transactions · CNY',
 '完整流程':'Full query','Q07 · 错连':'Q07 · Wrong key','Q16 · 漏掉零值':'Q16 · Missing zeros','Q19 · 重复计数':'Q19 · Double counting','哪些商品被退过':'Refunded products','实付被重复计算':'Duplicate payments','未付款订单':'Unpaid orders',
 '四种 JOIN 对比':'Compare joins','Q07 · 找主队':'Q07 · Home teams','Q08 · 找比赛日期':'Q08 · Match dates',
 '按比赛配对。105 场有球没牌，102 场有牌没球。':'Match by game. Game 105 has goals only. Game 102 has cards only.',
 '只看主队记录。match 存比赛编号，team 存球队编号。':'Home teams only. Match IDs are in match and team IDs in team.',
 '球员 11 的每一粒进球都会匹配他的每一张牌。对结果直接数行会重复计算进球。':'Each goal by player 11 pairs with every card for that player. Counting rows overcounts goals.',
 '用比赛编号找日期。一场比赛可以对应多粒进球。':'Look up dates by match ID. A match can have several goals.',
 '订单与付款':'Orders and payments','明细与退款':'Items and refunds','订单 101 分两次支付，105 尚未付款。':'Order 101 has two payments. Order 105 is unpaid.','明细 205 对应两条退款。':'Item 205 has two refunds.'
}
function caption(s,fallback=''){
 if(!english||!s)return s
 return Object.hasOwn(captions,s)?captions[s]:/[\u3400-\u9fff]/.test(s)?fallback:s
}
// Translate engine messages only. Never rewrite SQL or values from the database.
const messages=[
 [/^一次只运行一条 SELECT.*$/,'Run one SELECT at a time. WITH and set operations are unavailable.'],
 [/^分步演示需要.*$/,'Select directly from tables. Run subqueries separately.'],
 [/^中间结果超过.*$/,'Over 20,000 intermediate rows. Check joins or reduce the sample.'],
 [/^没有这张表 /,'Unknown table '],
 [/^按条件合并 (.+)，先看行数有没有增加。$/,'Join $1 and check whether the row count increases.'],
 [/^先取出 (.+) 的记录。$/,'Read rows from $1.'],
 [/^可能连错列。(.+) 指向 (.+)。要连 (.+)，请核对 (.+)。$/,'Possible key mismatch. $1 references $2. To join $3, check $4.'],
 [/^两列引用.*$/,'Both columns reference the same key. Every row for a given ID pairs with every matching row on the other side.'],
 [/^重复计数风险。多张明细表都连到 (.+)。先按.*$/,'Multiple detail tables join to $1. Aggregate each separately by that key to avoid double counting.'],
 [/^连接后从 (\d+) 行变成 0.*$/,'The join dropped all $1 rows. Check whether both columns use the same kind of ID.'],
 [/^这次 INNER JOIN 丢掉了 (\d+) .+$/,'INNER JOIN dropped $1 unmatched left rows. To include zeros, use LEFT JOIN and count non-null right IDs.'],
 [/^COUNT\(\*\) 也会数.*$/,'COUNT(*) includes NULL-padded rows. Count non-null primary keys to count events on one side.'],
 [/^WHERE 用到了右表 (.+)。如果.*$/,'WHERE references $1. Rejecting NULLs here removes unmatched rows from the left join.'],
 [/^逐行筛选.*$/,'Keep rows where the condition is true. Drop false and NULL.'],
 [/^(.+) 出现 (\d+) 次，只有 (\d+) 个不同编号。.*$/,'$1 appears $2 times with only $3 distinct IDs. Use DISTINCT or aggregate separately.'],
 [/^每个分组.*$/,'One row per group. The last column counts source rows.'],
 [/^按聚合后.*$/,'Keep groups that satisfy the aggregate filter.'],
 [/^只输出所选列.*$/,'Evaluate expressions and aggregates for the selected columns.'],
 [/^对所选列.*$/,'Remove duplicate output rows.'],
 [/^按指定的列.*$/,'Sort by the specified columns and directions.'],
 [/^截取指定范围。$/,'Return the requested range.']
]
function message(s){
 if(!english||!s)return s
 for(const [pattern,translation] of messages)if(pattern.test(s))return s.replace(pattern,translation)
 return s
}

let N,E,labels,names,source,title,cases,fields,initial,examples
const full=(n,c)=>n+'.'+c, left=e=>full(e.s,e.a),right=e=>full(e.t,e.b)
function activate(data){
;({nodes:N,edges:E,labels,names,source,title,cases,queries:examples}=data)
if(english){names={};labels={};title=caption(title,'Database')}
if(!examples.length)examples=[[sayUI("原表","Table data"),'SELECT * FROM '+N[0].id]]
initial=N.map(t=>({id:t.id,position:t.position,type:'entity',data:t,dragHandle:'.cap',width:t.width,height:t.height}))
fields=N.flatMap(t=>t.cols.map((c,i)=>({key:full(t.id,c.id),t,c,i})))
}
const field=k=>fields.find(f=>f.key===k),val=x=>x==null?'NULL':String(x)
const links=k=>E.filter(e=>left(e)===k||right(e)===k)
const colors=['#117760','#4354bd','#9c531f','#18658c','#823f8d','#9a413f']
const hue=id=>colors[N.findIndex(t=>t.id===id)%colors.length]
function Mark({name}){
 const paths={
 search:'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0M15 15l6 6',
 route:'M7 6h10a3 3 0 0 1 0 6H7a3 3 0 0 0 0 6h10M7 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0M21 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
 code:'M7 7l-5 5 5 5M17 7l5 5-5 5M14 4l-4 16',
 steps:'M3 5h4v4H3zM10 7h11M3 15h4v4H3zM10 17h11',
 join:'M15 12a6.5 6.5 0 1 1-13 0 6.5 6.5 0 1 1 13 0M22 12a6.5 6.5 0 1 1-13 0 6.5 6.5 0 1 1 13 0'
 }
 return <svg className="mark" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]}/></svg>
}
function SqlInk({sql}){
 const tokens=/--[^\n]*|\/\*[\s\S]*?(?:\*\/|$)|'(?:''|[^'])*'|"(?:""|[^"])*"|[\x60][^\x60]*[\x60]|\b(?:select|distinct|as|from|where|group|by|having|order|limit|offset|inner|left|right|full|outer|cross|join|on|using|and|or|is|not|null|in|like|asc|desc|case|when|then|else|end|union|all|between|over|partition)\b|\b(?:count|avg|max|min|sum|coalesce|round)\b(?=\s*\()|\b\d+(?:\.\d+)?\b/gi
 let parts=[],pos=0
 for(const m of sql.matchAll(tokens)){
   const v=m[0],type=/^[-/]/.test(v)?'comment':/^['"\x60\d]/.test(v)?'value':/^(count|avg|max|min|sum|coalesce|round)$/i.test(v)?'fn':'keyword'
   parts.push(sql.slice(pos,m.index),<span key={m.index} className={type}>{v}</span>)
   pos=m.index+v.length
 }
 return <pre aria-hidden="true">{parts}{sql.slice(pos)}{'\n'}</pre>
}
function Entity({id,data:d}){
 const wire=d.wire

 return <div className={'entity '+(d.dim?'dim':'')} style={{'--hue':d.tone}}>
 <div className="cap" onDoubleClick={()=>d.open(id)}><b>{id}</b><strong>{names[id]}</strong><button className="nodrag peek" title={sayUI("看原始数据","View rows")} onClick={()=>d.open(id)}>{d.rows.length}{sayUI(" 行 ↗"," rows ↗")}</button></div>
 <div className="mapname">{names[id]||id}{names[id]&&<small>{id}</small>}</div>{d.cols.map(c=>{const k=full(id,c.id),fk=E.some(e=>left(e)===k),incoming=E.some(e=>right(e)===k)
 return <div key={k} className={'row '+(d.hot.has(k)?'lit ':'')+(d.pick===k?'picked':'')}>
 <Handle type="target" position={Position.Left} id={c.id} style={{opacity:fk?1:0}}/>
 <button className="nodrag" data-field={k} draggable onDragStart={e=>{e.dataTransfer.setData('text/plain',k);e.dataTransfer.effectAllowed='copy'}} onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();wire(e.dataTransfer.getData('text/plain'),k)}} onClick={()=>d.select(k)}><b>{c.id}</b><small>{labels[k]||labels[c.id]||c.type}<span className="sampleval"> {d.rows.length?val(d.rows[0][d.cols.indexOf(c)]):"—"}</span></small>{c.pk&&<i>PK</i>}{fk&&<i>FK</i>}</button>
 <Handle type="source" position={Position.Right} id={c.id} style={{opacity:incoming?1:0}}/>
 </div>})}</div>
}
function Path(props){
 const {data:{route},sourceX:x,sourceY:y,targetX:X,targetY:Y}=props
 let path=getSmoothStepPath({...props,borderRadius:10})[0]
 if(route&&Math.abs(route[0].x-x)<10&&Math.abs(route[0].y-y)<10&&Math.abs(route.at(-1).x-X)<10&&Math.abs(route.at(-1).y-Y)<10)
 path='M'+x+' '+y+route.slice(1,-1).map(p=>' L'+p.x+' '+p.y).join('')+' L'+X+' '+Y
 return <>{props.style.opacity>.2&&<path d={path} fill="none" stroke="var(--light)" strokeWidth="6" strokeLinejoin="round" pointerEvents="none"/>}<BaseEdge path={path} style={props.style} markerStart={props.markerStart}/></>
}
const types={entity:Entity},edgeTypes={wire:Path}
function Grid({t,rows,hi,marked,chosen,click,heads,flags=[],cell}){
 const ref=useRef(null)
 useEffect(()=>{const box=ref.current,el=box.querySelector('.focus,.match');if(el){const y=el.getBoundingClientRect().top-box.getBoundingClientRect().top;if(y<34||y>box.clientHeight-36)box.scrollTop+=y-45}else box.scrollTop=0},[chosen,Array.from(marked||[]).join(','),hi])
 return <div ref={ref} className={'scroll '+(cell?'traceable':'')}><table><thead><tr>{(heads||t.cols.map(c=>c.id)).map((name,i)=><th key={i} className={i===hi?'key':''}>{english&&name==='组内行数'?'group_size':name}</th>)}</tr></thead><tbody>
 {rows.map((r,j)=><tr key={j} className={(marked?.has(j)?'match ':'')+(j===chosen?'focus ':'')+(flags[j]||'')} onClick={()=>click?.(j)}>{r.map((v,i)=><td key={i} onClick={cell?()=>cell(j,i):undefined} className={(i===hi?'key ':'')+(v==null?'nil':'')}>{i===0&&click?<button onClick={()=>click(j)}>{val(v)}</button>:val(v)}</td>)}</tr>)}
 </tbody></table>{!rows.length&&<p>{sayUI("没有匹配行","No matching rows")}</p>}</div>
}
function Field({k,set}){
 return <select aria-label={sayUI("连接字段","Join column")} value={k} onChange={e=>set(e.target.value)}>{N.map(t=><optgroup key={t.id} label={t.id}>{fields.filter(f=>f.t===t).map(f=><option key={f.key}>{f.key}</option>)}</optgroup>)}</select>
}
const modes=['INNER','LEFT','RIGHT','FULL']
const txt=x=>typeof x==='string'?"'"+x.replaceAll("'","''")+"'":String(x)
function Join({ex,start,write}){
 const [play,Play]=use(false)
 const [a,A]=use(ex.a),[b,B]=use(ex.b),[step,S]=use(0),[mode,M]=use(ex.mode||'INNER'),[side,D]=use(0)
 const l=field(a),r=field(b),filter=ex.filter&&l.t===field(ex.a).t?ex.filter:null
 const L=l.t.rows.filter(row=>!filter||row[l.t.cols.findIndex(c=>c.id===filter[0])]===filter[1]),R=r.t.rows
 const lm=L.map(()=>[]),rm=R.map(()=>[]),pairs=[]
 const bucket=new Map()
 R.forEach((row,j)=>{const k=row[r.i];if(k!=null){if(!bucket.has(k))bucket.set(k,[]);bucket.get(k).push(j)}})
 L.forEach((row,i)=>{for(const j of bucket.get(row[l.i])||[]){lm[i].push(j);rm[j].push(i);pairs.push([i,j])}})
 const lonely=arr=>arr.flatMap((v,i)=>v.length?[]:[i]),unL=lonely(lm),unR=lonely(rm)
 const keepL=['LEFT','FULL'].includes(mode),keepR=['RIGHT','FULL'].includes(mode)
 const all=[...pairs,...(keepL?unL.map(i=>[i,-1]):[]),...(keepR?unR.map(j=>[-1,j]):[])]
 const chosen=side?R:L,links=(side?rm:lm)[step]||[],mate=new Set(links),related=new Set()
 const rows=all.slice(0,300).map(([i,j],k)=>{if((side?j:i)===step)related.add(k);return [...(L[i]||l.t.cols.map(()=>null)),...(R[j]||r.t.cols.map(()=>null))]})
 const sql='SELECT l.*, r.* FROM '+(filter?'(SELECT * FROM '+l.t.id+' WHERE '+filter[0]+' = '+txt(filter[1])+')':l.t.id)+' l '+mode+' JOIN '+r.t.id+' r ON l.'+l.c.id+' = r.'+r.c.id
 const known=E.some(e=>(left(e)===a&&right(e)===b)||(left(e)===b&&right(e)===a))
 const go=(s,j)=>{Play(false);D(s);S(j)}
 useEffect(()=>{if(!play)return;let id=setTimeout(()=>{if(step+1>=chosen.length)Play(false);else S(step+1)},1350);return ()=>clearTimeout(id)},[play,step,chosen.length])
 
 const flags=(arr,retain)=>arr.map(matches=>matches.length?'':retain?'kept':'lost')
 const common=E.find(x=>left(x)===a&&E.some(y=>left(y)===b&&right(y)===right(x)))
 const counts=[pairs.length,pairs.length+unL.length,pairs.length+unR.length,pairs.length+unL.length+unR.length]
 return <section className="lab">
 <div className="bar presets">{cases.map(c=><button className={ex.title===c.title?'on':''} key={c.title} onClick={()=>start(c)}>{caption(c.title,c.a+' → '+c.b)}</button>)}<span>{caption(ex.note)||sayUI("选两列，用相等的值连接。","Choose two columns to match equal values.")}</span></div>
 <div className="bar choose"><Field k={a} set={x=>{A(x);go(0,0)}}/><b>=</b><Field k={b} set={x=>{B(x);go(0,0)}}/>
 {ex.wrong&&<button className="swap" onClick={()=>{A(a===ex.wrong?ex.a:ex.wrong);B(ex.b);go(0,0)}}>{a===ex.wrong?sayUI("换回 ","Restore ")+ex.a:sayUI("试试错连 ","Try a wrong key ")+ex.wrong}</button>}
 {!filter&&<button className="clear" onClick={()=>write(sql)}>{sayUI("分步看 SQL ↗","Step through SQL ↗")}</button>}</div>
 <div className="modes">{modes.map((m,i)=><button key={m} aria-pressed={m===mode} onClick={()=>M(m)}><b>{m}</b><strong>{counts[i]}{sayUI(" 行"," rows")}</strong><small>{[sayUI("仅保留匹配","Matches only"),sayUI("左表全留","Keep all left rows"),sayUI("右表全留","Keep all right rows"),sayUI("两边全留","Keep both sides")][i]}</small></button>)}</div>
 <div className="sql">{sql}</div>
 <div className="bar check"><b className={known||common?'ok':'warn'}>{known?sayUI("✓ 对应已声明的外键","✓ Declared foreign key"):common?sayUI("两列都指向 ","Both reference ")+right(common):sayUI("这两列没有直接的外键关系","No direct foreign key connects these columns.")}</b><span>{sayUI("配对 ","Matched ")}{pairs.length}{sayUI(" 行　＋ 左侧独有 "," rows + left only ")}{keepL?unL.length:0}{sayUI(" 行　＋ 右侧独有 "," rows + right only ")}{keepR?unR.length:0}{sayUI(" 行　→　"," rows →　")}<b data-total={all.length}>{sayUI("输出 ","Output ")}{all.length}{sayUI(" 行"," rows")}</b></span></div>
 <div className="bar hints">{sayUI("点任一表的行逐条核对　","Click a row on either side to inspect it.　")}<span>{sayUI("绿色 · 匹配","Green · match")}</span><span>{sayUI("灰色划线 · 舍弃","Struck out · dropped")}</span><span>{sayUI("橙色 · 保留并补 NULL","Orange · padded with NULL")}</span>
 {unL.length>0&&<button onClick={()=>go(0,unL[0])}>{sayUI("看左表未匹配行","Unmatched left row")}</button>}{unR.length>0&&<button onClick={()=>go(1,unR[0])}>{sayUI("看右表未匹配行","Unmatched right row")}</button>}</div>
 <div className="flowbar"><button onClick={()=>{if(!play&&step+1>=chosen.length)S(0);Play(!play)}}>{play?sayUI("Ⅱ 暂停","Ⅱ Pause"):sayUI("▶ 逐行演示","▶ Walk through")}</button><div className="track" key={side+'-'+step+'-'+mode}><b>{side?b:a} = {val(chosen[step]?.[side?r.i:l.i])}</b><i/><span>{links.length}{sayUI(" 条匹配",links.length===1?" match":" matches")}</span><i/><strong>{links.length?links.length+sayUI(" 行输出",links.length===1?" output row":" output rows"):((side?keepR:keepL)?sayUI("补 NULL","Pad with NULL"):sayUI("舍弃","Drop"))}</strong></div></div><div className="pair"><div><h3>{sayUI("左表 · ","Left · ")}{l.t.id} {filter?sayUI("（已筛选）","(filtered)"):''}</h3><Grid t={l.t} rows={L} hi={l.i} marked={side?mate:null} chosen={!side?step:null} click={i=>go(0,i)} flags={flags(lm,keepL)}/></div>
 <div><h3>{sayUI("右表 · ","Right · ")}{r.t.id}</h3><Grid t={r.t} rows={R} hi={r.i} marked={!side?mate:null} chosen={side?step:null} click={j=>go(1,j)} flags={flags(rm,keepR)}/></div></div>
 <div className="bar step"><button disabled={!step} onClick={()=>S(step-1)}>{sayUI("← 上一行","← Previous row")}</button><span>{chosen[step]?<>{side?sayUI("右","Right"):sayUI("左","Left")}{sayUI("表第 "," row ")}{step+1} / {chosen.length}{sayUI(" 行　","　")}<b>{side?b:a} = {val(chosen[step][side?r.i:l.i])}</b>{sayUI("　匹配 ","　Matches ")}{links.length}{sayUI(" 行","")}{!links.length&&((side?keepR:keepL)?sayUI("，保留本行，另一侧填 NULL",", keep this row and fill the other side with NULL"):sayUI("，本行不输出",", drop this row"))}</>:sayUI("没有记录","No rows")}</span><button disabled={step+1>=chosen.length} onClick={()=>S(step+1)}>{sayUI("下一行 →","Next row →")}</button></div>
 <h3>{sayUI("连接结果 · ","Join result · ")}{all.length}{sayUI(" 行 "," rows ")}{all.length>300?sayUI("（仅展示前 300 行）","(first 300 rows)"):''}　<small>{sayUI("选中记录的输出行带有绿色标记","Green marks the selected row’s output.")}</small></h3>
 <Grid heads={[...l.t.cols.map(c=>'l.'+c.id),...r.t.cols.map(c=>'r.'+c.id)]} rows={rows} marked={related} flags={all.map(([i,j])=>i<0||j<0?'kept':'')}/>
 </section>
}
const by=id=>N.find(t=>t.id===id),display=(t,c)=>labels[t+'.'+c]||labels[c]||c,unique=a=>[...new Set(a)]
const workerURL=URL.createObjectURL(new Blob([window.model.engine],{type:'text/javascript'}))
function paths(start,end){
 if(start===end)return []
 const todo=[{ids:[start],edges:[]}],answers=[]
 for(let j=0;j<todo.length&&j<5000&&answers.length<6;j++){
  const path=todo[j],cur=path.ids.at(-1)
  for(const e of E){
   let dest=e.s===cur?e.t:e.t===cur?e.s:null
   if(!dest||path.ids.includes(dest))continue
   const next={ids:[...path.ids,dest],edges:[...path.edges,e]}
   if(dest===end)answers.push(next)
   else if(todo.length<5000)todo.push(next)
  }
 }
 return answers.slice(0,6)
}
const joinSQL=(route,kind)=>'SELECT *\nFROM '+route.ids[0]+route.edges.map((e,i)=>'\n'+kind+' JOIN '+route.ids[i+1]+' ON '+left(e)+' = '+right(e)).join('')
function save(file,blob){const a=document.createElement('a');a.download=file;a.href=URL.createObjectURL(blob);a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}
function exportMap(nodes,path,png){
 const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
 const arr=nodes.filter(n=>!path||path.ids.includes(n.id)),edges=path?.edges||E
 const x=Math.min(...arr.map(n=>n.position.x))-36,y=Math.min(...arr.map(n=>n.position.y))-70
 const w=Math.ceil(Math.max(...arr.map(n=>n.position.x+n.width))-x+40),h=Math.ceil(Math.max(...arr.map(n=>n.position.y+n.height))-y+40)
 const text=(X,Y,s,clr='#163840',size=14)=>'<text x="'+X+'" y="'+Y+'" fill="'+clr+'" font-size="'+size+'">'+esc(s)+'</text>'
 let content=text(x+36,y+35,title+'  /  '+(path?path.ids.join(' → '):sayUI("字段关系图","Schema")),'#184c4b',20)
 for(const e of edges){
  const head=nodes.find(n=>n.id===e.t),end=nodes.find(n=>n.id===e.s),X=head.position.x+246,Y=head.position.y+63.5+35*head.data.cols.findIndex(c=>c.id===e.b),xx=end.position.x,yy=end.position.y+63.5+35*end.data.cols.findIndex(c=>c.id===e.a)
  const line=getSmoothStepPath({sourceX:X,sourceY:Y,targetX:xx,targetY:yy,sourcePosition:Position.Right,targetPosition:Position.Left})[0]
  const d=e.route&&[head,end].every(n=>n.position.x===by(n.id).position.x&&n.position.y===by(n.id).position.y)?'M'+e.route.map(p=>p.x+' '+p.y).join(' L'):line
  content+='<path d="'+d+'" stroke="'+hue(e.t)+'" stroke-width="2.6" fill="none"/><path fill="'+hue(e.t)+'" d="M'+X+' '+Y+'l10 -6v12z"/>'
 }
 for(const n of arr){
  const {x:a,y:b}=n.position
  content+='<rect x="'+a+'" y="'+b+'" width="246" height="'+n.height+'" rx="9" fill="white" stroke="#b9c9d1"/><rect x="'+a+'" y="'+b+'" width="246" height="45" rx="8" fill="'+hue(n.id)+'"/>'+text(a+12,b+28,n.id+'  '+(names[n.id]||''),'white',16)
  n.data.cols.forEach((c,i)=>{let k=full(n.id,c.id),y=b+69+35*i,lit=edges.some(e=>[left(e),right(e)].includes(k))
   content+=text(a+10,y,c.id,lit?'#0b7666':'#274454')+text(a+126,y,display(n.id,c.id)===c.id?'':display(n.id,c.id),'#516475',12)+text(a+200,y,(c.pk?'PK ':'')+(E.some(e=>left(e)===k)?'FK':''),'#365795',11)})
 }
 const svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'" viewBox="'+[x,y,w,h].join(' ')+'" font-family="Arial, PingFang SC, sans-serif"><rect x="'+x+'" y="'+y+'" width="100%" height="100%" fill="#f5f9fb"/>'+content+'</svg>'
 const blob=new Blob([svg],{type:'image/svg+xml;charset=utf-8'}),name=title+(path?sayUI("-路径","-path"):sayUI("-全图","-schema"))
 if(!png)return save(name+'.svg',blob)
 const img=new Image(),url=URL.createObjectURL(blob)
 img.onload=()=>{let c=document.createElement('canvas'),s=Math.min(3,7000/Math.max(w,h));c.width=w*s;c.height=h*s;c.getContext('2d').drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(url);c.toBlob(b=>b&&save(name+'.png',b))}
 img.src=url
}
function Raw({id,close,apply}){
 const t=by(id),[rows,R]=use(t.rows.map(r=>r.map(val))),[err,F]=use('')
 function commit(){
 try{
 const next=rows.map((r,j)=>r.map((x,k)=>{
  const c=t.cols[k],fail=why=>{throw Error(sayUI("第 ","Row ")+(j+1)+sayUI(" 行 ",", ")+c.id+' '+why)}
  if(x==='NULL'){if(c.pk||c.required)fail(sayUI("不能为空","cannot be empty"));return null}
  if(/bool/.test(c.type)){if(!/^(true|false|0|1)$/i.test(x))fail(sayUI("请填 true 或 false","enter true or false"));return /^(true|1)$/i.test(x)}
  if(/int|serial|real|float|numeric|decimal/.test(c.type)){if(!x.trim()||!Number.isFinite(+x)||(/int|serial/.test(c.type)&&!Number.isSafeInteger(+x)))fail(sayUI("请输入有效数字","enter a valid number"));return +x}
  if(c.type==='date'&&(!/^\d{4}-\d\d-\d\d$/.test(x)||isNaN(Date.parse(x))||new Date(x).toISOString().slice(0,10)!==x))fail(sayUI("请填有效日期 YYYY-MM-DD","enter a valid date (YYYY-MM-DD)"))
  return x
 }))
 const keys=[t.cols.filter(c=>c.pk).map(c=>c.id),...t.cols.filter(c=>c.unique).map(c=>[c.id]),...(t.uniques||[])]
 for(const keysOf of keys.filter(a=>a.length)){
  const test=next.map(r=>keysOf.map(k=>r[t.cols.findIndex(c=>c.id===k)])).filter(r=>!r.includes(null)).map(r=>JSON.stringify(r))
  if(unique(test).length!==test.length)throw Error(keysOf.join(' + ')+sayUI(" 不能重复"," must be unique"))
 }
 const data=n=>n===id?next:by(n).rows
 for(const e of E.filter(e=>e.s===id||e.t===id)){
  const vals=new Set(data(e.t).map(r=>r[field(right(e)).i]))
  if(data(e.s).some(r=>r[field(left(e)).i]!=null&&!vals.has(r[field(left(e)).i])))throw Error(left(e)+sayUI(" 必须能在 "," must reference a value in ")+right(e)+sayUI(" 找到。请检查新增值或被删除的编号。"," . Check inserted values or deleted IDs."))
 }
 apply(next);close()
 }catch(ex){F(ex.message)}
 }
 return <><div className="line"><h3>{id}{names[id]?' · '+names[id]:''}　{rows.length}{sayUI(" 行"," rows")}</h3><button onClick={close}>{sayUI("取消","Cancel")}</button></div>
 <p>{sayUI("直接改格子，空值写 NULL。只改本页副本，刷新恢复原始样本。","Edit cells directly. Enter NULL for missing values. Reload to restore the original sample.")}</p>
 <div className="scroll"><table><thead><tr>{t.cols.map(c=><th key={c.id}>{c.id}<br/><small>{english?'':display(id,c.id)+' · '}{c.type}</small></th>)}<th>{sayUI("操作","Action")}</th></tr></thead>
 <tbody>{rows.map((r,j)=><tr key={j}>{r.map((v,k)=><td key={k}><input aria-label={t.cols[k].id+' '+(j+1)} value={v} onChange={e=>R(rows.map((row,i)=>i!==j?row:row.map((x,y)=>y===k?e.target.value:x)))}/></td>)}<td><button onClick={()=>R(rows.filter((_,i)=>i!==j))}>{sayUI("删除","Delete")}</button></td></tr>)}</tbody></table></div>
 {err&&<p className="problem">{err}</p>}<div className="line"><button onClick={()=>{R([...rows,t.cols.map((c,k)=>c.pk&&c.id==='id'?String(1+Math.max(0,...rows.map(r=>+r[k]||0))):'')]);setTimeout(()=>{let box=document.querySelector('.veil .scroll');if(box)box.scrollTop=box.scrollHeight},30)}}>{sayUI("＋ 新增一行","＋ Add row")}</button><button className="on" onClick={commit}>{sayUI("应用并重新计算","Apply and rerun")}</button></div></>
}
function Trace({item,close}){
 const {out,j,i}=item,tr=out.trace,inputs=tr?.rows[j],meta=tr?.meta[i]
 return <><div className="line"><h3>{sayUI("数据溯源　","Data lineage　")}{english&&out.heads[i]==='组内行数'?'group_size':out.heads[i]} = {val(out.rows[j][i])}</h3><button onClick={close}>{sayUI("关闭 ×","Close ×")}</button></div>
 {!inputs?<p>{sayUI("这个表达式暂时不能可靠追溯。请点上一步的明细查看。","Cannot reliably trace this expression. Inspect the previous step.")}</p>:<>
 <p>{sayUI("当前结果对应 ","This result uses ")}<b>{inputs.length}</b>{sayUI(" 行输入。高亮该列直接使用的字段，次数表示同一条原始记录在这些输入里出现几次。"," input rows. Highlighted fields feed this column. Frequency counts each source row’s appearances in those inputs. ")}{meta.agg?sayUI("聚合 ","For ")+meta.agg.toUpperCase()+sayUI(" 的实际贡献还取决于表达式、NULL 和去重条件。"," , contributions depend on the expression, NULLs and DISTINCT."):''}</p>
 {tr.aliases.map(([a,id],k)=>{
 const t=by(id),freq=new Map()
 inputs.forEach(r=>{if(r[k]!=null)freq.set(r[k],1+(freq.get(r[k])||0))})
 const col=meta.refs.find(x=>x[0]===a)
 return <div className="tracepart" key={a}><h3>{id}　<small>{freq.size}{sayUI(" 条不同记录　"," distinct records　")}{inputs.filter(r=>r[k]===null).length}{sayUI(" 行未匹配"," unmatched rows")}</small></h3>
 {freq.size>0&&<Grid heads={[...t.cols.map(c=>c.id),sayUI("出现次数","Frequency")]} hi={col?t.cols.findIndex(c=>c.id===col[1]):-1} rows={[...freq].map(([n,v])=>[...t.rows[n-1],v+sayUI(" 次","×")])}/>}</div>})}
 {inputs.length>1&&<details open><summary>{sayUI("展开每次配对","Show each pairing")}</summary><Grid heads={tr.aliases.map(([a,id])=>a+' · '+id)} rows={inputs.slice(0,300).map(r=>r.map((n,k)=>{if(n==null)return null;const t=by(tr.aliases[k][1]);return t.cols.flatMap((c,i)=>c.pk?[c.id+'='+t.rows[n-1][i]]:[]).join(', ')||sayUI("第 ","Row ")+n+sayUI(" 行","")}))}/></details>}
 </>}</>
}
function delta(old,cur){
 if(!old||!cur)return null
 const key=r=>JSON.stringify(r),bag=new Map(),added=[],gone=[]
 for(const r of old.rows)bag.set(key(r),(bag.get(key(r))||0)+1)
 for(const r of cur.rows){let k=key(r);if(bag.get(k))bag.set(k,bag.get(k)-1);else added.push(r)}
 for(const r of old.rows){let k=key(r);if(bag.get(k)){gone.push(r);bag.set(k,bag.get(k)-1)}}
 const groups=new Map()
 for(const r of cur.rows){let k=key(r);if(!groups.has(k))groups.set(k,[r,0]);groups.get(k)[1]++}
 return {added,gone,repeats:[...groups.values()].filter(([,n])=>n>1).map(([r,n])=>[...r,n])}
}
function Difference({a,b}){
 const d=delta(a,b)
 if(!d)return <p>{sayUI("先运行并固定一份查询结果。","Run and pin a result first.")}</p>
 return <><p>{a.count} → {b.count}{sayUI(" 行　增加 "," rows · Added ")}{d.added.length}{sayUI(" · 消失 "," · Removed ")}{d.gone.length}{sayUI(" · 完全重复 "," · Duplicate groups ")}{d.repeats.length}{sayUI(" 组"," ")}</p>
 {JSON.stringify(a.heads)!==JSON.stringify(b.heads)&&<p>{sayUI("输出列已变化。下面按整行值比较，投影或聚合也会改变行的形状。","The output columns changed. Comparing whole rows can also reflect changes in projection or aggregation.")}</p>}
 {(a.count>300||b.count>300)&&<p>{sayUI("只对前 300 行做差异比较。","Only the first 300 rows are compared.")}</p>}
 {[[d.added,b.heads,sayUI("增加","Added")],[d.gone,a.heads,sayUI("消失","Removed")],[d.repeats,[...b.heads,sayUI("次数","Frequency")],sayUI("重复","Duplicates")]].map(([r,h,t])=>r.length?<div key={t}><h3>{t}</h3><Grid heads={h} rows={r}/></div>:null)}
 {JSON.stringify(a.rows)!==JSON.stringify(b.rows)&&!d.added.length&&!d.gone.length&&<p>{sayUI("内容相同，排列顺序不同。","Same rows in a different order.")}</p>}</>
}
function Change({a,b}){
 const x=a?.trace,y=b?.trace
 if(!x||!y||a.count>300||b.count>300||x.aliases.some(([key,id],i)=>y.aliases[i]?.[0]!==key||y.aliases[i]?.[1]!==id))return <Difference a={a} b={b}/>
 const key=v=>JSON.stringify(v.slice(0,x.aliases.length)),tracked=new Map(),fresh=[]
 x.rows.forEach((group,i)=>group.forEach(v=>{const k=key(v);if(!tracked.has(k))tracked.set(k,{old:new Set(),next:new Set()});tracked.get(k).old.add(i)}))
 const seen=a.rows.map(()=>new Set())
 y.rows.forEach((group,i)=>group.forEach(v=>{const t=tracked.get(key(v));if(!t)fresh.push(i);else for(const j of t.old)seen[j].add(i)}))
 const gone=a.rows.filter((_,j)=>!seen[j].size)
 const many=a.rows.flatMap((r,i)=>seen[i].size>1?[[...r,seen[i].size]]:[])
 const extra=unique(fresh).map(i=>b.rows[i])
 const repeated=delta(a,b).repeats
 return <><p><b>{a.name} {a.count}{sayUI(" 行 → "," rows → ")}{b.name} {b.count}{sayUI(" 行"," rows")}</b></p><p>{sayUI("按原始行号追踪。","By source row ID, ")}{gone.length}{sayUI(" 行不再出现，"," rows disappeared, ")}{many.length}{sayUI(" 行各自出现在多个输出行，"," rows each produced multiple outputs and ")}{extra.length}{sayUI(" 行没有上一步的来源。"," rows have no source in the previous step.")}</p>
 {[[many,[...a.heads,sayUI("对应输出行数","Output rows")],sayUI("一行变多行","Rows that expanded")],[gone,a.heads,sayUI("消失的记录","Removed rows")],[extra,b.heads,sayUI("新出现的记录","New rows")],[repeated,[...b.heads,sayUI("次数","Frequency")],sayUI("完全相同的输出","Identical outputs")]].map(([r,h,t])=>r.length?<div key={t}><h3>{t}</h3><Grid heads={h} rows={r}/></div>:null)}
 {a.count>b.count&&gone.length===0&&<p>{sayUI("多条记录合并到了同一个结果。点击结果格查看分组来源。","Multiple rows merged. Click a result cell to inspect the group.")}</p>}
 <details><summary>{sayUI("按整行值比较","Compare whole rows")}</summary><Difference a={a} b={b}/></details></>
}

const styles=[
 ['native','原生',false],
 ['terminal','极客',true,['#008065','#4562aa','#977016','#267099','#7045a2','#b64850'],['#4ee696','#5dcbff','#ffd282','#7ddade','#b9a4ff','#ff9386']],
 ['github','GitHub',false,['#1a7f37','#0969da','#9a6700','#116a76','#8250df','#cf222e'],['#3fb950','#58a6ff','#d29922','#39c5cf','#bc8cff','#ff7b72']],
 ['cyber','赛博朋克 2077',true,['#006275','#743ac8','#bc284f','#00689d','#8a4600','#ab0878'],['#04ebf5','#b998ff','#ff5374','#51aaff','#fcee09','#ff78cb']],
 ['atlas','江山时序',false,['#426962','#475e80','#a04831','#426979','#906826','#874f62'],['#88c3b1','#93b2d6','#ff9376','#93c6d7','#e5c177','#e29aaf']]
]
const preferenceKey='join-lab.appearance.1'
const launch=new URLSearchParams(location.search)
function preferences(){
 const requested=launch.get('style')
 if(styles.some(([id])=>id===requested))return {skin:requested,modes:{}}
 try{
  const p=JSON.parse(localStorage.getItem(preferenceKey))
  if(styles.some(([id])=>id===p?.skin))return {skin:p.skin,modes:p.modes||{}}
 }catch{}
 return {skin:'native',modes:{}}
}
function Lab({dbIndex,choose,theme,night,skin,setSkin,palette,toggleLanguage}){
 const tone=id=>palette?palette[N.findIndex(n=>n.id===id)%palette.length]:hue(id)
 const [nodes,set,change]=useNodesState(initial),[rf,api]=use(null),[pick,P]=use(null),[search,Search]=use(''),[zoom,Z]=use(.7),[size,Size]=use('auto')
 const [start,A]=use(by('goals')?'goals':by('orders')?'orders':N[0].id),[end,B]=use(by('teams')?'teams':by('products')?'products':N.at(-1).id),[which,H]=use(0),[routeOn,Route]=use(false),[kind,Kind]=use('INNER'),[wirePair,Pair]=use(null)
 const [sql,Q]=use(examples[0][1]),[res,R]=use(null),[rev,U]=use(0),[step,I]=use(-1),[breaks,K]=use([]),[play,Run]=use(false),[saved,Pin]=use(null),[modal,V]=use(null),[busy,W]=use(false),[present,Full]=use(false),[wide,Wide]=use(false),[alert,Alert]=use(''),[manual,Manual]=use(false)
 const routes=React.useMemo(()=>paths(start,end),[start,end]),route=routeOn?routes[which]:null
 const steps=res?.steps||[],idx=step<0?steps.length-1:step,out=steps[idx]
 const focus=(k)=>{Route(false);Pair(null);P(k);Manual(true)}
 function fit(ids){setTimeout(()=>rf?.fitView({nodes:ids?.map(id=>({id})),padding:.09,maxZoom:1.45,duration:240}),65)}
 function jump(id,key){if(key)focus(key);else focus(null);rf?.setCenter(by(id).width/2+nodes.find(t=>t.id===id).position.x,100+nodes.find(t=>t.id===id).position.y,{zoom:1.13,duration:260})}
 const close=()=>V(null),raw=id=>V({raw:id}),reset=()=>{Run(false);I(-1);K([]);R(null)}
 function write(text){Q(text);reset();P(null);Pair(null);Route(false);Manual(false);U(v=>v+1);close()}
 function pair(a,b){if(!field(a)||!field(b)||field(a).t===field(b).t){Alert(sayUI("请选择不同表的两个字段","Choose columns from different tables."));return}P(null);Route(false);Manual(true);Pair([a,b])}
 function compare(ex){V({join:ex||cases[0]||{a:E[0]?left(E[0]):fields[0].key,b:E[0]?right(E[0]):fields.at(-1).key},seq:Date.now()})}
 function toggleFull(){if(document.fullscreenElement){document.exitFullscreen().catch(()=>{});Full(false)}else if(present)Full(false);else{Full(true);document.documentElement.requestFullscreen?.()?.catch(()=>{})}fit()}
 useEffect(()=>{const onKey=e=>{if(e.key==='Escape'){if(modal)close();else{Full(false);focus(null);Run(false)}}}
 const fullEvt=()=>Full(!!document.fullscreenElement)
 window.addEventListener('keydown',onKey);document.addEventListener('fullscreenchange',fullEvt)
 return ()=>{window.removeEventListener('keydown',onKey);document.removeEventListener('fullscreenchange',fullEvt)}},[modal])
 useEffect(()=>{if(alert){const t=setTimeout(()=>Alert(''),3000);return ()=>clearTimeout(t)}},[alert])
 useEffect(()=>{
 let worker,deadline
 W(true)
 const timer=setTimeout(()=>{
 const finish=r=>{clearTimeout(deadline);worker?.terminate();R(r);W(false)}
 try{worker=new Worker(workerURL);worker.onerror=e=>finish({error:e.message||sayUI("浏览器无法加载离线引擎。","The offline engine failed to load.")});worker.onmessage=e=>finish(e.data);deadline=setTimeout(()=>finish({error:sayUI("超过 5 秒，检查连接条件。","Query timed out after 5 seconds. Check the join conditions.")}),5000);worker.postMessage({nodes:N,edges:E,sql})}catch(e){finish({error:e.message})}
 },340)
 return ()=>{clearTimeout(timer);clearTimeout(deadline);worker?.terminate()}
 },[sql,rev])
 useEffect(()=>{
 if(!play||!steps.length)return
 const timer=setTimeout(()=>{if(idx+1>=steps.length){Run(false);return}I(idx+1);if(breaks.includes(idx+1)||idx+2===steps.length)Run(false)},1450)
 return ()=>clearTimeout(timer)
 },[idx,play,steps,breaks])
 function next(k){I(k);Run(false)}
 const used=manual?[]:res?.used||[],query=used.length>0
 const matches=route?route.edges:pick?links(pick):wirePair?E.filter(e=>wirePair.includes(left(e))&&wirePair.includes(right(e))):E.filter(e=>!manual&&res?.pairs?.some(p=>p.includes(left(e))&&p.includes(right(e))))
 const hot=new Set(route||pick?[pick,...matches.flatMap(e=>[left(e),right(e)])]:wirePair||used)
 const active=pick||query||route||wirePair
 const graph=nodes.map(n=>({...n,data:{...n.data,tone:tone(n.id),hot,pick,select:focus,open:raw,wire:pair,dim:!!active&&!n.data.cols.some(c=>hot.has(full(n.id,c.id)))&&!(query&&res.tables.includes(n.id))}}))
 const edges=E.map(e=>{const on=matches.includes(e),color=tone(e.t)
 return {id:e.id,source:e.t,target:e.s,sourceHandle:e.b,targetHandle:e.a,type:'wire',data:e,animated:on&&play,
 markerStart:{type:MarkerType.ArrowClosed,color,width:15,height:15,orient:'auto-start-reverse'},style:{stroke:color,strokeWidth:on?3:2,opacity:active&&!on?.30:.96},zIndex:on?5:0}})
 const f=field(pick),values=f?.t.rows.map(r=>r[f.i])||[],nonnull=values.filter(x=>x!=null)
 const keyword=search.trim().toLowerCase(),hit=s=>String(s).toLowerCase().includes(keyword)
 const filtered=N.filter(n=>hit(n.id)||hit(names[n.id]||'')||n.cols.some(c=>hit(full(n.id,c.id))||hit(display(n.id,c.id))))
 const drawRoute=(a=start,b=end,i=0)=>{P(null);Pair(null);Manual(true);A(a);B(b);H(i);Route(true);fit(paths(a,b)[i]?.ids)}
 const scale=size==='auto'?(zoom<(N.length>8?.64:.48)?'tiny':zoom>1.04?'detail':'normal'):size
 const edit=(id,rows)=>{by(id).rows=rows;reset();U(v=>v+1);Alert(sayUI("已修改本页样本，查询已重新计算","Sample updated and query rerun."))}
 const opening=useRef(false)
 useEffect(()=>{if(!opening.current){opening.current=true;if(location.hash==='#join')compare();if(location.hash==='#diagram')Wide(true)}},[])
 const routeSelect=(v,fun)=><select value={v} onChange={e=>fun(e.target.value)}>{N.map(t=><option key={t.id} value={t.id}>{t.id}{names[t.id]?' · '+names[t.id]:''}</option>)}</select>
 const showDiff=(a,b)=>V({diff:[a,b]})
 return <main className={'studio '+(present?'stage ':'')+(wide?'wide ':'')}>
 <header><div className="logo"><Mark name="join"/></div><div className="brand3"><b>{sayUI("JOIN 实验室","JOIN Lab")}</b></div>
 <select aria-label={sayUI("切换数据库","Switch database")} value={dbIndex} onChange={e=>choose(+e.target.value)}>{window.model.sets.map((t,i)=><option value={i} key={i}>{caption(t.title,'Database '+(i+1))} · {t.nodes.length}{sayUI(" 表"," tables")}</option>)}</select>
 <span className="origin">{caption(source)}</span><div className="tools">
 <button onClick={()=>compare()}>{sayUI("四种 JOIN","JOIN types")}</button><button onClick={()=>{Wide(!wide);fit()}}>{wide?sayUI("工作区","Workspace"):sayUI("放大地图","Expand map")}</button>
 <button onClick={()=>V({export:true})}>{sayUI("导出 ↗","Export ↗")}</button>
 <label className="skinPick"><span>{sayUI("风格","Style")}</span><select aria-label={sayUI("切换风格","Switch style")} value={skin} onChange={e=>setSkin(e.target.value)}>{styles.map(([id,label])=><option key={id} value={id}>{english?({native:'Original',terminal:'Terminal',cyber:'Cyberpunk 2077',atlas:'Jiangshan'}[id]||label):label}</option>)}</select></label>
 <button className="language" aria-label={english?'Switch to Chinese':'切换到英文'} onClick={()=>{Alert('');toggleLanguage()}}>{english?'中文':'EN'}</button>
 <button onClick={()=>night(!theme)}>{theme?sayUI("浅色","Light"):sayUI("深色","Dark")}</button>
 <button onClick={toggleFull}>{present?sayUI("退出演示","Exit presentation"):sayUI("演示 ⛶","Present ⛶")}</button><button onClick={()=>V({guide:true})}>{sayUI("帮助","Help")}</button></div></header>
 <div className="topdesk">
 <aside className="catalog">
 <div className="lookup"><Mark name="search"/><input type="search" placeholder={sayUI("搜索表、字段或中文","Find table or column")} aria-label={sayUI("搜索","Search")} value={search} onChange={e=>Search(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&filtered.length){let t=filtered[0];jump(t.id,fields.find(x=>x.t===t&&(hit(x.key)||hit(display(t.id,x.c.id))))?.key)}}}/></div>
 <div className="sub">{N.length}{sayUI(" 张表　·　"," tables ·　")}{E.length}{sayUI(" 条外键"," foreign keys")}</div>
 {filtered.map(n=><div key={n.id}><div className={"catalogRow"+(used.some(k=>field(k).t.id===n.id)?" queryTable":"")}><button onClick={()=>jump(n.id)}><i style={{background:tone(n.id)}}/>{n.id}<small>{names[n.id]}</small></button><button title={sayUI("查看和编辑数据","View and edit rows")} onClick={()=>raw(n.id)}>{n.rows.length} ↗</button></div>
 {keyword&&n.cols.filter(c=>hit(c.id)||hit(display(n.id,c.id))||hit(full(n.id,c.id))).map(c=><button className="hit" key={c.id} onClick={()=>jump(n.id,full(n.id,c.id))}>{c.id}{english?'':' · '+display(n.id,c.id)}</button>)}</div>)}
 {!filtered.length&&<small>{sayUI("没有匹配项","No matches")}</small>}
 <div className="sub">{sayUI("点表名定位，点行数改数据","Click a table to locate it or its row count to edit data.")}</div>
 </aside>
 <section className={'graph '+scale+(N.length>8?' many':'')}>
 <ReactFlow nodes={graph} edges={edges} nodeTypes={types} edgeTypes={edgeTypes} onInit={api} onMove={(_,v)=>Z(v.zoom)} onNodesChange={change} onPaneClick={()=>focus(null)} onEdgeClick={(_,e)=>focus(left(e.data))} fitView fitViewOptions={{padding:.06}} minZoom={.12} maxZoom={2.6} onNodeClick={(_,n)=>{if(scale==="tiny"){Size("auto");jump(n.id)}}} nodesConnectable={false} deleteKeyCode={null}><Background gap={skin==='terminal'?28:20} variant={skin==='terminal'?'lines':'dots'} color={skin==='native'?(theme?'#435462':'#c6d4da'):'var(--dot)'}/><Controls showInteractive={false}/><MiniMap position="top-left" pannable zoomable nodeColor={n=>tone(n.id)} style={{width:94,height:61}}/></ReactFlow>
 <div className="floating"><select aria-label={sayUI("缩放层级","Zoom level")} value={size} onChange={e=>Size(e.target.value)}><option value="auto">{sayUI("自动 · ","Auto · ")}{Math.round(zoom*100)}%</option><option value="tiny">{sayUI("表名","Tables")}</option><option value="normal">{sayUI("字段","Columns")}</option><option value="detail">{sayUI("样例值","Samples")}</option></select>
 <button onClick={()=>{focus(null);set(initial);fit()}}>{sayUI("复位","Reset")}</button>
 <button onClick={()=>{P(null);Pair(null);Route(false);Manual(!manual)}}>{manual?sayUI("跟随 SQL","Follow SQL"):sayUI("显示全部","Show all")}</button></div>
 </section>
 <aside className="inspect">
 <div className="line"><b><Mark name="route"/>{sayUI("连接路径","Join path")}</b><button className="link" onClick={()=>drawRoute()}>{sayUI("找路径 ↗","Find path ↗")}</button></div>
 <div className="routepick">{routeSelect(start,v=>drawRoute(v,end))}→{routeSelect(end,v=>drawRoute(start,v))}</div>
 {wirePair?<div className="routeinfo"><b>{sayUI("手动拖线","Manual link")}</b><code>{wirePair.join(' = ')}</code><small>{matches.length?sayUI("已声明外键","Declared foreign key"):sayUI("未声明直接外键，先核对编号含义。","No direct foreign key. Check what the IDs represent.")}</small></div>:routeOn?<div className="routeinfo">
 {!route?<p>{sayUI("请选两个不同且有外键路径的表。","Choose two different tables connected by foreign keys.")}</p>:<>
 <select aria-label={sayUI("可用路径","Available paths")} value={which} onChange={e=>drawRoute(start,end,+e.target.value)}>{routes.map((r,i)=><option value={i} key={i}>{r.ids.join(' → ')}</option>)}</select>
 <small>{sayUI("按连接次数排列，最多 6 条。核对路径含义再使用。","Up to six paths, shortest first. Check what each path means.")}</small>
 {route.edges.map(e=><code key={e.id}>{left(e)} = {right(e)}</code>)}</>}</div>:null}
 {(route||wirePair)&&<><div className="routepick"><select aria-label={sayUI("选择连接类型","Join type")} value={kind} onChange={e=>Kind(e.target.value)}>{modes.map(m=><option key={m}>{m}</option>)}</select><button className="on" onClick={()=>{const text=route?joinSQL(route,kind):'SELECT * FROM '+field(wirePair[0]).t.id+'\n'+kind+' JOIN '+field(wirePair[1]).t.id+' ON '+wirePair.join(' = ');write(text);if(wide){Wide(false);fit()}}}>{sayUI("生成 SQL ↓","Build SQL ↓")}</button></div>
 {wirePair&&<button onClick={()=>compare({a:wirePair[0],b:wirePair[1],mode:kind})}>{sayUI("观察两表逐行匹配","Inspect row matches")}</button>}</>}
 {f?<div className="stats"><b>{pick}</b><p>{display(f.t.id,f.c.id)} · {f.c.type} {f.c.pk?sayUI(" · 主键"," · Primary key"):''}</p>
 <div className="numbers">{[[unique(nonnull).length,sayUI("不同值","Distinct")],[nonnull.length-unique(nonnull).length,sayUI("多出的重复值","Duplicates")],[values.length-nonnull.length,sayUI("空值","Nulls")]].map(([n,s])=><div key={s}><b>{n}</b><small>{s}</small></div>)}</div>
 <p>{sayUI("样本　","Sample　")}{values.slice(0,4).map(val).join(' · ')}</p>
 {matches.map(e=><button key={e.id} onClick={()=>compare({a:left(e),b:right(e)})}>{left(e)} → {right(e)} ↗</button>)}
 <button onClick={()=>raw(f.t.id)}>{sayUI("查看原表与编辑","View and edit table")}</button></div>:
 !routeOn&&!wirePair&&<><div className="sub">{sayUI("当前 SQL · 涉及字段","Columns in this query")}</div><div className="tags">{used.map(k=><button key={k} onClick={()=>jump(field(k).t.id,k)}>{k}</button>)}</div>
 <p>{sayUI("点字段看统计。拖到另一张表的字段上，生成连接条件。","Click a column for stats. Drag it onto another table’s column to create a join condition.")}</p></>}
 </aside></div>
 <div className="bottomdesk">
 <section className="code3">
 <div className="line"><b><Mark name="code"/>{sayUI("SQL 编辑器","SQL editor")}</b><select aria-label={sayUI("示例查询","Example query")} value={examples.findIndex(x=>x[1]===sql)} onChange={e=>{if(+e.target.value>=0)write(examples[+e.target.value][1])}}><option value="-1">{sayUI("自定义查询","Custom query")}</option>{examples.map(([s],i)=><option key={i} value={i}>{caption(s,'Query '+(i+1))}</option>)}</select>
 <button className="on" onClick={()=>write(sql)}>{sayUI("▶ 运行","▶ Run")}</button></div>
 <div className="editorWrap"><SqlInk sql={sql}/><textarea wrap="off" autoCapitalize="off" autoCorrect="off" onScroll={({currentTarget:t})=>{const pre=t.previousElementSibling;pre.scrollTop=t.scrollTop;pre.scrollLeft=t.scrollLeft}} spellCheck="false" aria-label={sayUI("输入 SQL","SQL input")} value={sql} onChange={e=>write(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&(e.metaKey||e.ctrlKey)){e.preventDefault();write(sql)}}}/></div>
 <div className="line"><small>{sayUI("自动运行 · SQLite · 单条 SELECT","Auto · SQLite · One SELECT")}</small><button disabled={!out} onClick={()=>{Pin({out:steps.at(-1),sql});Alert(sayUI("已保留这次最终结果，可修改查询后对比","Result pinned. Edit the query to compare."))}}>{sayUI("固定结果","Pin result")}</button><button disabled={!out||!saved} onClick={()=>showDiff(saved.out,steps.at(-1))}>{sayUI("前后对比","Compare")}</button></div>
 </section>
 <section className="output">
 {busy?<p>{sayUI("正在计算…","Running…")}</p>:res?.error?<div className="problem"><b>{sayUI("检查查询","Check query")}</b><pre>{message(res.error)}</pre>{sayUI("支持常用 SELECT 与直接表连接。暂不支持 WITH、派生表或多条语句。","Use a single SELECT with direct table joins. WITH and derived tables are unsupported.")}</div>:out&&<>
 <div className="line"><b><Mark name="steps"/>{sayUI("逻辑步骤","Query steps")}</b><button disabled={!idx} onClick={()=>next(idx-1)}>{sayUI("上一步","Back")}</button><button onClick={()=>{if(!play&&idx===steps.length-1)I(0);Run(!play)}}>{play?sayUI("Ⅱ 暂停","Ⅱ Pause"):sayUI("▶ 播放","▶ Play")}</button><button disabled={idx===steps.length-1} onClick={()=>next(idx+1)}>{sayUI("下一步","Next")}</button>
 <button disabled={!idx} onClick={()=>V({change:[steps[idx-1],out]})}>{sayUI("本步变化","Changes")}</button>
 <button className={res.notes.length?'warn':''} onClick={()=>V({notes:res.notes})}>{sayUI("诊断 ","Checks ")}{res.notes.length}</button></div>
 <div className="timeline">{steps.map((s,k)=><div key={k} className={k===idx?'current':''}><button onClick={()=>next(k)}>{s.name}<b>{s.count}</b></button><button className={'break '+(breaks.includes(k)?'active':'')} aria-label={sayUI("断点 ","Breakpoint ")+k} title={sayUI("在此暂停","Pause here")} onClick={()=>K(breaks.includes(k)?breaks.filter(v=>v!==k):[...breaks,k])}>{breaks.includes(k)?'●':'○'}</button></div>)}</div>
 <div className="caption" key={idx}>{message(out.info)}　<span>{sayUI("点单元格溯源 · ○ 设断点","Click a cell to trace · ○ Breakpoint")}</span>{out.count>300?sayUI(" · 前 300 行"," · First 300 rows"):''}</div>
 <Grid key={idx+sql} heads={out.heads} rows={out.rows} cell={(j,i)=>{Run(false);V({item:{j,i,out}})}}/>
 </>}
 </section></div>
 {alert&&<div className="toast" role="status">{alert}</div>}
 {modal&&<div className="veil" onClick={close}><section role="dialog" className={modal.join?'large':''} onClick={e=>e.stopPropagation()}>
 {!modal.raw&&!modal.item&&<div className="line"><h3>{modal.join?sayUI("四种连接 · 逐行演示","Four joins · Row by row"):modal.notes?sayUI("诊断提示","Query checks"):modal.export?sayUI("导出关系图","Export schema"):modal.change?sayUI("本步变化","Changes"):modal.diff?sayUI("结果差异","Result comparison"):sayUI("使用指南","Quick guide")}</h3><button onClick={close}>{sayUI("关闭 ×","Close ×")}</button></div>}
 {modal.raw&&<Raw id={modal.raw} apply={rows=>edit(modal.raw,rows)} close={close}/>}
 {modal.item&&<Trace item={modal.item} close={close}/>}
 {modal.join&&<Join key={modal.seq} ex={modal.join} start={compare} write={write}/>}
 {modal.change&&<Change a={modal.change[0]} b={modal.change[1]}/>}
 {modal.diff&&<Difference a={modal.diff[0]} b={modal.diff[1]}/>}
 {modal.notes&&<>{modal.notes.map(n=><p className="notice advice" key={n}>{message(n)}</p>)}<p>{sayUI("诊断只覆盖常见风险。没有提示也需要核对题意。","Checks cover common issues only. Verify your query even if there are no warnings.")}</p></>}
 {modal.export&&<><p>{sayUI("导出保留表的位置和字段，不包含样本值。单条路径请先点「找路径」。","Exports include positions and columns but omit sample data. Use Find path for a single path.")}</p>{[false,true].map(p=><div className="line" key={String(p)}><b>{p?sayUI("选中路径","Selected path"):sayUI("全部表","All tables")}</b>{[false,true].map(isPNG=><button key={String(isPNG)} disabled={p&&!route} onClick={()=>exportMap(nodes,p?route:null,isPNG)}>{isPNG?sayUI("高清 PNG","High-res PNG"):sayUI("矢量 SVG","Vector SVG")}</button>)}</div>)}</>}
 {modal.guide&&<><p>{sayUI("① 搜索字段或点表名定位。滚轮缩放，拖表头移动，箭头指向被引用的键。PK 是主键，FK 是外键。缩小后只显示表名，放大显示首行样本。","① Search or click a table to locate it. Scroll to zoom and drag headers to move tables. Arrows point to referenced keys. PK means primary key and FK means foreign key. Zoom in for sample values.")}</p><p>{sayUI("② 选择起点和终点查看外键路径。拖两个不同表的字段可手动连接。先挑连接方式，再点生成 SQL，会替换编辑器内容。","② Choose two tables to find a path, or drag between columns. Choose a join type. Build SQL replaces the editor contents.")}</p><p>{sayUI("③ 点表旁行数改样本。选「固定结果」，然后改数据或 SQL，点「前后对比」。刷新会恢复原样，切换数据库前请自行保留要用的 SQL。","③ Click a row count to edit data. Pin a result, change the data or SQL, then click Compare. Reloading resets the samples. Save your SQL before switching databases.")}</p><p>{sayUI("④ 圆圈设置断点，播放按逻辑顺序暂停。点击结果格查看来源，出现次数包含重复配对。只对能可靠对应的普通查询显示来源。聚合、空值与去重请结合表达式判断。","④ Set breakpoints with the circles. Play pauses at each breakpoint. Click result cells for lineage. Frequencies include repeated matches. Check aggregates, NULLs and DISTINCT against the expression.")}</p><p>{sayUI("⑤ 离线 SQLite 展示逻辑阶段，布尔值用 1 / 0 表示。语法与 PostgreSQL 存在差异，请在目标数据库核对结果。关系图只按已声明的外键找路。Ctrl 或 ⌘ + Enter 重新运行，Esc 退出弹窗。","⑤ SQLite runs offline and shows logical stages. Booleans appear as 1 or 0. PostgreSQL syntax may differ. Paths use declared foreign keys. Ctrl or ⌘ + Enter reruns a query. Esc closes dialogs.")}</p></>}
 </section></div>}
 </main>
}
function App(){
 const [index,C]=use(launch.get("db")==="store"&&window.model.sets.length>1?1:0),[pref,save]=use(preferences)
 const {skin,modes}=pref
 const [lang,setLang]=use(()=>{if(['zh','en'].includes(launch.get('lang')))return launch.get('lang')==='en';try{return localStorage.getItem('join-lab.lang')==='en'}catch{return false}})
 english=lang
 React.useLayoutEffect(()=>{
   document.documentElement.lang=lang?'en':'zh-CN'
   document.title=lang?'JOIN Lab':'JOIN 实验室'
   try{localStorage.setItem('join-lab.lang',lang?'en':'zh')}catch{}
 },[lang])
 const entry=styles.find(t=>t[0]===skin)
 const theme=typeof modes[skin]==='boolean'?modes[skin]:entry[2]
 const T=v=>save({skin,modes:{...modes,[skin]:v}})
 activate(window.model.sets[index])
 React.useLayoutEffect(()=>{
   document.body.classList.toggle('night',theme)
   document.body.dataset.skin=skin
   try{localStorage.setItem(preferenceKey,JSON.stringify(pref))}catch{}
 },[pref,theme])
 return <Lab toggleLanguage={()=>setLang(v=>!v)} key={index} dbIndex={index} choose={C} theme={theme} night={T} skin={skin} setSkin={v=>save({skin:v,modes})} palette={entry[theme?4:3]}/>
}
createRoot(document.getElementById('root')).render(<App/>)
