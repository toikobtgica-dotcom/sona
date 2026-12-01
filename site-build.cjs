'use strict';
const fs=require('node:fs');
const path=require('node:path');
const staticFiles=require('./site-assets.cjs');

const root=__dirname;
const dist=path.join(root,'dist');
const read=file=>fs.readFileSync(path.join(root,file),'utf8');
const modules=['model.js','campus.js','operations.js','application.cjs','xlsx.cjs','institute.cjs'];
const imports=`import * as nodeCrypto from 'node:crypto';
import * as nodeZlib from 'node:zlib';
import {Buffer} from 'node:buffer';
`;
const moduleFactories=modules.map(name=>JSON.stringify('./'+name)+':(module,exports,require)=>{\n'+read(name)+'\n}').join(',\n');
const loader=`const factories={\n${moduleFactories}\n};
const loaded=new Map([['node:crypto',{...nodeCrypto,webcrypto:globalThis.crypto}],['node:zlib',nodeZlib]]);
function loadModule(name){
  if(loaded.has(name))return loaded.get(name);
  if(!Object.hasOwn(factories,name))throw new Error('Unbundled module: '+name);
  const module={exports:{}};
  factories[name](module,module.exports,loadModule);
  loaded.set(name,module.exports);
  return module.exports;
}
`;
const assetFiles=Object.fromEntries([...staticFiles].filter(([url])=>url!=='/').map(([url,[name,mediaType]])=>{
  const body=name==='index.html'?Buffer.from(read(name).replace('<body>','<body data-showcase data-public-showcase>')):
    fs.readFileSync(path.join(root,name));
  return [url,{mediaType,content:body.toString('base64')}];
}));

fs.mkdirSync(path.join(dist,'server'),{recursive:true});
fs.writeFileSync(path.join(dist,'server','index.js'),imports+loader+'const assets='+JSON.stringify(assetFiles)+';\n'+read('worker/demo.mjs'));
const manifest=path.join(root,'.openai','hosting.json');
if(fs.existsSync(manifest)){
  fs.mkdirSync(path.join(dist,'.openai'),{recursive:true});
  fs.copyFileSync(manifest,path.join(dist,'.openai','hosting.json'));
  fs.cpSync(path.join(root,'drizzle'),path.join(dist,'.openai','drizzle'),{recursive:true});
}
console.log('Đã dựng bản demo HTTPS tại dist/server/index.js.');
