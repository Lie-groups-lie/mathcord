import {readFileSync,writeFileSync} from 'node:fs'
import {parseEnv} from 'node:util'
import {createInterface} from 'node:readline/promises'
import {hook} from '../src/hook.js'

async function configure(){
 const file=readFileSync('.env','utf8')
 const env=parseEnv(file)
 if(env.DISCORD_GUILD_ID&&env.DISCORD_CHANNEL_ID)return
 if(!env.DISCORD_TOKEN||!env.DISCORD_WEBHOOK_URL)throw Error()
 const {guild,channel}=await hook(env.DISCORD_WEBHOOK_URL).location()
 const ids={DISCORD_GUILD_ID:guild,DISCORD_CHANNEL_ID:channel}
 let updated=file
 for(const [key,id] of Object.entries(ids)){
  if(env[key]&&env[key]!==id)throw Error()
  if(!env[key]){
   const line=new RegExp('^'+key+'=[ \\t]*$','m')
   if(!line.test(updated))throw Error()
   updated=updated.replace(line,key+'='+id)
  }
 }
 if(!process.stdin.isTTY)throw Error()
 const rl=createInterface({input:process.stdin,output:process.stdout})
 try{
  const answer=await rl.question('请核对 Discord 目标 https://discord.com/channels/'+guild+'/'+channel+'\n保存这两个 ID 并继续注册命令？[y/N] ')
  if(answer.trim().toLowerCase()!=='y')return process.exitCode=1
 }finally{rl.close()}
 if(readFileSync('.env','utf8')!==file)throw Error()
 writeFileSync('.env',updated)
}
configure().catch(()=>{
 console.error('无法确认目标。请运行 npm run setup，在 .env 填写 Token 和频道 Webhook，或手动核对两项 ID。')
 process.exitCode=1
})
