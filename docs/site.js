const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)]
let en=location.search.includes('lang=en'), db='football',style='native',kind='LEFT'
const local=(zh,eng)=>en?eng:zh
const translations=all('[data-en]').map(el=>[el,el.textContent])
function preview(){
 const language=en?'en':'zh'
 for(const button of all('[data-db]'))button.setAttribute('aria-pressed',button.dataset.db===db)
 for(const button of all('[data-style]'))button.setAttribute('aria-pressed',button.dataset.style===style)
 $('#shot img').src='img/'+[language,db,style].join('-')+'.jpg'
 $('#shot img').alt=local('打开实验室','Open lab')+' · '+db+' · '+style
 $('#open').href=$('#shot').href='lab.html?lang='+language+'&db='+db+'&style='+style
}
function renderJoin(){
 const left=['LEFT','FULL'].includes(kind),right=['RIGHT','FULL'].includes(kind)
 all('#types button').forEach(b=>b.setAttribute('aria-pressed',b.textContent===kind))
 $('#op').textContent=kind
 $('.tbl:first-child div:last-child').className=left?'kept':'lost'
 $('.tbl:last-child div:nth-child(3)').className=right?'kept':'lost'
 $('#L').style.opacity=left?1:0
 $('#R').style.opacity=right?1:0
 all('.tbl .trace').forEach(e=>e.classList.remove('trace'))
 const rows=[[101,3,2],[102,null,2],[103,3,2],[105,4,null]].filter(([,g,c])=>(g!==null||right)&&(c!==null||left))
 $('#results').replaceChildren(...rows.map(([id,g,c])=>{
   let b=document.createElement('b')
   b.textContent=id+' · '+(g??'NULL')+'/'+(c??'NULL')
   if(!g||!c)b.className='extra'
   const button=document.createElement('button')
   button.append(b)
   button.setAttribute('aria-pressed','false')
   button.onclick=()=>{
     all('.results button').forEach(e=>e.setAttribute('aria-pressed',e===button))
     all('.tbl div:not(:first-child)').forEach(el=>el.classList.toggle('trace',el.firstChild.textContent===String(id)))
     const source={101:['1, 2, 3','1, 2'],102:['—','3, 4'],103:['4, 5, 6','5, 6'],105:['9, 10, 11, 12','—']}[id]
     $('#reason').textContent=local('第 '+id+' 场 · 进球 ID '+source[0]+'　领牌 ID '+source[1],'Match '+id+' · Goal IDs '+source[0]+' · Card IDs '+source[1])
   }
   return button
 }))
 $('#reason').textContent=local('输出 '+rows.length+' 行。',rows.length+' rows. ')+({
 INNER:local('只留既有进球又有领牌的比赛。','Only games with both goals and cards remain.'),
 LEFT:local('105 有进球，没领牌。领牌数补 NULL。','Game 105 has goals but no cards. Its card count is NULL.'),
 RIGHT:local('102 有领牌，没进球。进球数补 NULL。','Game 102 has cards but no goals. Its goal count is NULL.'),
 FULL:local('102 和 105 都保留，缺的一侧补 NULL。','Keep both 102 and 105. Missing counts become NULL.')
 })[kind]
}
function render(){
 document.documentElement.lang=en?'en':'zh-CN'
 document.title=local('SQL Join Lab · 交互式 SQL 实验室','SQL Join Lab · Interactive SQL workspace')
 $('#lang').textContent=local('EN','中文')
 translations.forEach(([el,zh])=>el.textContent=local(zh,el.dataset.en))
 for(const a of all('a:not([download])')){
  if(a.pathname.endsWith('/lab.html')||a.pathname.endsWith('/readme.html'))a.search=en?'?lang=en':'?lang=zh'
 }
 renderJoin();preview();install()
}
$('#lang').onclick=()=>{en=!en;render()}
for(const b of all('#types button'))b.onclick=()=>{kind=b.textContent;renderJoin()}
for(const b of all('[data-db]'))b.onclick=()=>{db=b.dataset.db;preview()}
for(const b of all('[data-style]'))b.onclick=()=>{style=b.dataset.style;preview()}
let agent='codex',method='cli'
function install(){
 const name=$('[data-agent="'+agent+'"]').textContent
 const dest=(agent==='claude-code'?'.claude':'.agents')+'/skills/sql-join-lab/'
 all('[data-agent]').forEach(el=>el.setAttribute('aria-pressed',el.dataset.agent===agent))
 all('[data-method]').forEach(el=>el.setAttribute('aria-pressed',el.dataset.method===method))
 const online=location.hostname==='aonanz-hiyadeus.github.io'
 const fromRepo=online&&method==='cli'
 const source=online?'aonanz-Hiyadeus/sql-join-lab --skill sql-join-lab':'./sql-join-lab'
 const cli='npx skills@1.13.1 add '+source+' -a '+agent+' --copy'
 if(fromRepo){
   $('.prepare b').textContent=local('从 GitHub 安装','Install from GitHub')
   $('.prepare p').textContent=local('在目标项目中执行下方命令即可。需要手动安装时再下载 ZIP。','Run the command in your project. Download the ZIP only for a manual install.')
 }else{
   for(const el of all('.prepare [data-en]:not(a)'))el.textContent=local(translations.find(([item])=>item===el)[1],el.dataset.en)
 }
 const ask=local(
 '请为 '+name+' 在当前项目安装 SQL Join Lab。先检查 ./sql-join-lab/SKILL.md 和随附脚本。若 '+dest+' 已存在，请停下并告知我。否则将整个 sql-join-lab 文件夹复制到该路径，确认 SKILL.md 和 scripts/build.cjs 均存在。不要改全局配置。',
 'Install SQL Join Lab for '+name+' in this project. Review ./sql-join-lab/SKILL.md and the bundled scripts first. Stop and tell me if '+dest+' already exists. Otherwise copy the entire sql-join-lab folder there. Verify SKILL.md and scripts/build.cjs. Leave global settings unchanged.')
 const options={
 cli:[local('在项目根目录运行，按提示确认。需要 Node.js 22.20+，首次使用 npx 可能需要联网。','Run in the project root and review the prompts. Requires Node.js 22.20+. The first npx run may need internet access.'),cli,local('复制命令','Copy command')],
 ask:[local('把这段话发给能读写当前项目的 '+name+'。','Send this to '+name+' with read and write access to the project.'),ask,local('复制提示词','Copy prompt')],
 manual:[local('把解压出的整个 sql-join-lab 文件夹复制到下面的父目录。目录不存在就先创建。','Copy the extracted sql-join-lab folder into this parent directory. Create the directory if needed.'),dest.slice(0,-'sql-join-lab/'.length),local('复制父目录','Copy folder path')]
 }
 const [how,value,label]=options[method]
 $('#how').textContent=how
 $('#prompt').textContent=value
 $('#copy').textContent=label
 $('#scope').textContent=local('项目内位置','Project path')
 $('#dest').textContent=dest+'SKILL.md'
 $('#tip').textContent=local('如有旧版请先备份。安装后在项目里打开新会话。','Back up any existing copy first. Start a new session in this project after installing.')
}
all('[data-agent]').forEach(b=>b.onclick=()=>{agent=b.dataset.agent;install()})
all('[data-method]').forEach(b=>b.onclick=()=>{method=b.dataset.method;install()})
async function copyText(button,el){
 const value=el.textContent
 let ok=false
 try{await navigator.clipboard.writeText(value);ok=true}catch{
  const range=document.createRange();range.selectNodeContents(el)
  const sel=getSelection();sel.removeAllRanges();sel.addRange(range)
  try{ok=document.execCommand('copy')}catch{}
 }
 if(value!==el.textContent)return
 button.textContent=ok?local('已复制','Copied'):local('已选中，请复制','Selected. Copy now')
 clearTimeout(button.restore)
 button.restore=setTimeout(()=>{if(button.id==='copy')install();else button.textContent=local('复制示例','Copy example')},1600)
}
$('#copy').onclick=e=>copyText(e.currentTarget,$('#prompt'))
$('#copyExample').onclick=e=>copyText(e.currentTarget,$('#example'))
render()
if(location.protocol==='file:'){
 const offline=document.querySelector('a[download][href="lab.html"]')
 offline.href='offline.zip'
 offline.download='sql-join-lab-html.zip'
}
