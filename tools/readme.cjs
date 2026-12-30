const fs=require('fs'),{marked}=require('marked')
const render=file=>marked.parse(fs.readFileSync(file,'utf8'))
.replaceAll('href="LICENSE"', 'href="ref/LICENSE.txt"')
.replaceAll('="docs/','="')
.replaceAll('href="https://aonanz-hiyadeus.github.io/sql-join-lab/', 'href="')
.replace(/href="([?#]|")/g, 'href="index.html$1').replace(/href="sql-join-lab\/(?:examples\/)?/g,'href="ref/')
.replace('href="README.en.md"','href="readme.html?lang=en"').replace('href="README.md"','href="readme.html?lang=zh"')
const html=`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>README · SQL Join Lab</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#f6f8fa;color:#1f2328;font:16px/1.65 -apple-system,"PingFang SC",sans-serif}
main{max-width:940px;margin:28px auto;background:white;padding:clamp(18px,5vw,55px);border:1px solid #d1d9e0;border-radius:9px;overflow-wrap:anywhere}
img{width:100%;border:1px solid #d1d9e0;border-radius:6px}
h1,h2{border-bottom:1px solid #d8dee4;padding-bottom:8px}h1{margin-top:0}h2{margin-top:32px;font-size:23px}
a{color:#0969da;text-decoration:none}a:hover{text-decoration:underline}
pre,code{background:#f6f8fa;border-radius:5px;font:14px/1.6 Menlo,monospace}pre{padding:15px;overflow:auto}code{padding:2px 4px}
table{width:100%;border-collapse:collapse;font-size:15px}td,th{padding:8px 12px;border:1px solid #d1d9e0}tr:nth-child(even){background:#f6f8fa}
li{margin:6px 0}blockquote{margin:15px 0;border-left:4px solid #d1d9e0;padding:0 16px;color:#59636e}
@media(max-width:620px){table,th,td{font-size:12px;padding:5px}td code{font-size:11px}main{padding:12px}}
</style><main id="zh">${render('README.md')}</main><main id="en" lang="en" hidden>${render('README.en.md')}</main>
<script>if(location.search.includes('lang=en')){document.documentElement.lang='en';document.getElementById('zh').hidden=true;document.getElementById('en').hidden=false}document.querySelector('main[hidden] #install').removeAttribute('id');if(location.hash==='#install')document.querySelector('#install').scrollIntoView()</script></html>`
fs.writeFileSync('docs/readme.html',html)
