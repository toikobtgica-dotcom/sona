'use strict';
const {deflateRawSync}=require('node:zlib');
const xml='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const ss='http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const pkg='http://schemas.openxmlformats.org/package/2006/relationships';
const rel='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const esc=value=>String(value??'').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g,'')
  .replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
const table=Array.from({length:256},(_,byte)=>{
  for(let i=0;i<8;i++)byte=(byte>>>1)^((byte&1)?0xedb88320:0);
  return byte>>>0;
});
function crc32(buffer) {
  let c=0xffffffff;
  for(const byte of buffer)c=(c>>>8)^table[(c^byte)&255];
  return (c^0xffffffff)>>>0;
}
function zip(entries) {
  const content=[],directory=[];
  let offset=0;
  for(const [name,xmlPart] of entries) {
    const label=Buffer.from(name), raw=Buffer.from(xmlPart,'utf8'), packed=deflateRawSync(raw);
    const crc=crc32(raw);
    const local=Buffer.alloc(30),entry=Buffer.alloc(46);
    local.writeUInt32LE(0x04034b50,0);
    local.writeUInt16LE(20,4);
    local.writeUInt16LE(8,8);
    local.writeUInt16LE(33,12);
    local.writeUInt32LE(crc,14);
    local.writeUInt32LE(packed.length,18);
    local.writeUInt32LE(raw.length,22);
    local.writeUInt16LE(label.length,26);
    entry.writeUInt32LE(0x02014b50,0);
    entry.writeUInt16LE(20,4);
    local.copy(entry,6,4,28);
    entry.writeUInt32LE(offset,42);
    content.push(local,label,packed);
    directory.push(entry,label);
    offset+=local.length+label.length+packed.length;
  }
  const end=Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50,0);
  end.writeUInt16LE(entries.length,8);
  end.writeUInt16LE(entries.length,10);
  end.writeUInt32LE(directory.reduce((n,buffer)=>n+buffer.length,0),12);
  end.writeUInt32LE(offset,16);
  return Buffer.concat([...content,...directory,end]);
}
function column(index) {
  let result='';
  for(let n=index+1;n>0;n=Math.floor((n-1)/26))result=String.fromCharCode(65+(n-1)%26)+result;
  return result;
}
function cell(address,value,style) {
  if(value==null||value==='')return '';
  if(value?.date){
    const serial=Date.parse(value.date+'T00:00:00Z')/86400000+25569;
    return '<c r="'+address+'" s="3"><v>'+serial+'</v></c>';
  }
  if(typeof value==='number'&&Number.isFinite(value))return '<c r="'+address+'" s="0"><v>'+value+'</v></c>';
  return '<c r="'+address+'" s="'+style+'" t="inlineStr"><is><t xml:space="preserve">'+esc(value)+'</t></is></c>';
}
function worksheet(sheet) {
  const rows=[[sheet.subtitle],sheet.headers,...sheet.rows];
  const axis=column(sheet.headers.length-1);
  const width=sheet.headers.map((header,i)=>{
    const samples=sheet.rows.map(row=>row[i]?.date||row[i]||'');
    const length=samples.reduce((max,item)=>Math.max(max,String(item).length),header.length);
    return Math.max(12,Math.min(46,length+4));
  });
  const cols=width.map((w,i)=>'<col min="'+(i+1)+'" max="'+(i+1)+'" width="'+w+'" customWidth="1"/>').join('');
  const data=rows.map((row,i)=>'<row r="'+(i+1)+'"'+(i<2?' ht="'+(i===0?22:23)+'" customHeight="1"':'')+'>'+
    row.map((value,j)=>cell(column(j)+(i+1),value,i===0?2:i===1?1:0)).join('')+'</row>').join('');
  return xml+'<worksheet xmlns="'+ss+'"><dimension ref="A1:'+axis+rows.length+'"/>'+
    '<sheetViews><sheetView workbookViewId="0"><pane ySplit="2" topLeftCell="A3" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>'+
    '<sheetFormatPr defaultRowHeight="16"/><cols>'+cols+'</cols><sheetData>'+data+'</sheetData>'+
    '<autoFilter ref="A2:'+axis+rows.length+'"/><mergeCells count="1"><mergeCell ref="A1:'+axis+'1"/></mergeCells></worksheet>';
}
const styles=xml+'<styleSheet xmlns="'+ss+'"><numFmts count="1"><numFmt numFmtId="164" formatCode="dd/mm/yyyy"/></numFmts>'+
  '<fonts count="3"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>'+
  '<font><b/><sz val="12"/><color rgb="FF174735"/><name val="Calibri"/></font></fonts>'+
  '<fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>'+
  '<fill><patternFill patternType="solid"><fgColor rgb="FF1D5444"/><bgColor indexed="64"/></patternFill></fill>'+
  '<fill><patternFill patternType="solid"><fgColor rgb="FFE8F3EB"/><bgColor indexed="64"/></patternFill></fill></fills>'+
  '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>'+
  '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>'+
  '<cellXfs count="4"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>'+
  '<xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/>'+
  '<xf numFmtId="0" fontId="2" fillId="3" borderId="0" xfId="0" applyFont="1" applyFill="1"/>'+
  '<xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs>'+
  '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
function workbook(sheets) {
  const relationships=(kind,target,id)=>'<Relationship Type="'+rel+'/'+kind+'" Target="'+target+'" Id="'+id+'"/>';
  const withHeader=body=>xml+'<Relationships xmlns="'+pkg+'">'+body+'</Relationships>';
  const override=(part,type)=>'<Override PartName="/'+part+'" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.'+type+'+xml"/>';
  const pages=sheets.map((sheet,i)=>({sheet,number:i+1,path:'xl/worksheets/sheet'+(i+1)+'.xml'}));
  const types=xml+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'+
    '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>'+
    override('xl/workbook.xml','sheet.main')+override('xl/styles.xml','styles')+pages.map(page=>override(page.path,'worksheet')).join('')+'</Types>';
  return zip([
    ['[Content_Types].xml',types],
    ['_rels/.rels',withHeader(relationships('officeDocument','xl/workbook.xml','rId1'))],
    ['xl/workbook.xml',xml+'<workbook xmlns="'+ss+'" xmlns:r="'+rel+'"><bookViews><workbookView activeTab="0"/></bookViews><sheets>'+pages.map(({number,sheet})=>
      '<sheet name="'+esc(sheet.name)+'" sheetId="'+number+'" r:id="rId'+number+'"/>').join('')+'</sheets></workbook>'],
    ['xl/_rels/workbook.xml.rels',withHeader(pages.map(({number})=>relationships('worksheet','worksheets/sheet'+number+'.xml','rId'+number)).join('')+
      relationships('styles','styles.xml','rIdStyle'))],
    ['xl/styles.xml',styles],
    ...pages.map(({path,sheet})=>[path,worksheet(sheet)]),
  ]);
}
module.exports={workbook};
