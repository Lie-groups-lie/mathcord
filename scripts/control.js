import {spawn} from 'node:child_process'
import {openSync,closeSync,existsSync,copyFileSync,chmodSync,constants} from 'node:fs'
import {setTimeout as wait} from 'node:timers/promises'
import {instance,requestStop} from '../src/instance.js'

const [action,app]=process.argv.slice(2)
async function main(){
 if(action==='setup'){
  if(!existsSync('.env')){
   copyFileSync('.env.example','.env',constants.COPYFILE_EXCL)
   chmodSync('.env',0o600)
   console.log('已创建 .env。请在本机编辑，不要上传或分享。')
  }else console.log('已保留现有 .env。')
  if(app){
   if(!/^\d{17,20}$/.test(app))throw Error()
   const query=new URLSearchParams({client_id:app,scope:'bot applications.commands',permissions:'0',integration_type:'0'})
   console.log('服务器安装链接（不申请额外权限）\nhttps://discord.com/oauth2/authorize?'+query)
  }
  console.log('填好 .env 后运行 npm run connect，自动安装依赖、自检、注册命令并启动。详见 BOT.md。')
  return
 }
 const current=instance()
 const status=state=>console.log(!state?'本目录的 Bot 未运行。':'PID '+state.pid+(state.ready?' · 已就绪':' · 启动或重连中'))
 if(action==='status')return status(current)
 if(action==='down'){
  if(!current)return status(null)
  requestStop(current)
  for(let i=0;i<100;i++){
   await wait(300)
   if(instance()?.id!==current.id)return console.log('原实例已停止。')
  }
  console.error('仍在等待退出，请查看 mathcord.log。')
  process.exitCode=1
  return
 }
 if(action!=='up')throw Error()
 if(current)return status(current)
 const out=openSync('mathcord.log','a',0o600)
 const err=openSync('mathcord-error.log','a',0o600)
 const child=spawn(process.execPath,['--env-file-if-exists=.env','bot.js'],{
  detached:true,windowsHide:true,stdio:['ignore',out,err]
 })
 closeSync(out)
 closeSync(err)
 child.unref()
 for(let i=0;i<120;i++){
  await wait(300)
  const state=instance()
  if(state?.ready)return status(state)
  if(child.exitCode!==null||child.signalCode)break
 }
 console.error('尚未确认就绪。请运行 npm run status 并检查 mathcord.log。')
 process.exitCode=1
}
main().catch(()=>{console.error('操作失败，请核对目录写权限、实例状态或应用 ID。');process.exitCode=1})
