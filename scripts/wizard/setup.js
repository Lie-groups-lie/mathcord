const $=id=>document.getElementById(id)
const key=location.hash.slice(1)
history.replaceState(null,'','/')
const say=text=>{$('message').textContent=text}
let appId,busy=false,saved=false,ready=false,checked=false
let baseline=new Set(),timer,attempt
function show(id){
 const pages=['start','install','target','success']
 for(const p of pages)$(p).hidden=p!==id
 $('progress').textContent=id==='success'?'✓':'0'+(pages.indexOf(id)+1)+' / 03'
 $('stage').hidden=id==='success'
 say('')
}
async function post(path,data={}){
 const r=await fetch('/'+path,{method:'POST',headers:{'Content-Type':'application/json','X-Setup-Key':key},body:JSON.stringify(data)})
 const result=await r.json()
 if(!r.ok)throw Error(result.error||'设置链接已过期，请重新启动。')
 return result
}
function enable(){
 $('finish').disabled=!ready||(!saved&&(!checked||($('manual').checked&&!$('url').value.trim())))
}
async function status(){
 const labels={dependencies:'正在后台安装依赖，可继续设置…',chromium:'正在下载渲染浏览器，可继续设置…',
  ready:'✓ 本机安装完成',failed:'安装失败。请检查启动窗口和网络，修复后重新运行 Mathcord。'}
 try{
  const {stage}=await post('status')
  $('stage').textContent=labels[stage]
  $('stage').classList.toggle('error',stage==='failed')
  ready=stage==='ready'
  enable()
  if(!ready&&stage!=='failed')setTimeout(status,1000)
 }catch{$('stage').textContent='本机向导已断开，请重新打开启动窗口中的链接。'}
}
if(key)status()
else say('页面已刷新。请从启动窗口重新打开设置链接。')
function message(error){
 return error instanceof TypeError?'本机向导连接已关闭，请重新启动。':error.message
}
function bind(id,event,action){
 $(id).addEventListener(event,async()=>{
  if(busy)return
  busy=true
  const section=$(id).closest('section')
  section.inert=true
  say(id==='finish'?'正在检查、注册并启动，可能需要一分钟。请勿关闭窗口。':'正在联系 Discord…')
  try{await action()}catch(error){say(message(error))}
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
 // Capture existing memberships before enabling automatic discovery.
 $('install').inert=true
 try{baseline=new Set((await post('guilds')).items.map(g=>g.id))}
 catch{baseline=null;say('无法获取原有服务器。授权后请手动查看。')}
 finally{$('install').inert=false}
})
function options(id,items,label){
 $(id).replaceChildren(new Option(label,''),...items.map(x=>new Option(x.name,x.id)))
}
function selection(){
 return {guild:$('guild').value,channel:$('channel').value,manual:$('manual').checked}
}
async function check(){
 const data=selection()
 checked=false
 enable()
 say('')
 $('auto').hidden=data.manual
 $('urlBox').hidden=!data.manual
 $('recheck').hidden=true
 $('permission').classList.remove('error')
 $('permission').textContent='正在检查频道权限…'
 try{
  await post('check',data)
  checked=true
  $('permission').textContent=data.manual?'✓ Bot 可查看频道，请粘贴专用地址。':'✓ 权限已通过，可自动配置。'
 }catch(error){
  $('permission').textContent=message(error)
  $('permission').classList.add('error')
  $('recheck').hidden=false
  $('permission').scrollIntoView({block:'nearest'})
 }
 enable()
}
async function target(){
 const {guild,channel}=selection()
 $('url').value=''
 $('manual').checked=false
 $('method').hidden=$('jump').hidden=!channel
 $('jump').href='https://discord.com/channels/'+guild+'/'+channel
 checked=false
 enable()
 say('')
 if(channel)await check()
}
async function channels(){
 options('channel',[],'请选择频道')
 await target()
 const guild=$('guild').value
 if(!guild)return
 const {items}=await post('channels',{guild})
 options('channel',items,'请选择频道')
 say(items.length?'':'没有可用的普通文字频道，请核对频道权限。')
}
async function discover(auto){
 clearTimeout(timer)
 const {items}=await post('guilds')
 const added=items.filter(g=>!baseline?.has(g.id))
 if(auto&&!added.length){
  if(++attempt>=12)return say('自动查找已暂停。授权后请手动查看服务器。')
  say('等待 Discord 授权，正在自动查找…')
  timer=setTimeout(()=>$('refresh').dispatchEvent(new Event('poll')),Math.min(10000,2500*attempt))
  return
 }
 if(!items.length)return say('还没看到已加入的服务器。请先完成授权，再手动查看。')
 baseline=new Set(items.map(g=>g.id))
 options('guild',items,'请选择服务器')
 if(items.length===1)$('guild').value=items[0].id
 show('target')
 $('target').inert=true
 try{await channels()}finally{$('target').inert=false}
}
$('invite').onclick=()=>{
 if(!baseline)return
 clearTimeout(timer)
 attempt=0
 say('等待 Discord 授权，正在自动查找…')
 timer=setTimeout(()=>$('refresh').dispatchEvent(new Event('poll')),2500)
}
bind('refresh','poll',()=>discover(true))
bind('refresh','click',()=>discover(false))
$('back').onclick=()=>{$('url').value='';show('install')}
bind('guild','change',channels)
bind('channel','change',target)
bind('recheck','click',check)
bind('manual','change',()=>{$('url').value='';return check()})
$('url').oninput=enable
bind('finish','click',async()=>{
 const data={...selection(),url:$('url').value.trim()}
 $('url').value=''
 enable()
 const result=await post('finish',saved?{}:data)
 if(result.done)return show('success')
 saved=true
 enable()
 for(const id of ['guild','channel','manual','url','back','recheck'])$(id).disabled=true
 $('finish').textContent='重试自检和启动'
 say('配置已保存。请检查启动窗口提示和网络，修复后重试。')
})
