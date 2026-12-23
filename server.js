import {createServer} from 'node:http'
import {readFile} from 'node:fs'
import {parse,renderImage} from './src/renderer.js'
let busy=0
createServer(async(req,res)=>{
 const reply=(status,data)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(data))}
 if(req.method==='GET'){
 const file=req.url==='/'?'index.html':req.url.slice(1)
 if(!['index.html','app.css','app.js','math.css','cat.svg'].includes(file))return reply(404,{})
 return readFile('public/'+file,(e,data)=>{
 if(e)return reply(404,{})
 res.setHeader('Content-Type',({html:'text/html',js:'text/javascript',css:'text/css',svg:'image/svg+xml'})[file.split('.')[1]])
 res.setHeader('Content-Security-Policy',"default-src 'self'; style-src 'self' 'unsafe-inline'; font-src data:; img-src 'self' data:; frame-ancestors 'none'")
 res.end(data)
 })
 }
 if(!['/preview','/png'].includes(req.url)||req.headers['content-type']!=='application/json')return reply(400,{})
 if(busy>=3)return reply(429,{error:'Busy, retry shortly'})
 busy++
 const start=performance.now()
 try{
 let body=''
 req.setEncoding('utf8')
 for await(const chunk of req){body+=chunk;if(body.length>80000)throw Error()}
 const o=JSON.parse(body)
 if(typeof o.source!=='string'||o.source.length>12000||![360,600,900].includes(o.width)||![1,2,3].includes(o.scale)||![14,16,18,20].includes(o.fontSize))throw Error()
 const result=await parse(o)
 const data=req.url==='/png'?await renderImage(o,result.html):result
 reply(200,{...data,ms:Math.round(performance.now()-start)})
 }catch(e){reply(400,{error:/^(Image too large|Parse timeout|Output too large)/.test(e.message)?e.message:'Render failed. Check length or simplify input.'})}
 finally{busy--}
}).listen(5173,'127.0.0.1',()=>console.log('http://127.0.0.1:5173'))

process.once('SIGTERM',async()=>{
 const {browser}=await import('./src/renderer.js')
 await browser.close()
 process.exit(0)
})
