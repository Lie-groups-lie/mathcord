import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {setTimeout as wait} from 'node:timers/promises'
const server=spawn(process.execPath,['server.js'],{stdio:['ignore','pipe','inherit']})
try{
 const ready=await Promise.race([
  once(server.stdout,'data').then(([line])=>line.toString().includes('127.0.0.1:5173')),
  once(server,'exit').then(()=>false),
  wait(30000,false,{ref:false})
 ])
 if(!ready)throw Error('Cannot start Playground. Check Chromium and port 5173.')
 const test=spawn(process.execPath,['test.js'],{stdio:'inherit'})
 const [code]=await once(test,'exit')
 process.exitCode=code??1
}finally{
 if(server.exitCode===null)server.kill()
}
