const fs=require('fs'),path=require('path'),{parse}=require('pgsql-ast-parser'),ELK=require('elkjs/lib/elk.bundled.js')
const [input,output,config]=process.argv.slice(2)
if(!input||!output)throw Error('node build.cjs schema.sql new.html [examples.json]')
async function compile(input,config){
const opts=config?JSON.parse(fs.readFileSync(config,'utf8')):{}
const sql=fs.readFileSync(input,'utf8').replace(/\breferences\s+((?:"[^"]+"|[\w$]+)(?:\.(?:"[^"]+"|[\w$]+))?)(?=\s*(?:,|\)|on\b|not\b|deferrable\b))/ig,'references $1 (__implicit_pk__)')
const defs=parse(sql)
if(!defs.length||defs.some(t=>t.type!=='create table'))throw Error('请提供仅包含 CREATE TABLE 的结构文件。')
const nodes=[],edges=[]
for(const t of defs){
 const id=t.name.name
 if(nodes.some(x=>x.id===id)||id.includes('.'))throw Error('请使用不重复的简单表名')
 const cols=t.columns.map(c=>({id:c.name.name,type:c.dataType.name,pk:false,required:(c.constraints||[]).some(x=>x.type==="not null"),unique:(c.constraints||[]).some(x=>x.type==="unique")}))
 for(const k of [...(t.constraints||[]),...t.columns.flatMap(c=>(c.constraints||[]).map(k=>({...k,columns:[c.name],localColumns:[c.name]})))]){
  if(k.type==='primary key')for(const c of k.columns)cols.find(x=>x.id===c.name).pk=true
  if(k.foreignTable){
   if(k.localColumns.length!==1||k.foreignColumns.length!==1)throw Error('暂不支持复合外键')
   edges.push({id:'e'+edges.length,s:id,a:k.localColumns[0].name,t:k.foreignTable.name,b:k.foreignColumns[0].name})
  }
 }
 const rows=opts.rows?.[id]||[]
 if(rows.some(r=>r.length!==cols.length))throw Error('列数不符 '+id)
 const uniques=(t.constraints||[]).filter(k=>k.type==='unique').map(k=>k.columns.map(c=>c.name))
 nodes.push({id,cols,rows,uniques,width:246,height:46+cols.length*35+8})
}
for(const e of edges){
 const dst=nodes.find(t=>t.id===e.t),src=nodes.find(t=>t.id===e.s)
 if(!dst)throw Error('缺少表 '+e.t)
 if(e.b==='__implicit_pk__'){const pk=dst.cols.filter(c=>c.pk);if(pk.length!==1)throw Error('无法推断主键');e.b=pk[0].id}
 if(!dst.cols.some(c=>c.id===e.b)||!src.cols.some(c=>c.id===e.a))throw Error('外键字段不存在')
}

 const graph=await new ELK().layout({id:'root',layoutOptions:{'elk.algorithm':'layered','elk.direction':'RIGHT','elk.spacing.nodeNode':'31','elk.layered.spacing.nodeNodeBetweenLayers':'104','elk.edgeRouting':'ORTHOGONAL','elk.layered.spacing.edgeNodeBetweenLayers':'30','elk.layered.spacing.edgeEdgeBetweenLayers':'20'},children:nodes.map(({id,width,height,cols})=>({id,width,height,layoutOptions:{'elk.portConstraints':'FIXED_POS'},ports:cols.flatMap((c,i)=>['W','E'].map(side=>({id:id+'.'+c.id+side,x:side==='W'?0:width,y:63.5+i*35,width:0,height:0,layoutOptions:{'elk.port.side':side==='W'?'WEST':'EAST'}})))})),edges:edges.map(e=>({id:e.id,sources:[e.t+'.'+e.b+'E'],targets:[e.s+'.'+e.a+'W']}))})
 for(const n of nodes){const {x,y}=graph.children.find(t=>t.id===n.id);n.position={x,y}}
 for(const e of edges){const sec=graph.edges.find(x=>x.id===e.id).sections?.[0];if(sec)e.route=[sec.startPoint,...(sec.bendPoints||[]),sec.endPoint]}
 return {queries:opts.queries||[],nodes,edges,title:opts.title||path.basename(input,'.sql'),names:opts.names||{},labels:opts.labels||{},cases:opts.cases||[],source:opts.source||'本地示例'}
}
async function build(){
 const sets=[await compile(input,config)]
 for(let i=5;i<process.argv.length;i+=2)sets.push(await compile(process.argv[i],process.argv[i+1]))
 const data={sets,engine:asset('engine.js')}
 function asset(name){return fs.readFileSync(path.join(__dirname,'../assets',name),'utf8')}
 const html='<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>JOIN 练习室</title><style>'+asset('ui.css')+'</style><body><div id="root"></div><script>window.model='+JSON.stringify(data).replace(/</g,'\\u003c')+'</script><script>'+asset('ui.js').replace(/<\/script/ig,'<\\/script')+'</script></body></html>'
 fs.writeFileSync(output,html,{flag:'wx'})
 console.log(sets.map(x=>[x.title,x.nodes.length,x.edges.length]))
}
build().catch(e=>{console.error(e);process.exitCode=1})
