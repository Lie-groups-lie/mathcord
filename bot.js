import {Client,Events,GatewayIntentBits,REST,Routes} from 'discord.js'
import {makeHandler,commands} from './src/commands.js'
import {hook} from './src/hook.js'
import {keepRestWarm,webhookRequest} from './src/rest.js'
import {manage} from './src/instance.js'

import {log,safeError,timed} from './src/diagnostics.js'
async function main(){
 log('startup',{pid:process.pid})
 const {DISCORD_TOKEN:token,DISCORD_GUILD_ID:guild,DISCORD_CHANNEL_ID:channel,
  DISCORD_WEBHOOK_URL:url,MATH_WIDTH='360',MATH_BACKGROUND='dark'}=process.env
 if(!token||![guild,channel].every(v=>/^\d{17,20}$/.test(v))||!url){
  log('config.invalid',{tokenPresent:!!token,guildValid:/^\d{17,20}$/.test(guild),channelValid:/^\d{17,20}$/.test(channel),webhookPresent:!!url})
  throw Error()
 }
 const width=Number(MATH_WIDTH)
 if(![320,360,400,480].includes(width)||!['dark','light','transparent-white','transparent-black'].includes(MATH_BACKGROUND))throw Error()
 const checking=process.argv[2]==='check'
 const client=checking||process.argv[2]==='register'?null:new Client({intents:[GatewayIntentBits.Guilds]})
 const jobs=new Set()
 let stopping=false
 async function shutdown(){
  if(stopping)return
  stopping=true
  log('stopping',{pending:jobs.size})
  await Promise.allSettled(jobs)
  await client.destroy()
  if(rendererLoaded)await (await import('./src/renderer.js')).closeBrowser()
  process.exit(0)
 }
 let rendererLoaded=false
 const setReady=client?manage(()=>shutdown().catch(()=>process.exit(1))):null
 if(client)keepRestWarm(client.rest,log)
 const webhook=hook(url,client?(endpoint,init)=>webhookRequest(client.rest,endpoint,init):fetch)
 await timed(log,'verify',()=>webhook.verify(guild,channel,log))
 if(!client){
  const rest=new REST().setToken(token)
  const app=await rest.get('/applications/@me')
  if(checking){
   const target=await rest.get(Routes.channel(channel))
   const valid=target.guild_id===guild&&target.type===0
   log('config.check',{gatewayMode:!app.interactions_endpoint_url,ordinaryGuildChannel:valid})
   if(!valid||app.interactions_endpoint_url)throw Error()
   const {attachment}=await import('./src/attachment.js')
   try{await timed(log,'localRender',()=>attachment('$x$',width,MATH_BACKGROUND))}
   finally{await (await import('./src/renderer.js')).closeBrowser()}
   console.log('已验证 Bot 登录凭据、频道、Webhook 和本地渲染。未发布消息。')
   return
  }
  for(const body of commands)await rest.post(Routes.applicationGuildCommands(app.id,guild),{body})
  console.log('测试服务器命令已注册。')
  return
 }
 const handle=makeHandler({guild,channel,render:async s=>{
   const {attachment}=await import('./src/attachment.js')
   rendererLoaded=true
   return attachment(s,width,MATH_BACKGROUND)
  },
  verify:trace=>webhook.verify(guild,channel,trace),send:webhook.send})
 const pending=new Map()
 let sequence=0
 client.on(Events.Raw,packet=>{
  if(packet.t!=='INTERACTION_CREATE')return
  const {id,type}=packet.d
  const seq=++sequence
  pending.set(id,{seq,received:performance.now()})
  setTimeout(()=>{if(pending.delete(id))log('interaction.unhandled',{seq})},3000).unref()
  log('INTERACTION_CREATE',{seq,type})
 })
 client.on(Events.InteractionCreate,i=>{
  if(stopping)return
  const {seq,received}=pending.get(i.id)??{seq:++sequence,received:performance.now()}
  pending.delete(i.id)
  const trace=(event,fields)=>log(event,{seq,sinceReceiveMs:Math.round(performance.now()-received),...fields})
  trace('InteractionCreate',{type:i.type,command:commands.find(c=>c.name===i.commandName)?.name})
  const job=handle(i,trace).catch(error=>trace('interaction.failed',safeError(error)))
  jobs.add(job)
  job.finally(()=>jobs.delete(job))
 })
 client.on(Events.ClientReady,()=>setReady(true))
 client.on(Events.ShardDisconnect,()=>setReady(false))
 client.on(Events.ShardReconnecting,()=>setReady(false))
 client.on(Events.ShardResume,()=>setReady(true))
 client.on(Events.ClientReady,()=>log('ready',{guildCached:client.guilds.cache.has(guild),channelCached:client.channels.cache.has(channel)}))
 client.on(Events.ShardDisconnect,(event,shard)=>log('disconnect',{shard,code:event.code}))
 client.on(Events.ShardReconnecting,shard=>log('reconnecting',{shard}))
 client.on(Events.ShardResume,shard=>log('resume',{shard}))
 client.on(Events.ShardError,error=>log('shard.error',safeError(error)))
 client.on(Events.Error,error=>log('client.error',safeError(error)))
 client.rest.on('response',(request,response)=>{
  if(request.path?.startsWith('/interactions/'))log('callback',{status:response.status})
 })
 setInterval(()=>log('gateway',{ready:client.isReady(),status:client.ws.status,pingMs:client.ws.ping,
  heartbeatAgeMs:client.ws.shards.map(s=>s.lastPingTimestamp?Date.now()-s.lastPingTimestamp:null)}),45000).unref()
 await timed(log,'login',()=>client.login(token))
}
main().catch(error=>{log('startup.failed',safeError(error));process.exit(1)})
