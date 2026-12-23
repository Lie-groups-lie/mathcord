import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {makeHandler} from './src/commands.js'
import {hook} from './src/hook.js'
import {attachment} from './src/attachment.js'
import {browser} from './src/renderer.js'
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
 await webhook.verify('1','2')
 await assert.rejects(webhook.verify('1','3'))
 const handle=makeHandler({guild:'1',channel:'2',render:attachment,send:webhook.send})
 let seq=0
 const interaction=(extra={})=>({
  id:String(++seq),user:{id:'alice'},guildId:'1',channelId:'2',
  memberPermissions:{has:()=>true},member:{isCommunicationDisabled:()=>false,displayName:'Alice',displayAvatarURL:()=> 'https://cdn.discordapp.com/avatar.png'},
  inCachedGuild:()=>true,isModalSubmit:()=>false,showModal:m=>m.toJSON(),
  reply:r=>r.content,editReply:r=>r.content,deferReply:async()=>{},deleteReply:async()=>{},...extra
 })
 const open=(commandName='m',extra={})=>handle(interaction({commandName,targetId:'55',...extra}))
 const submit=(modal,source)=>handle(interaction({customId:modal.custom_id,isModalSubmit:()=>true,fields:{getTextInputValue:()=>source}}))
 assert.match(await open('m',{channelId:'3'}),/指定/)
 assert.match(await open('m',{memberPermissions:null}),/权限/)
 const modal=await open()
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
}finally{await browser.close()}
