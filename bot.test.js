import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {makeHandler,commands} from './src/commands.js'
import {hook} from './src/hook.js'
import {safeError} from './src/diagnostics.js'
import {createServer} from 'node:http'
import {once} from 'node:events'
import {REST,Routes} from 'discord.js'
import {keepRestWarm,webhookRequest} from './src/rest.js'
import {attachment} from './src/attachment.js'
import {closeBrowser} from './src/renderer.js'
const calls=[]
const webhook=hook('https://discord.com/api/webhooks/123/mock',async(url,options)=>{
 if(!options.body)return Response.json({guild_id:'1',channel_id:'2',type:1})
 const {body,method}=options
 const data=JSON.parse(body.get('payload_json'))
 assert.deepEqual(data.allowed_mentions.parse,[])
 assert.equal(body.get('files[0]').type,'image/png')
 calls.push({method,url,data})
 return Response.json({id:'55'})
})
try{
 const server=createServer((req,res)=>{
  req.resume()
  res.writeHead(200,{'content-type':'application/json'}).end('{}')
 })
 server.listen(0,'127.0.0.1')
 await once(server,'listening')
 const rest=new REST({api:'http://127.0.0.1:'+server.address().port})
 const connections=[]
 server.on('connection',socket=>connections.push(socket))
 const close=keepRestWarm(rest,()=>{})
 try{
  await rest.get(Routes.gateway(),{auth:false})
  // Allow the completed response's socket to return to the idle pool.
  await new Promise(resolve=>setTimeout(resolve,50))
  await rest.post(Routes.interactionCallback('123','mock'),{auth:false,body:{type:9}})
  const local='http://127.0.0.1:'+server.address().port
  await (await webhookRequest(rest,local,{})).json()
  const body=new FormData()
  body.set('files[0]',new Blob(['mock']),'math.png')
  await (await webhookRequest(rest,local,{method:'POST',body})).json()
  assert.equal(connections.length,1)
 }finally{
  await close()
  server.close()
 }
 await webhook.verify('1','2')
 await assert.rejects(webhook.verify('1','3'))
 const handle=makeHandler({guild:'1',channel:'2',render:attachment,verify:()=>webhook.verify('1','2'),send:webhook.send})
 let seq=0
 const interaction=(extra={})=>({
  id:String(++seq),user:{id:'alice'},guildId:'1',channelId:'2',options:{getString:()=>null},
  memberPermissions:{has:()=>true},member:{isCommunicationDisabled:()=>false,displayName:'Alice',displayAvatarURL:()=> 'https://cdn.discordapp.com/avatar.png'},
  inCachedGuild:()=>true,isModalSubmit:()=>false,showModal:m=>m.toJSON(),
  reply:r=>r.content,editReply:r=>r.content,deferReply:async()=>{},deleteReply:async()=>{},...extra
 })
 const open=(commandName='m',extra={})=>handle(interaction({commandName,targetId:'55',...extra}))
 const submit=(modal,source)=>handle(interaction({customId:modal.custom_id,isModalSubmit:()=>true,fields:{getTextInputValue:()=>source}}))
 assert.match(await open('m',{channelId:'3'}),/指定/)
 assert.match(await open('m',{memberPermissions:null}),/权限/)
 assert.match(await open('m',{member:{}}),/权限/)
 assert.match(await open('m',{member:{isCommunicationDisabled:()=>true}}),/权限/)
 assert.match(await open('m',{inCachedGuild:()=>false}),/指定/)
 for(const code of [10062,40060,50035]){
  const events=[]
  const failure=Object.assign(Error('private-source'),{name:'DiscordAPIError['+code+']',code,status:400,url:'private-url'})
  await assert.rejects(handle(interaction({commandName:'m',showModal(){throw failure}}),
   (event,data)=>events.push({event,data})),e=>e===failure)
  assert.equal(events.at(-1).event,'showModal.failed')
  assert.equal(events.at(-1).data.code,code)
  assert.doesNotMatch(JSON.stringify(events),/private-/)
 }
 const broken=hook('https://discord.com/api/webhooks/123/mock',async()=>Response.json({code:50035,message:'private-source'},{status:400}))
 await assert.rejects(broken.verify('1','2'),error=>safeError(error).status===400&&safeError(error).code===50035)
 const modal=await open()
 assert.equal(modal.components[0].type,18)
 assert.equal(modal.components[0].component.type,4)
 assert.equal(modal.components[0].component.custom_id,'source')
 const source='设 $x>0$，则 $x^2>0$。'
 await submit(modal,source)
 assert.equal(calls.length,1)
 assert.equal(calls[0].method,'POST')
 assert.equal(calls[0].data.username,'Alice')
 assert.match(await submit(modal,source),/已提交/)
 assert.match(await open('Edit Math',{user:{id:'bob'}}),/作者/)
 const edit=await open('Edit Math'),stale=await open('Edit Math')
 assert.equal(edit.components[0].component.value,source)
 await submit(edit,'$$x^2+1>0$$')
 assert.equal(calls[1].method,'PATCH')
 assert.ok(calls[1].url.endsWith('/messages/55'))
 assert.match(await submit(stale,source),/更改/)
 assert.match(await submit(await open(),'$bad'),/排版失败/)
 await open('Forget Math Source')
 assert.match(await open('Edit Math'),/过期/)
 assert.equal(calls.length,2)
 const option=commands.find(c=>c.name==='m').options[0]
 assert.equal(option.name,'text')
 assert.equal(option.required,false)
 assert.equal(option.max_length,4000)
 const direct=text=>interaction({commandName:'m',options:{getString:name=>name==='text'?text:null},
  showModal:()=>assert.fail('Unexpected modal')})
 const events=[]
 await handle(direct(source),event=>events.push(event))
 assert.equal(calls.length,3)
 assert.equal(calls[2].method,'POST')
 assert.equal((await open('Edit Math')).components[0].component.value,source)
 assert.deepEqual(events.filter(e=>/^(deferReply|verify|render|publish)\./.test(e)).slice(0,4),
  ['deferReply.start','deferReply.ok','render.start','verify.start'])
 assert.match(await handle(direct('  ')),/有效/)
 assert.match(await handle(direct('x'.repeat(4001))),/有效/)
 assert.match(await handle(direct('$bad')),/排版失败/)
 const blocked=makeHandler({guild:'1',channel:'2',render:async()=>({png:Buffer.alloc(1)}),
  verify:()=>webhook.verify('1','3'),send:webhook.send})
 assert.match(await blocked(direct(source)),/未发布/)
 assert.equal(calls.length,3)
 for(const [name,s] of [['short',source],['chat',String.raw`令 $u(x,t)=f(\xi)$，其中 $\xi=x-ct$。

代入 KdV 方程，得到

$$-cf'+6ff'+f'''=0.$$`]]){
  const {png,width,height}=await attachment(s)
  assert.equal(width,png.readUInt32BE(16))
  assert.equal(height,png.readUInt32BE(20))
  if(name==='short')assert.ok(width<360&&height<40)
  if(name==='chat')assert.ok(height<100,'Unexpected extra line')
  writeFileSync('samples/bot-'+name+'.png',png)
  console.log(name,width,height,png.length)
 }
 console.log('Mock interaction and real renderer checks passed')
}finally{await closeBrowser()}
