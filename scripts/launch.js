import {spawn} from 'node:child_process'
import {existsSync,readFileSync,writeFileSync,mkdirSync,unlinkSync} from 'node:fs'
import {parseEnv} from 'node:util'
import {once} from 'node:events'
import {instance} from '../src/instance.js'
import {createSetup} from './wizard/server.js'

const marker='.mathcord/setup-pending'
const fields=['DISCORD_TOKEN','DISCORD_GUILD_ID','DISCORD_CHANNEL_ID','DISCORD_WEBHOOK_URL']
const read=()=>existsSync('.env')?readFileSync('.env','utf8'):null
async function run(...args){
 const child=spawn(process.execPath,args,{stdio:'inherit'})
 return (await once(child,'exit'))[0]===0
}
async function finish(){
 if(instance())return run('scripts/control.js','status')
 if(existsSync(marker)){
  console.log('1/3  检查频道、Webhook 和本机渲染…')
  if(!await run('--env-file=.env','bot.js','check'))return false
  console.log('2/3  注册 Discord 命令…')
  if(!await run('--env-file=.env','bot.js','register'))return false
  unlinkSync(marker)
  console.log('3/3  启动 Bot…')
 }
 return run('scripts/control.js','up')
}
async function main(){
 if(instance())return run('scripts/control.js','status')
 if(Number(process.versions.node.split('.')[0])<24)throw Error()
 const initial=read()
 const config=parseEnv(initial??'')
 const complete=fields.every(k=>config[k])
 if(fields.some(k=>process.env[k]&&process.env[k]!==config[k])){
  console.error('系统中有不同的 Discord 配置，请先检查环境变量。未做更改。')
  return false
 }
 if(!complete&&initial!==null&&initial.replaceAll('\r\n','\n').trim()!==readFileSync('.env.example','utf8').replaceAll('\r\n','\n').trim()){
  console.error('已有部分自定义 .env，向导不会覆盖。请按 BOT.md 手动补齐并运行 npm run connect，或先备份并移走 .env。')
  return false
 }
 if(complete){
  if(!existsSync('node_modules/playwright/cli.js')&&!await run('scripts/prepare.js'))return false
  return finish()
 }
 let stage='dependencies'
 const {server,link}=createSetup({
  preparation:()=>stage,
  save({token,guild,channel,url}){
   if(instance()||initial!==read())throw Error()
   mkdirSync('.mathcord',{recursive:true,mode:0o700})
   writeFileSync(marker,'pending',{mode:0o600})
   const data=[token,guild,channel,url]
   const text=fields.map((key,i)=>key+'='+data[i]).join('\n')+'\nMATH_WIDTH=360\nMATH_BACKGROUND=dark\n'
   writeFileSync('.env',text,{flag:initial===null?'wx':'w',mode:0o600})
  },finish
 })
 server.listen(0,'127.0.0.1')
 await once(server,'listening')
 const installer=spawn(process.execPath,['scripts/prepare.js'],{stdio:['ignore','inherit','inherit','ipc']})
 installer.on('message',step=>{if(step==='chromium')stage=step})
 installer.on('error',()=>{stage='failed'})
 installer.on('close',code=>{stage=code===0?'ready':'failed'})
 const url=link()
 console.log('仅在自己的电脑打开以下一次性链接。请勿分享。设置完成后网页服务自动关闭。\n'+url)
 if(process.platform==='win32')spawn('explorer.exe',[url],{stdio:'ignore',windowsHide:true}).on('error',()=>console.log('请手动打开上方链接。')).unref()
 const timer=setTimeout(()=>server.close(),20*60*1000).unref()
 await once(server,'close')
 clearTimeout(timer)
 return true
}
main().then(ok=>{if(!ok)process.exitCode=1}).catch(()=>{
 console.error('无法启动。请检查 Node.js 24、网络和本目录写权限。')
 process.exitCode=1
})
