import {ModalBuilder,LabelBuilder,TextInputBuilder,TextInputStyle,MessageFlags,PermissionFlagsBits} from 'discord.js'

export const commands=[
 {type:1,name:'m',description:'用 Markdown 和 LaTeX 发送一条数学消息'},
 {type:3,name:'Edit Math'},
 {type:3,name:'Forget Math Source'}
]

export function makeHandler({guild,channel,render,send}){
 const records=new Map(),forms=new Map(),busy=new Set()
 function purge(){
  for(const map of [records,forms]){
   for(const [key,value] of map)if(value.expires<=Date.now()&&!busy.has(key))map.delete(key)
  }
 }
 setInterval(purge,60000).unref()
 return async function handle(i){
  if(i.user.bot)return
  const submit=i.isModalSubmit()
  if(submit?!i.customId.startsWith('math:'):!commands.some(c=>c.name===i.commandName))return
  const privateReply=content=>i.reply({content,flags:MessageFlags.Ephemeral,allowedMentions:{parse:[]}})
  if(i.guildId!==guild||i.channelId!==channel||!i.inCachedGuild())return privateReply('仅限指定测试频道。')
  if(!i.memberPermissions?.has(PermissionFlagsBits.SendMessages|PermissionFlagsBits.AttachFiles)||i.member.isCommunicationDisabled())return privateReply("需要发言和上传附件权限。")
  purge()
  const user=i.user.id
  if(!submit){
   const id=i.commandName==='m'?undefined:i.targetId
   const record=records.get(id)
   if(i.commandName!=='m'&&record?.user!==user)return privateReply('仅作者可操作，或源码已经过期。')
   if(id&&busy.has(id))return privateReply('正在更新，请稍后重试。')
   if(i.commandName==='Forget Math Source'){
    records.delete(id)
    return privateReply('已清除本地源码，频道图片保留。')
   }
   const key='math:'+i.id
   const input=new TextInputBuilder().setCustomId('source').setStyle(TextInputStyle.Paragraph)
    .setRequired(true).setMaxLength(4000).setPlaceholder('令 $u(x,t)=f(x-ct)$ …')
   if(record)input.setValue(record.source)
   const modal=new ModalBuilder().setCustomId(key).setTitle(id?'编辑数学消息':'发送数学消息')
    .addLabelComponents(new LabelBuilder().setLabel('Markdown + LaTeX')
     .setDescription('整条消息将以图片发布。源码在内存保留最多 24 小时。').setTextInputComponent(input))
   forms.set(key,{user,id,version:record?.version,expires:Date.now()+600000})
   return i.showModal(modal)
  }
  const form=forms.get(i.customId)
  if(!form||form.user!==user)return privateReply('表单过期或已提交，请重新打开。')
  forms.delete(i.customId)
  const {id,version}=form
  const current=records.get(id)
  if(id&&(current?.user!==user||current.version!==version))return privateReply('消息已更改或过期，请重新打开。')
  const source=i.fields.getTextInputValue('source')
  if(!source.trim()||source.length>4000)return privateReply('请填写有效正文。')
  const key=id||i.id
  if(busy.size>=2||busy.has(key))return privateReply('正在处理其他请求，请稍后重新提交。')
  busy.add(key)
  try{
   await i.deferReply({flags:MessageFlags.Ephemeral})
   let image
   try{image=await render(source)}
   catch{
    return i.editReply({content:'排版失败，请检查公式或拆分长消息。原文见附件。',files:[{attachment:Buffer.from(source),name:'source.txt'}]})
   }
   let messageId
   try{messageId=await send({id,author:i.member,png:image.png})}
   catch{return i.editReply({content:'未确认发布结果，请先查看频道，避免重复提交。',files:[{attachment:Buffer.from(source),name:'source.txt'}]})}
   records.set(messageId,{user,source,version:i.id,expires:Date.now()+86400000})
   await i.deleteReply().catch(()=>{})
  }finally{busy.delete(key)}
 }
}
