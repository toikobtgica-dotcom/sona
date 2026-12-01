'use strict';

const types={
  html:'text/html; charset=utf-8',
  css:'text/css; charset=utf-8',
  js:'text/javascript; charset=utf-8',
  webp:'image/webp',
};

const files=[
  'index.html','style.css','access.css','portal.css','operations.css','institute.css',
  'model.js','campus.js','portal.js','institute-ui.js','operations.js','operations-ui.js',
  'operations-controller.js','store.js','app.js','vendor/qrcode.js','vendor/jsQR.js',
  'assets/workshop.webp','assets/campus.webp','assets/community.webp','assets/career.webp',
];

const staticFiles=new Map(files.map(file=>['/'+file,[file,types[file.split('.').at(-1)]]]));
staticFiles.set('/',staticFiles.get('/index.html'));
module.exports=staticFiles;
