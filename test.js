import {renderMessage} from './src/core.js'
import samples from './src/samples.js'
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {writeFileSync,existsSync} from 'node:fs'
const html=s=>renderMessage(s).html
assert.equal(html('Let $G$ act on $X$ and $x\\in X$.').match(/class="katex"/g).length,3)
assert.equal(html(samples[0]).match(/class="katex-display"/g).length,2)
assert.match(html(String.raw`$$\begin{pmatrix}a&b\\c&d\end{pmatrix}$$`),/mtable/)
assert.doesNotMatch(html('`$x$` \\$5\n\n~~~\n$x$\n~~~'),/katex/)
for(const s of ['$x','$\\badcommand$']){
 assert.ok(renderMessage(s).warnings.length)
 assert.ok(html(s).includes(s))
}
assert.doesNotMatch(html('<script>alert(1)</script> [x](javascript:alert) ![x](https://example.org) $\\href{https://example.org}{x}$ @everyone'),/<script|href=|<img/)
console.log('Parser checks passed')
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||(existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined)})
try{
const p=await b.newPage({viewport:{width:1440,height:960}})
p.on('pageerror',e=>console.error(e.message))
const url='http://127.0.0.1:'+Number(process.argv[2]??5173)
await p.goto(url)
await p.waitForSelector('#download[href]',{timeout:10000})
console.log(await p.locator('#status').innerText())
await p.screenshot({path:'samples/playground.png'})
await p.waitForSelector('#download[href]',{timeout:4000})
await p.getByText('Discord Payload',{exact:true}).click()
assert.ok(await p.locator('#payload').isVisible())
await p.getByText('Raw',{exact:true}).click()
assert.equal(await p.locator('#content').textContent(),samples[0])
for(const width of [360,768,900]){
 await p.setViewportSize({width,height:900})
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
}
const results=[]
for(const [name,index,width,theme,scale,fontSize,transparent=false] of [
 ['kdv',0,600,'Dark',2,16],['algebra',1,360,'Light',3,14],['proof',2,900,'Dark',1,18],['wide',2,360,'Dark',2,16],['clear',0,600,'Light',2,16,true],['light',0,900,'Light',1,20]]){
 const options={width,theme,scale,fontSize,transparent,foreground:'Black'}
 const {png,...metrics}=await (await fetch(url+'/png',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...options,source:samples[index]})})).json()
 const buf=Buffer.from(png,'base64')
 assert.equal(buf.readUInt32BE(16),metrics.width)
 assert.equal(buf.readUInt32BE(20),metrics.height)
 if(name==='wide')assert.ok(metrics.width>width*scale)
 writeFileSync('samples/'+name+'.png',buf)
 results.push({name,options,metrics,bytes:buf.length})
 console.log(name,metrics,buf.length)
}
writeFileSync('samples/results.json',JSON.stringify(results,null,2))
}finally{await b.close()}
