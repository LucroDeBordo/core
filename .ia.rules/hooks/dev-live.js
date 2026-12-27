// MPL-2.0 · LucroDeBordo/core · FT-084
const {execFileSync}=require('node:child_process')
/** Reexecutar testes da biblioteca a cada alteração. */
exports.execute=async function({args,rootDir}){
  if(args.some(arg=>arg!=='--'))throw Error('Uso: npm run dev-live')
  execFileSync(process.execPath,['node_modules/vitest/vitest.mjs','watch'],{cwd:rootDir,stdio:'inherit'})
}
