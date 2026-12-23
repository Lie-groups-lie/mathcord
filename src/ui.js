import './fonts.css'
import './style.css'
import {createElement,BookOpen,Moon,Sun,CodeXml,Copy,RotateCcw,Text,PanelsTopLeft,Image,Maximize2,Hash,Download,Timer,HardDrive,Scan} from 'lucide'
import samples from './samples.js'
const $=id=>document.getElementById(id)
const icons={BookOpen,Moon,Sun,CodeXml,Copy,RotateCcw,Text,PanelsTopLeft,Image,Maximize2,Hash,Download}
document.querySelectorAll('u').forEach(u=>u.append(createElement(icons[u.dataset.i])))
const source=$('source'),content=$('content'),img=$('payload'),link=$('download'),status=$('status')
const active=id=>$(id).querySelector('.on').textContent
let html='',timer,revision=0
function show(){
 const mode=active('mode'),png=mode==='Discord Payload'
 content.hidden=png
 img.hidden=!png||!link.hasAttribute('href')
 $('mock').hidden=!png
 $('badge').hidden=mode==='Raw'
 $('tag').textContent=png?'PNG · simulation':mode==='Raw'?'Original text':'HTML · concept'
 content.style.whiteSpace=mode==='Raw'?'pre-wrap':'normal'
 if(mode==='Raw')content.textContent=source.value
 else content.innerHTML=html
}
function sync(){
 $('colors').scrollTop=source.scrollTop
 $('colors').scrollLeft=source.scrollLeft
 $('lines').style.top=-source.scrollTop+'px'
}
source.onscroll=sync
function stat(label,icon){
 const el=document.createElement('span')
 if(icon)el.append(createElement(icon))
 el.append(label)
 status.append(el)
 return el
}
function update(){
 const rev=++revision,s=source.value
 $('count').textContent=s.length+' chars'
 $('lines').textContent=s.split('\n').map((_,i)=>i+1).join('\n')
 $('colors').innerHTML=s.replaceAll('&','&amp;').replaceAll('<','&lt;').replace(/^### .*$|\$\$[\s\S]*?\$\$|\$[^$\n]+\$/gm,m=>m.startsWith('#')?'<b>'+m+'</b>':'<em>'+m+'</em>')+'\n'
 sync()
 const o={htmlOnly:!!$('engine').selectedIndex,source:s,width:+active('width'),theme:active('theme'),fontSize:parseInt($('size').value),scale:parseInt(active('scale')),transparent:!!$('bg').selectedIndex,foreground:$('bg').selectedIndex===1?'White':'Black'}
 $('discord').classList.toggle('light',o.theme==='Light')
 content.style.setProperty('--size',o.fontSize+'px')
 content.style.width=o.width+'px'
 link.removeAttribute('href')
 img.className=''
 status.textContent='Rendering…'
 show()
 clearTimeout(timer)
 const request=async path=>{
 const r=await fetch(path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(o)})
 const data=await r.json()
 if(!r.ok)throw Error(data.error)
 return data
 }
 timer=setTimeout(async()=>{
 try{
 const p=await request('/preview')
 if(rev!==revision)return
 html=p.html
 show()
 const data=await request('/png')
 if(rev!==revision)return
 img.src=link.href='data:image/png;base64,'+data.png
 img.style.width=data.width/o.scale+'px'
 status.replaceChildren()
 if(p.warnings.length)stat('⚠ '+p.warnings[0])
 else stat('Rendered').className='ok'
 stat(data.ms+' ms',Timer)
 stat(data.width+' × '+data.height+' px',Scan)
 stat((atob(data.png).length/1024).toFixed(1)+' KB',HardDrive)
 if(data.width/o.scale>o.width)stat('Expanded for wide math')
 if(o.transparent)stat('Fixed '+o.foreground.toLowerCase()+' text')
 show()
 }catch(e){if(rev===revision)status.textContent=e.message}
 },220)
}
for(const id of ['theme','width','scale','mode']){
 $(id).onclick=e=>{
 const b=e.target.closest('button')
 if(!b||b.id==='expand')return
 $(id).querySelector('.on').classList.remove('on')
 b.classList.add('on')
 id==='mode'?show():update()
 }
}
$('engine').onchange=$('size').onchange=$('bg').onchange=source.oninput=update
$('expand').onclick=()=>$('expand').closest('.card').classList.toggle('big')
img.onclick=()=>img.classList.toggle('full')
$('copy').onclick=async()=>{
 try{await navigator.clipboard.writeText(source.value)}
 catch{source.select();if(!document.execCommand('copy'))return}
 const node=$('copy').lastChild
 node.textContent='Copied!'
 setTimeout(()=>node.textContent='Copy Source',1300)
}
function dialog(title,text){
 $('title').textContent=title
 $('details').textContent=text
 document.querySelector('dialog').showModal()
}
$('help').onclick=()=>dialog('Quick guide',`Use $…$ for inline math and $$…$$ for display math. Code spans and fenced code stay literal. Maximum 12,000 characters.

Raw shows the source. Ideal HTML reflows to fit the pane. Discord Payload shows a real PNG in a simulated channel. Tap it to toggle full size. APP and the author are illustrative.

Width includes PNG padding. Transparent text keeps its selected color. Copy your source before resetting, switching samples or leaving. No messages are sent or saved.`)
$('mock').onclick=()=>dialog('Bot reply · mock only',JSON.stringify({method:'POST',route:'/channels/{test_channel}/messages',payload_json:{message_reference:{message_id:'{original_id}'},allowed_mentions:{parse:[],replied_user:false},attachments:[{id:0,filename:'mathcord.png'}]},'files[0]':img.hidden?'pending':atob(img.src.split(',')[1]).length+' bytes'},null,2))
$('sample').onchange=$('reset').onclick=()=>{
 source.value=samples[$('sample').selectedIndex]
 source.scrollTop=source.scrollLeft=0
 update()
}
$('reset').click()
