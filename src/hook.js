export function hook(url,request=fetch){
 if(!/^https:\/\/discord\.com\/api\/(?:v10\/)?webhooks\/\d+\/[\w.-]+$/.test(url))throw Error('Invalid webhook')
 const endpoint=url.replace('/api/webhooks/', '/api/v10/webhooks/')
 async function call(path='',options={},trace=()=>{}){
  const response=await request(endpoint+path,{...options,redirect:'error',signal:AbortSignal.timeout(12000)})
  trace('webhook',{method:options.method??'GET',status:response.status})
  if(!response.ok){
   const body=await response.json().catch(()=>null)
   throw Object.assign(Error('Webhook failed'),{status:response.status,code:body?.code})
  }
  return response.json()
 }
 return {
  async location(){
   const info=await call()
   if(info.type!==1||![info.guild_id,info.channel_id].every(id=>/^\d{17,20}$/.test(id)))throw Error('Invalid channel')
   return {guild:info.guild_id,channel:info.channel_id}
  },
  async verify(guild,channel,trace){
   const info=await call('',{},trace)
   if(info.guild_id!==guild||info.channel_id!==channel||info.type!==1)throw Error('Wrong webhook')
  },
  async send({id,author,png},trace){
   const form=new FormData()
   const payload={
    allowed_mentions:{parse:[],replied_user:false},
    attachments:[{id:0,filename:'math.png'}]
   }
   if(!id){
    payload.username=author.displayName
    payload.avatar_url=author.displayAvatarURL({size:128,extension:'png'})
   }
   form.set('payload_json',JSON.stringify(payload))
   form.set('files[0]',new Blob([png],{type:'image/png'}),'math.png')
   const result=await call(id?'/messages/'+id:'?wait=true',{method:id?'PATCH':'POST',body:form},trace)
   if(!result.id||(id&&result.id!==id))throw Error('Missing ID')
   return result.id
  }
 }
}
