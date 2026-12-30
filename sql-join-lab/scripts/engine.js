import init from 'sql.js/dist/sql-asm.js'
import {parse,toSql} from 'pgsql-ast-parser'
const quote=s=>'"'+s.replaceAll('"','""')+'"'
const cached=init()
self.onmessage=async({data:{nodes,edges,sql}})=>{
 let db
 try{
 const statements=parse(sql)
 if(statements.length!==1||statements[0].type!=='select')throw Error('一次只运行一条 SELECT。暂不支持 WITH 和集合运算。')
 const q=statements[0],from=q.from||[]
 if(from.some(f=>f.type!=='table'))throw Error('分步演示需要直接从表名读取，请先单独运行子查询。')
 const SQL=await cached
 db=new SQL.Database()
 for(const n of nodes){
  db.run('CREATE TABLE '+quote(n.id)+' ('+n.cols.map(c=>quote(c.id)+' '+(/int|serial|bool/.test(c.type)?'INTEGER':/numeric|real|float|decimal/.test(c.type)?'REAL':'TEXT')).join(',')+')')
  const ins=db.prepare('INSERT INTO '+quote(n.id)+' VALUES ('+n.cols.map(()=>'?').join(',')+')')
  for(const r of n.rows)ins.run(r.map(x=>typeof x==='boolean'?+x:x))
  ins.free()
 }
 db.run('PRAGMA query_only=ON')
 const run=text=>{
  let stmt=db.prepare(text),heads=stmt.getColumnNames(),rows=[],count=0
  try{while(stmt.step()){if(count++<300)rows.push(stmt.get());if(count>20000)throw Error('中间结果超过两万行。请检查连接条件或减少样本。')}}finally{stmt.free()}
  return {heads,rows,count}
 }
 const result=run(sql),steps=[],notes=[],used=new Set(),tables=[],alias=new Map(),refnames=new Set()
 const walk=(v,fn)=>{if(!v||typeof v!=='object')return;fn(v);Object.values(v).forEach(x=>walk(x,fn))}
 for(const f of from){
  const node=nodes.find(n=>n.id===f.name.name)
  if(!node)throw Error('没有这张表 '+f.name.name)
  tables.push(node.id);alias.set(f.name.alias||node.id,node)
 }
 function refs(r){
  const src=r.table?[alias.get(r.table.name)].filter(Boolean):[...alias.values()]
  return src.flatMap(n=>n.cols.filter(c=>r.name==='*'||c.id===r.name).map(c=>n.id+'.'+c.id))
 }
 walk(q,r=>{if(r.type==='ref') refs(r).forEach(k=>used.add(k))})
 const countStar=[],sums=[]
 walk(q.columns,r=>{if(r.type==='call'&&['count','sum','avg'].includes(r.function.name)&&!r.distinct){sums.push(r);if(r.args[0]?.name==='*')countStar.push(r)}})
 const star=[{expr:{type:'ref',name:'*'}}],base={type:'select',columns:star,from:[]}
 // 追踪各阶段：给原查询的投影追加每个来源表的行号，按原输出值重新对齐。
 function attach(step,query){
  const src=query.from||[]
  if(!src.length||src.some(f=>f.join?.using)||src.some(f=>alias.get(f.name.alias||f.name.name).cols.some(c=>c.id==='rowid')))return
  const aliases=src.map(f=>f.name.alias||f.name.name)
  const meta=[]
  let grouped=!!query.groupBy,unsupported=false
  for(const {expr} of query.columns){
   if(expr.type==='ref'&&expr.name==='*'){
    for(const a of aliases)if(!expr.table||expr.table.name===a)for(const c of alias.get(a).cols)meta.push({refs:[[a,c.id]]})
    continue
   }
   const m={refs:[]}
   walk(expr,v=>{
    if(v.type==='select'||v.over||(v.type==='call'&&v.filter))unsupported=true
    if(v.type==='call'&&['count','sum','avg','min','max','group_concat'].includes(v.function.name)){grouped=true;m.agg=v.function.name;m.distinct=!!v.distinct}
    if(v.type==='ref'&&v.name!=='*'){
     const k=v.table?.name||aliases.find(a=>alias.get(a).cols.some(c=>c.id===v.name))
     if(k)m.refs.push([k,v.name])
    }
   })
   meta.push(m)
  }
  if(unsupported||step.heads.length!==meta.length)return
  const keys=aliases.map(a=>quote(a)+'.rowid').join(',')
  const trace='json_array('+keys+')'
  const annotation=grouped?'json_group_array('+trace+')':'json_array('+trace+')'
  const modified={...query,distinct:undefined,limit:undefined,columns:[...query.columns,{expr:{type:'ref',name:'__lab_source_index__'}}]}
  const text=toSql.statement(modified).replace(/"?\b__lab_source_index__\b"?/,annotation)
  const statement=db.prepare(text),lookup=new Map()
  try{let cnt=0;while(statement.step()){
   if(++cnt>20000)return
   const row=statement.get(),keyData=JSON.parse(row.pop()),k=JSON.stringify(row)
   if(!lookup.has(k))lookup.set(k,[])
   lookup.get(k).push(keyData)
  }}finally{statement.free()}
  const rows=step.rows.map(row=>{
    const a=lookup.get(JSON.stringify(row))
    return query.distinct?a?.flat():a?.shift()
  })
  if(rows.every(Array.isArray))step.trace={aliases:aliases.map(a=>[a,alias.get(a).id]),meta,rows}
 }
 function add(name,query,info,explicit){
  const text=explicit?sql:toSql.statement(query)
  const out=explicit?result:run(text)
  const step={name,info,text,...out};steps.push(step);try{attach(step,query)}catch{}
  return out
 }
 const eq=(a,b)=>edges.some(e=>e.s+'.'+e.a===a&&e.t+'.'+e.b===b)
 const target=k=>edges.find(e=>e.s+'.'+e.a===k)
 const touched=new Set(),pairs=[]
 for(const [i,f] of from.entries()){
  base.from.push(f)
  const prev=steps.at(-1)?.count,kind=f.join?.type||'CROSS JOIN'
  const out=add(i?kind:'FROM',base,i?'按条件合并 '+f.name.name+'，先看行数有没有增加。':'先取出 '+f.name.name+' 的记录。')
  if(!i)continue
  const on=f.join?.on
  for(const c of f.join?.using||[])refs({name:c.name}).forEach(k=>used.add(k))
  walk(on,v=>{
   if(v.type!=='binary'||v.op!=='='||v.left.type!=='ref'||v.right.type!=='ref')return
   const a=refs(v.left)[0],b=refs(v.right)[0]
   if(!a||!b)return; pairs.push([a,b])
   if(!eq(a,b)&&!eq(b,a)){
    let found=false
    for(const [x,y] of [[a,b],[b,a]]){
     const other=target(x)
     const alt=edges.find(e=>e.s===x.split('.')[0]&&e.t+'.'+e.b===y)
     if(other&&alt){notes.push('可能连错列。'+x+' 指向 '+other.t+'.'+other.b+'。要连 '+y+'，请核对 '+alt.s+'.'+alt.a+'。');found=true}
    }
    if(!found&&target(a)&&target(b)&&target(a).t===target(b).t&&target(a).b===target(b).b)notes.push('两列引用同一个主键。两边都可能有多条记录，同一编号的行会两两配对。')
   }
   for(const [x,y] of [[a,b],[b,a]])if(eq(x,y)){
    if(touched.has(y)&&sums.length)notes.push('重复计数风险。多张明细表都连到 '+y+'。先按这个编号分别汇总，再核对合并后的计数。')
    touched.add(y)
   }
  })
  if(prev>0&&out.count===0)notes.push('连接后从 '+prev+' 行变成 0 行。对照两个字段的实际值，检查是否用了不同类型的编号。')
  if(kind==='INNER JOIN'&&on&&out.count&&sums.length){
   try{
    const probe={...base,from:[...base.from.slice(0,-1),{...f,join:{...f.join,type:'LEFT JOIN'}}]}
    const missing=run(toSql.statement(probe)).count-out.count
    if(missing)notes.push('这次 INNER JOIN 丢掉了 '+missing+' 条没有匹配的左表记录。要保留零值时，改用 LEFT JOIN 并数右表非空编号。')
   }catch{}
  }
  if(['LEFT JOIN','FULL JOIN','RIGHT JOIN'].includes(kind)&&countStar.length)notes.push('COUNT(*) 也会数补了 NULL 的行。如果要统计某一侧的事件数，请数该表的非空主键。')
  if(kind==='LEFT JOIN'&&q.where){
   const t=f.name.alias||f.name.name
   let warn=false;walk(q.where,v=>{if(v.type==='ref'&&v.table?.name===t)warn=true})
   if(warn)notes.push('WHERE 用到了右表 '+t+'。如果条件排除了 NULL，左连接保留的未匹配行会再次被筛掉。')
  }
  
 }
 if(q.where){base.where=q.where;add('WHERE',base,'逐行筛选，条件为假或 NULL 的行不会留下。')}
 if(sums.length&&from.length>1){
  for(const agg of sums){
   const arg=agg.args[0]
   if(arg?.type!=='ref'||arg.name==='*'||!arg.table)continue
   const node=alias.get(arg.table.name)
   if(!node||node.cols.filter(c=>c.pk).length!==1||!node.cols.find(c=>c.pk&&c.id===arg.name))continue
   const col=quote(arg.table.name)+'.'+quote(arg.name)
   const text=toSql.statement(base).replace(/^SELECT\s+\*/i,'SELECT COUNT('+col+'), COUNT(DISTINCT '+col+')')
   const [n,u]=run(text).rows[0]||[]
   if(n>u)notes.push(node.id+'.'+arg.name+' 出现 '+n+' 次，只有 '+u+' 个不同编号。若要数独立记录，先去重或分别汇总。')
  }
 }
 if(q.groupBy){
  base.groupBy=q.groupBy
  const columns=q.groupBy.map(g=>g.type==='integer'?q.columns[g.value-1]:{expr:g})
  const agg={expr:{type:'call',function:{name:'count'},args:[star[0].expr]},alias:{name:'组内行数'}}
  base.columns=[...columns,agg]
  add('GROUP BY',base,'每个分组显示一行。最后一列额外显示这一组原来有几行。')
 }
 if(q.having){base.having=q.having;if(!q.groupBy)base.columns=q.columns;add('HAVING',base,'按聚合后的条件保留分组。')}
 const projected={...q,orderBy:undefined,limit:undefined,distinct:undefined}
 add('SELECT',projected,'只输出所选列，计算表达式和聚合值。')
 if(q.distinct)add('DISTINCT',{...q,orderBy:undefined,limit:undefined},'对所选列组成的整行去重。')
 if(q.orderBy)add('ORDER BY',{...q,limit:undefined},'按指定的列和方向排序。')
 if(q.limit)add('LIMIT',q,'截取指定范围。',true)
 Object.assign(steps.at(-1),result,{text:sql})
 delete steps.at(-1).trace;try{attach(steps.at(-1),q)}catch{}
 self.postMessage({steps,pairs,notes:[...new Set(notes)],used:[...used],tables})
 }catch(e){self.postMessage({error:e.message.split('Instead,')[0].slice(0,360)})}
 finally{db?.close()}
}
