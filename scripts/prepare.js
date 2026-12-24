import {existsSync} from 'node:fs'
import {spawnSync} from 'node:child_process'

function run(...args){
 const result=spawnSync(process.execPath,args,{stdio:'inherit'})
 if(result.status!==0)process.exit(result.status??1)
}

if(Number(process.versions.node.split('.')[0])<24){
 console.error('Mathcord 需要 Node.js 24 或更高版本。')
 process.exit(1)
}
if(!existsSync('node_modules/playwright/cli.js')){
 console.log('首次运行，正在按锁文件安装依赖…')
 run(process.env.npm_execpath,'ci','--no-fund','--no-audit')
}
if(!existsSync('node_modules/playwright/cli.js')){
 console.error('依赖不完整，请在项目根目录运行 npm ci。')
 process.exit(1)
}
if(process.env.CHROMIUM_PATH){
 if(!existsSync(process.env.CHROMIUM_PATH)){
  console.error('找不到 CHROMIUM_PATH 指定的浏览器。')
  process.exit(1)
 }
}else if(!existsSync('/usr/bin/chromium')){
 process.send?.('chromium')
 process.env.PLAYWRIGHT_SKIP_BROWSER_GC='1'
 run('node_modules/playwright/cli.js','install','chromium','--only-shell')
}
