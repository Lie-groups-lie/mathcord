import MarkdownIt from 'markdown-it'
import katex from 'katex'
const md=new MarkdownIt({html:false}).disable(['image','link','autolink'])
md.inline.ruler.before('escape','math',(s,silent)=>{
 const start=s.pos
 if(s.src[start]!=='$')return false
 const delim=s.src[start+1]==='$'?'$$':'$'
 let end=start+delim.length
 while(end<s.posMax){
  if(s.src[end]==='\\'){end+=2;continue}
  if(s.src.startsWith(delim,end)|| (delim==='$'&&s.src[end]==='\n'))break
  end++
 }
 if(end>=s.posMax||!s.src.startsWith(delim,end)){
  if(!silent){s.env.warnings.push('Unclosed '+delim);s.pending+=delim}
  s.pos=start+delim.length
  return true
 }
 if(!silent){
  const token=s.push('math','',0)
  token.content=s.src.slice(start+delim.length,end)
  token.markup=delim
 }
 s.pos=end+delim.length
 return true
})
md.renderer.rules.math=(tokens,i,opts,env)=>{
 const {markup,content}=tokens[i]
 try{
  if(++env.count>150||content.length>2500)throw Error('Math limit exceeded')
  return katex.renderToString(content,{output:env.htmlOnly?"html":"htmlAndMathml",displayMode:markup==='$$',trust:false,maxExpand:300,maxSize:10,strict:'error'})
 }catch(e){
  env.warnings.push(e.message.slice(0,160))
  return '<code>'+md.utils.escapeHtml(markup+content+markup)+'</code>'
 }
}
export function renderMessage(source,htmlOnly=false){
 const env={htmlOnly,warnings:[],count:0}
 const html=md.render(source,env)
 if(html.length>2500000)throw Error('Output too large')
 return {html,warnings:env.warnings}
}
