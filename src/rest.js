import {Agent} from 'undici'
import {Routes} from 'discord.js'
import {safeError} from './diagnostics.js'
import {setImmediate} from 'node:timers/promises'

export async function webhookRequest(rest,url,init){
 // Let the preceding callback or verification release its socket to the pool.
 await setImmediate()
 return fetch(url,{...init,dispatcher:rest.agent})
}

// Reuse login's HTTPS connection for time-sensitive interaction callbacks.
export function keepRestWarm(rest,log){
 const agent=new Agent({keepAliveTimeout:60000,keepAliveMaxTimeout:90000})
 rest.setAgent(agent)
 agent.on('connect',()=>log('rest.connected'))
 agent.on('disconnect',()=>log('rest.disconnected'))
 let lastResponse=performance.now()
 let probing=false
 rest.on('response',()=>{lastResponse=performance.now()})
 const timer=setInterval(async()=>{
  const start=performance.now()
  if(probing||start-lastResponse<20000)return
  probing=true
  try{
   await rest.get(Routes.gateway(),{auth:false})
   log('rest.warm',{ms:Math.round(performance.now()-start)})
  }catch(error){
   log('rest.warm.failed',safeError(error))
  }finally{probing=false}
 },30000)
 timer.unref()
 return async()=>{
  clearInterval(timer)
  await agent.close()
 }
}
