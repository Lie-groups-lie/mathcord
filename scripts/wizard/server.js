import {createServer} from 'node:http'
import {randomBytes} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {hook} from '../../src/hook.js'

const id=value=>typeof value==='string'&&/^\d{17,20}$/.test(value)
const validToken=value=>typeof value==='string'&&/^[\w.-]{20,250}$/.test(value)
class Notice extends Error {}
const fail=message=>{throw new Notice(message)}
const files=new Map([['/',['index.html','text/html']],['/setup.js',['setup.js','text/javascript']],['/setup.css',['setup.css','text/css']]])
const pick=items=>items.filter(item=>id(item.id)).map(({id,name})=>({id,name}))

export function createSetup({request=fetch,save,finish,preparation=()=>'ready'}){
 const key=randomBytes(32).toString('hex')
 let token,app,servers=[],channels=[],selected,saved=false,finished=false,busy=false
 async function api(path,body){
  const response=await request('https://discord.com/api/v10'+path,{
   method:body?'POST':'GET',redirect:'error',signal:AbortSignal.timeout(15000),
   headers:{Authorization:'Bot '+token,'Content-Type':'application/json'},
   body:body?JSON.stringify(body):undefined
  })
  if(response.status===401)fail('Bot Token 无效。请在 Bot 页复制最新的 Token，不要使用 Application ID 或 Client Secret。')
  if(response.status===429)fail('Discord 请求较多，请稍后再试。')
  if(response.status===403&&path.endsWith('/webhooks'))fail('Bot 缺少管理 Webhook 权限。请在「编辑频道 → 权限」为 Bot 允许「管理 Webhook」，再点「重新检查」，或改用手动方式。')
  if(response.status===403||response.status===404)fail('无法访问目标。请检查 Bot 已加入该服务器，并能查看所选频道。')
  if(!response.ok)fail('Discord 请求失败。请稍后重试。')
  return response.json()
 }
 async function action(route,data){
  if(finished)fail('配置已完成，请关闭此页。')
  if(saved&&route!=='/finish')fail('配置已经保存，请重试启动。')
  if(route==='/token'){
   app=null
   servers=[]; channels=[]; selected=null
   if(!validToken(data.token))fail('请粘贴 Bot 页的完整 Token。')
   token=data.token
   const info=await api('/applications/@me')
   if(!id(info.id))fail('无法识别应用。')
   if(info.interactions_endpoint_url)fail('请使用专用应用，在 General Information 中留空 Interactions Endpoint URL。')
   if(info.bot_require_code_grant)fail('请使用专用应用，在 Bot 页面关闭 Requires OAuth2 Code Grant。')
   app=info
   return {name:app.name,id:app.id}
  }
  if(!app)fail('请先验证 Bot Token。')
  if(route==='/guilds'){
   channels=[];selected=null
   servers=pick(await api('/users/@me/guilds?limit=200'))
   return {items:servers}
  }
  if(route==='/channels'){
   if(!servers.some(g=>g.id===data.guild))fail('请重新选择服务器。')
   selected=data.guild
   channels=[]
   const all=await api('/guilds/'+selected+'/channels')
   channels=pick(all.filter(c=>c.type===0&&c.guild_id===selected))
   return {items:channels.map(c=>{
    const parent=all.find(p=>p.id===all.find(x=>x.id===c.id)?.parent_id)
    return {...c,name:(parent?parent.name+' / ':'')+'#'+c.name}
   })}
  }
  if(route!=='/finish'&&route!=='/check')fail('请重新打开向导。')
  if(route==='/finish'&&preparation()!=='ready')fail('本机安装尚未完成，请检查启动窗口。')
  if(!saved){
   const {guild,channel,manual}=data
   if(guild!==selected||!channels.some(c=>c.id===channel))fail('请选择刚刚列出的文字频道。')
   const target=await api('/channels/'+channel)
   if(target.type!==0||target.guild_id!==guild)fail('频道已更改，请重新选择。')
   if(route==='/check'){
    if(manual!==true)await api('/channels/'+channel+'/webhooks')
    return {ok:true}
   }
   let url
   if(manual===true){
    url=data.url
    try{await hook(url,request).verify(guild,channel)}
    catch{fail('Webhook 无效或与所选频道不符。请在目标频道的「整合」中复制专用 Webhook URL。')}
   }else if(manual===false){
    const path='/channels/'+channel+'/webhooks'
    const previous=(await api(path)).find(w=>w.type===1&&w.name==='Mathcord'&&w.user?.id===(app.bot?.id??app.id)&&w.channel_id===channel)
    const w=previous??await api(path,{name:'Mathcord'})
    if(!id(w.id)||!validToken(w.token)||w.type!==1||w.guild_id!==guild||w.channel_id!==channel)
     fail('无法确认自动创建的 Webhook，请检查目标频道的「整合」并改用手动方式。')
    url='https://discord.com/api/webhooks/'+w.id+'/'+w.token
    await hook(url,request).verify(guild,channel)
   }else fail('请选择 Webhook 方式。')
   await save({token,guild,channel,url})
   saved=true
   token=null
  }
  if(!await finish())return {retry:true}
  finished=true
  return {done:true}
 }
 const server=createServer(async(req,res)=>{
  res.setHeader('Cache-Control','no-store')
  res.setHeader('Referrer-Policy','no-referrer')
  res.setHeader('X-Content-Type-Options','nosniff')
  res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'")
  const host='127.0.0.1:'+server.address().port
  const json=(status,obj)=>{res.writeHead(status,{'Content-Type':'application/json'});res.end(JSON.stringify(obj))}
  if(req.headers.host!==host)return json(403,{})
  if(req.method==='GET'&&files.has(req.url)){
   const [file,type]=files.get(req.url)
   res.writeHead(200,{'Content-Type':type+'; charset=utf-8'})
   return res.end(readFileSync(new URL(file,import.meta.url)))
  }
  if(req.method!=='POST'||req.headers.origin!=='http://'+host||req.headers['x-setup-key']!==key||
    req.headers['content-type']!=='application/json')return json(403,{})
  if(req.url==='/status')return json(200,{stage:preparation()})
  if(busy)return json(409,{error:'设置进行中，请稍候。'})
  busy=true
  try{
   let body=''
   for await(const chunk of req){body+=chunk;if(body.length>4096)return json(413,{})}
   const result=await action(req.url,JSON.parse(body))
   json(200,result)
   if(result.done)server.close()
  }catch(error){
   json(400,{error:error instanceof Notice?error.message:'未能完成设置。请检查网络、本地配置和目录写权限后重试。'})
  }finally{busy=false}
 })
 return {server,link:()=> 'http://127.0.0.1:'+server.address().port+'/#'+key}
}
