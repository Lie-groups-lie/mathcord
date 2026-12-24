import {existsSync} from 'node:fs'
import {Worker} from 'node:worker_threads'
import {chromium} from 'playwright'
import {build,stop} from 'esbuild'
await build({entryPoints:['src/ui.js'],bundle:true,outfile:'public/app.js',loader:{'.woff2':'dataurl','.woff':'dataurl','.ttf':'dataurl'},minify:true})
await stop()
let launch,idle,active=0
export async function closeBrowser(){
 clearTimeout(idle)
 const previous=launch
 launch=undefined
 if(previous)await (await previous).close()
}
function getBrowser(){
 if(!launch){
  const pending=chromium.launch({env:Object.fromEntries(Object.entries(process.env).filter(([key])=>!key.startsWith("DISCORD_"))),executablePath:process.env.CHROMIUM_PATH||(existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined)})
  launch=pending
  const reset=()=>{if(launch===pending)launch=undefined}
  pending.then(browser=>browser.once('disconnected',reset),reset)
 }
 return launch
}
export function parse(source){
 return new Promise((resolve,reject)=>{
 const worker=new Worker(new URL('./worker.js',import.meta.url),{env:{},workerData:source,resourceLimits:{maxOldGenerationSizeMb:96}})
 const timer=setTimeout(()=>{worker.terminate();reject(Error('Parse timeout'))},2000)
 worker.on('message',resolve).on('error',reject).on('exit',()=>{clearTimeout(timer);reject(Error('Parser stopped'))})
 })
}
export async function renderImage(options,html){
 clearTimeout(idle)
 active++
 try{return await screenshot(await getBrowser(),options,html)}
 finally{
  if(--active===0)idle=setTimeout(()=>closeBrowser().catch(()=>{}),120000).unref()
 }
}
async function screenshot(browser,{width,fontSize,scale,theme,transparent,compact,foreground},html){
 const page=await browser.newPage({viewport:{width,height:500},deviceScaleFactor:scale})
 const timer=setTimeout(()=>page.close().catch(()=>{}),8000)
 try{
 await page.route('**/*',r=>r.abort())
 await page.setContent('<style>html,body{margin:0;background:transparent!important}article{padding:16px;box-sizing:border-box;display:flow-root}</style><article class="message"></article>')
 for(const path of ['public/app.css','public/math.css'])await page.addStyleTag({path})
 const [w,h]=await page.evaluate(async({html,width,fontSize,theme,transparent,compact,foreground})=>{
 const a=document.querySelector('article')
 a.style.background=transparent?'transparent':theme==='Dark'?'#313338':'#fff'
 a.style.setProperty('--size',fontSize+'px')
 a.style.setProperty('--ink',(transparent?foreground:theme==='Dark'?'White':'Black')==='White'?'#f2f3f5':'#202225')
 if(compact){
  a.classList.add('chat')
  a.style.width='fit-content'
  a.style.maxWidth=width+'px'
  a.style.padding='2px 3px'
 }
 a.innerHTML=html
 void a.offsetHeight
 await document.fonts.ready
 if(compact){
  width=Math.min(width,a.offsetWidth+2)
  a.style.maxWidth='none'
  a.style.width=width+'px'
 }
 for(let i=0;i<3&&a.scrollWidth>width;i++){width=a.scrollWidth+(compact?3:16);a.style.width=width+'px'}
 return [width,a.offsetHeight]
 },{width,fontSize,theme,transparent,compact,foreground,html})
 if(compact&&(w>640||h>680))throw Error("Split message")
 if(w*scale>6000||h*scale>12000||w*h*scale*scale>18000000)throw Error('Image too large. Reduce scale or split message.')
 await page.setViewportSize({width:w,height:h})
 const png=await page.screenshot({clip:{x:0,y:0,width:w,height:h},omitBackground:true})
 return {png:png.toString('base64'),width:w*scale,height:h*scale}
 }finally{clearTimeout(timer);await page.close()}
}
