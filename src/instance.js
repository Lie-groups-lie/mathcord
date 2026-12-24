import {readFileSync,writeFileSync,existsSync,unlinkSync,mkdirSync} from 'node:fs'
import {randomUUID} from 'node:crypto'

const file='.mathcord/instance.json'
export function instance(){
 if(!existsSync(file))return null
 const state=JSON.parse(readFileSync(file,'utf8'))
 if(!Number.isSafeInteger(state.pid)||state.pid<=0||!/^[a-f0-9-]{36}$/.test(state.id))throw Error('Invalid state')
 try{process.kill(state.pid,0)}
 catch(error){if(error.code==='ESRCH')return null;throw error}
 return {...state,ready:existsSync('.mathcord/'+state.id+'.ready')}
}
export function requestStop(state){
 writeFileSync('.mathcord/'+state.id+'.stop','',{mode:0o600})
}
export function manage(onStop){
 mkdirSync('.mathcord',{recursive:true,mode:0o700})
 if(existsSync(file)){
  if(instance())throw Error('Already running')
  unlinkSync(file)
 }
 const id=randomUUID(),base='.mathcord/'+id
 writeFileSync(file,JSON.stringify({pid:process.pid,id}),{flag:'wx',mode:0o600})
 const remove=path=>{if(existsSync(path))unlinkSync(path)}
 process.once('exit',()=>{
  remove(base+'.ready')
  remove(base+'.stop')
  if(existsSync(file)&&JSON.parse(readFileSync(file,'utf8')).id===id)remove(file)
 })
 const timer=setInterval(()=>{
  if(existsSync(base+'.stop')){
   clearInterval(timer)
   onStop()
  }
 },1000).unref()
 return ready=>ready?writeFileSync(base+'.ready',''):remove(base+'.ready')
}
