const $=id=>document.getElementById(id)
const key=location.hash.slice(1)
history.replaceState(null,'','/')
const say=text=>{$('message').textContent=text}
if(!key)say('页面已刷新。请从启动窗口重新打开设置链接。')
let appId,busy=false,saved=false
function show(id){
 const pages=['start','install','target','success']
 for(const p of pages)$(p).hidden=p!==id
 $('progress').textContent=id==='success'?'✓':'0'+(pages.indexOf(id)+1)+' / 03'
 say('')
}
async function post(path,data={}){
 const r=await fetch('/'+path,{method:'POST',headers:{'Content-Type':'application/json','X-Setup-Key':key},body:JSON.stringify(data)})
 const result=await r.json()
 if(!r.ok)throw Error(result.error||'设置链接已过期，请重新启动。')
 return result
}
function bind(id,event,action){
 $(id).addEventListener(event,async()=>{
  if(busy)return
  busy=true
  const section=$(id).closest('section')
  section.inert=true
  say(id==='finish'?'正在检查、注册并启动，可能需要一分钟。请勿关闭窗口。':'正在联系 Discord…')
  try{await action()}catch(error){say(error instanceof TypeError?'本机向导连接已关闭，请重新启动。':error.message)}
  finally{section.inert=false;busy=false}
 })
}
function invite(){
 const params=new URLSearchParams({client_id:appId,scope:'bot applications.commands',integration_type:'0',
  permissions:$('manage').checked?'536870912':'0'})
 $('invite').href='https://discord.com/oauth2/authorize?'+params
}
$('manage').onchange=invite
bind('verify','click',async()=>{
 const token=$('token').value.trim()
 $('token').value=''
 const app=await post('token',{token})
 appId=app.id
 $('app').textContent=app.name
 invite()
 show('install')
})
function options(id,items,label){
 $(id).replaceChildren(new Option(label,''),...items.map(x=>new Option(x.name,x.id)))
}
function target(){
 const channel=$('channel').value
 $('finish').disabled=!channel
 $('jump').hidden=!channel
 $('jump').href='https://discord.com/channels/'+$('guild').value+'/'+channel
}
async function channels(){
 options('channel',[],'请选择频道')
 target()
 const guild=$('guild').value
 if(!guild)return say('')
 const {items}=await post('channels',{guild})
 options('channel',items,'请选择频道')
 say(items.length?'':'没有可用的普通文字频道，请核对频道权限。')
}
bind('refresh','click',async()=>{
 const {items}=await post('guilds')
 if(!items.length)return say('还没看到已加入的服务器。请先完成授权，稍后再点一次。')
 options('guild',items,'请选择服务器')
 if(items.length===1)$('guild').value=items[0].id
 show('target')
 await channels()
})
$('back').onclick=()=>show('install')
bind('guild','change',channels)
$('channel').onchange=target
$('manual').onchange=()=>{
 $('auto').hidden=$('manual').checked
 $('urlBox').hidden=!$('manual').checked
 $('url').value=''
}
bind('finish','click',async()=>{
 const data={guild:$('guild').value,channel:$('channel').value,manual:$('manual').checked,url:$('url').value.trim()}
 $('url').value=''
 const result=await post('finish',saved?{}:data)
 if(result.done)return show('success')
 saved=true
 for(const id of ['guild','channel','manual','url','back'])$(id).disabled=true
 $('finish').textContent='重试自检和启动'
 say('配置已保存。请检查启动窗口提示和网络，修复后重试。')
})
