const names=new Set(['Error','TypeError','RangeError','SyntaxError','TimeoutError','AbortError','DiscordAPIError','HTTPError','ValidationError','AggregateError'])
export function safeError(error){
 const name=error?.name?.split?.('[')[0]
 const code=error?.code??error?.cause?.code
 const frames=[...String(error?.stack??'').matchAll(/[\\/](bot|commands|hook|renderer|attachment|InteractionResponses|InteractionCreate|diagnostics)\.js:(\d+):(\d+)/g)]
 return {
  error:names.has(name)?name:'OtherError',
  code:Number.isSafeInteger(code)||/^(?:EAI_AGAIN|ENOTFOUND|ECONNRESET|ECONNREFUSED|ETIMEDOUT|ENETUNREACH|EHOSTUNREACH|UND_ERR_CONNECT_TIMEOUT|UND_ERR_SOCKET)$/.test(code)?code:undefined,
  status:Number.isInteger(error?.status)?error.status:undefined,
  frames:frames.slice(0,4).map(([,file,line,col])=>file+'.js:'+line+':'+col)
 }
}
export function log(event,fields={}){
 console.log(JSON.stringify({time:new Date().toISOString(),event,...fields}))
}
export async function timed(trace,event,action){
 const start=performance.now()
 const elapsed=()=>Math.round(performance.now()-start)
 trace(event+'.start')
 try{
  const result=await action()
  trace(event+'.ok',{ms:elapsed()})
  return result
 }catch(error){
  trace(event+'.failed',{ms:elapsed(),...safeError(error)})
  throw error
 }
}
