import {readFileSync} from 'node:fs'
import {dirname,join} from 'node:path'
import {defineConfig} from 'vite'

// Rapier compat ships the same WASM both inline and as a binary. Keep its
// generated bindings, but pass a URL to wasm-bindgen for streaming compilation.
export default defineConfig({
 plugins:[{
  name:'stream-rapier',
  apply:'build',
  transform(code,id){
   if(!id.replaceAll('\\','/').endsWith('/@dimforge/rapier3d-compat/dist/rapier.mjs'))return
   const source=readFileSync(join(dirname(id),'rapier_wasm3d_bg.wasm'))
   const inline='.toByteArray("'+source.toString('base64')+'").buffer'
   const start=code.indexOf(inline)
   if(start<0)this.error('Check Rapier inline WASM format after dependency update')
   const prefix=code.slice(0,start)
   const binding=prefix.match(/module_or_path:([\w$]+)$/)?.[1]
   if(!binding)this.error('Expected Rapier wasm-bindgen module_or_path')
   const ref=this.emitFile({type:'asset',name:'rapier.wasm',source})
   return {code:prefix.slice(0,-binding.length)+'import.meta.ROLLUP_FILE_URL_'+ref+code.slice(start+inline.length),map:null}
  },
  transformIndexHtml(_,ctx){
   const file=Object.values(ctx.bundle??{}).find(a=>a.fileName.endsWith('.wasm'))
   if(file)return [{tag:'link',attrs:{rel:'preload',href:'/'+file.fileName,as:'fetch',type:'application/wasm',crossorigin:'anonymous'},injectTo:'head-prepend'}]
  }
 }]
})
