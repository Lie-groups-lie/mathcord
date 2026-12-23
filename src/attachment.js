import {parse,renderImage} from './renderer.js'

export async function attachment(source,width=360,background='dark'){
 const {html,warnings}=await parse({source,htmlOnly:true})
 if(warnings.length||!html.trim())throw Error('Invalid math')
 const result=await renderImage({
  compact:true,width,fontSize:16,scale:1,
  theme:background==='light'?'Light':'Dark',
  transparent:background.startsWith('transparent'),
  foreground:background==='transparent-black'?'Black':'White'
 },html)
 return {...result,png:Buffer.from(result.png,'base64')}
}
