const path=require('path'),fs=require('fs')
const root=path.resolve('build/native')
const {capture}=require(path.join(root,'bench/scripts/matte.cjs'))
for(const id of process.argv.slice(2)){
 const dir=path.join(root,id), dest=path.join(dir,'rgba')
 fs.mkdirSync(dest,{recursive:true})
 capture(dir,dest,fs.readFileSync(path.join(dir,'commands.txt'),'utf8'))
 console.log(id)
}
