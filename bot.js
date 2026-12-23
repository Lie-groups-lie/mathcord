import {Client,Events,GatewayIntentBits,REST,Routes} from 'discord.js'
import {makeHandler,commands} from './src/commands.js'
import {hook} from './src/hook.js'

async function main(){
 const {DISCORD_TOKEN:token,DISCORD_GUILD_ID:guild,DISCORD_CHANNEL_ID:channel,
  DISCORD_WEBHOOK_URL:url,MATH_WIDTH='360',MATH_BACKGROUND='dark'}=process.env
 if(!token||![guild,channel].every(v=>/^\d{17,20}$/.test(v))||!url)throw Error()
 const width=Number(MATH_WIDTH)
 if(![320,360,400,480].includes(width)||!['dark','light','transparent-white','transparent-black'].includes(MATH_BACKGROUND))throw Error()
 const webhook=hook(url)
 await webhook.verify(guild,channel)
 if(process.argv[2]==='register'){
  const rest=new REST().setToken(token)
  const app=await rest.get('/applications/@me')
  for(const body of commands)await rest.post(Routes.applicationGuildCommands(app.id,guild),{body})
  console.log('测试服务器命令已注册。')
  return
 }
 const {attachment}=await import('./src/attachment.js')
 const client=new Client({intents:[GatewayIntentBits.Guilds]})
 const handle=makeHandler({guild,channel,render:s=>attachment(s,width,MATH_BACKGROUND),
  send:async data=>{
   await webhook.verify(guild,channel)
   return webhook.send(data)
  }})
 client.on(Events.InteractionCreate,i=>handle(i).catch(()=>console.error('交互失败。')))
 client.once(Events.ClientReady,()=>console.log('Mathcord 已就绪。'))
 client.on(Events.Error,()=>console.error('Gateway 连接异常。'))
 await client.login(token)
}
main().catch(()=>{console.error('启动失败，请检查 .env、Webhook 所属频道、网络及 Chromium。');process.exit(1)})
