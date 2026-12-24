import assert from 'node:assert/strict'
import {once} from 'node:events'
import {existsSync} from 'node:fs'
import {chromium} from 'playwright'
import {createSetup} from './wizard/server.js'

const app='111111111111111111',guild='222222222222222222',channel='333333333333333333'
const token='mock-bot-token-never-printed',secret='mock-webhook-never-printed'
const webhook={id:'444444444444444444',type:1,user:{id:app},name:'Mathcord',guild_id:guild,channel_id:channel,token:secret}
const link='https://discord.com/api/webhooks/'+webhook.id+'/'+secret
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||(existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined)})
async function test(mode){
 let posts=0,saves=0,starts=0,wrong=mode==='manual',joined=false
 let stage=mode==='auto'?'dependencies':'ready'
 const request=async(url,init)=>{
  assert.equal(new URL(url).origin,'https://discord.com')
  const path=new URL(url).pathname.slice('/api/v10'.length)
  if(path.startsWith('/webhooks/')){
   assert.equal(init.headers,undefined)
   return Response.json({...webhook,channel_id:wrong?'555555555555555555':channel})
  }
  assert.equal(init.headers.Authorization,'Bot '+token)
  if(path==='/applications/@me')return Response.json({id:app,name:'Mock Mathcord'})
  if(path==='/users/@me/guilds')return Response.json(joined?[{id:guild,name:'Mock Guild'}]:[])
  const target={id:channel,guild_id:guild,type:0,name:'math'}
  if(path==='/guilds/'+guild+'/channels')return Response.json([target,{...target,type:2,name:'voice'}])
  if(path==='/channels/'+channel)return Response.json(target)
  if(path==='/channels/'+channel+'/webhooks'){
   if(mode==='manual')return Response.json({},{status:403})
   if(init.method==='POST'){posts++;return Response.json(webhook)}
   return Response.json(mode==='reuse'?[webhook]:[])
  }
  throw Error('Unexpected request')
 }
 const {server,link:address}=createSetup({request,preparation:()=>stage,save:data=>{
  assert.deepEqual(data,{token,guild,channel,url:link})
  saves++
 },finish:async()=>++starts>1})
 server.listen(0,'127.0.0.1')
 await once(server,'listening')
 const url=new URL(address())
 const page=await browser.newPage({viewport:{width:900,height:900}})
 page.setDefaultTimeout(5000)
 const blocked=[]
 await page.route('**/*',route=>{
  if(new URL(route.request().url()).origin===url.origin)return route.continue()
  blocked.push(true)
  return route.abort()
 })
 try{
  const raw=(path,body,origin=url.origin,key=url.hash.slice(1))=>fetch(url.origin+path,{method:'POST',
   headers:{origin,'x-setup-key':key,'Content-Type':'application/json'},body:JSON.stringify(body)})
  assert.equal((await raw('/guilds',{},'https://example.org')).status,403)
  assert.equal((await raw('/guilds',{},url.origin,'bad')).status,403)
  await page.goto(url.href)
  if(process.env.SETUP_SCREENSHOT&&mode==='auto')await page.screenshot({path:process.env.SETUP_SCREENSHOT})
  await page.fill('#token',token)
  await page.click('#verify')
  await page.waitForSelector('#invite')
  assert.equal(await page.inputValue('#token'),'')
  const invite=async()=>new URL(await page.getAttribute('#invite','href'))
  assert.equal((await invite()).searchParams.get('client_id'),app)
  assert.equal((await invite()).searchParams.get('permissions'),'0')
  await page.check('#manage')
  assert.equal((await invite()).searchParams.get('permissions'),'536870912')
  await page.waitForSelector('#install:not([inert])')
  joined=true
  if(mode==='auto'){
   await page.evaluate(()=>document.querySelector('#invite').addEventListener('click',e=>e.preventDefault()))
   await page.click('#invite')
  }else await page.click('#refresh')
  await page.waitForSelector('#channel option[value="'+channel+'"]',{state:'attached'})
  assert.equal(await page.locator('#channel option').count(),2)
  assert.equal(await page.isDisabled('#finish'),true)
  assert.equal((await raw('/finish',{guild,channel:'wrong',manual:false})).status,400)
  await page.selectOption('#channel',channel)
  if(mode==='auto'){
   await page.getByText(/权限已通过/).waitFor()
   assert.equal(await page.isDisabled('#finish'),true)
   assert.equal((await raw('/finish',{guild,channel,manual:false})).status,400)
   stage='ready'
   await page.waitForSelector('#finish:enabled')
  }
  assert.equal(posts+saves+starts,0)
  if(mode==='manual'){
   await page.getByText(/Bot 缺少管理/).waitFor()
   assert.equal(await page.isDisabled('#finish'),true)
   await page.check('#manual')
   await page.fill('#url',link)
   await page.click('#finish')
   await page.getByText(/Webhook 无效/).waitFor()
   assert.equal(saves,0)
   wrong=false
   await page.fill('#url',link)
  }
  await page.click('#finish')
  await page.getByText('重试自检和启动').waitFor()
  await page.click('#finish')
  await page.waitForSelector('#success')
  assert.equal(saves,1)
  assert.equal(posts,mode==='auto'?1:0)
  assert.equal(starts,2)
  assert.equal(server.listening,false)
  assert.equal(blocked.length,0)
  assert.ok(!(await page.content()).includes(token)&&!(await page.content()).includes(secret))
  console.log('Setup OK',mode)
 }finally{
  server.close()
  server.closeAllConnections()
  await page.close()
 }
}
try{for(const mode of ['auto','manual','reuse'])await test(mode)}
finally{await browser.close()}
