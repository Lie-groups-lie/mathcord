export function hook(url,request=fetch){
 if(!/^https:\/\/discord\.com\/api\/(?:v10\/)?webhooks\/\d+\/[\w.-]+$/.test(url))throw Error('Invalid webhook')
 const endpoint=url.replace('/api/webhooks/', '/api/v10/webhooks/')
 async function call(path='',options={}){
  const response=await request(endpoint+path,{...options,redirect:'error',signal:AbortSignal.timeout(12000)})
  if(!response.ok)throw Error('Webhook failed')
  return response.json()
 }
 return {
  async verify(guild,channel){
   const info=await call()
   if(info.guild_id!==guild||info.channel_id!==channel||info.type!==1)throw Error('Wrong webhook')
  },
  async send({id,author,png}){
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
   const result=await call(id?'/messages/'+id:'?wait=true',{method:id?'PATCH':'POST',body:form})
   if(!result.id||(id&&result.id!==id))throw Error('Missing ID')
   return result.id
  }
 }
}
