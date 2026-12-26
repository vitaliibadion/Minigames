import fs from 'node:fs'
import {build} from 'esbuild'
const bundle=await build({entryPoints:['game.js'],bundle:true,minify:true,write:false,loader:{'.glb':'binary'}})
fs.writeFileSync('Flight.html',fs.readFileSync('index.html','utf8').replace('/*APP*/',()=>bundle.outputFiles[0].text.replaceAll('</script','<\\/script')))
