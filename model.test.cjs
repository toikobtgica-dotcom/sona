'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const m=require('./model.js');
const {review,host,student,newStudent}=m.actors;
let state;
function act(who,type,args={}) {
  state=m.apply(state,{type,version:state.version,...args},who);
}
const get=(who,id)=>m.view(state,who).records.find(r=>r.id===id);

test('registration, attendance, return, resubmission, approval and CSV',()=>{
 state=m.createSeed();
 assert.deepEqual(m.handoff(m.view(state,review)).map(i=>i.id),['SV01','SV02','SV10']);
 act(newStudent,'register',{id:'SV13'});
 assert.equal(get(newStudent,'SV13').status,'attendance');
 act(newStudent,'withdraw',{id:'SV13'});
 assert.equal(get(newStudent,'SV13').status,'withdrawn');
 act(newStudent,'register',{id:'SV13'});
 act(host,'attendance',{id:'SV13',value:'present'});
 assert.equal(get(newStudent,'SV13').status,'evidence');
 act(newStudent,'evidence',{id:'SV13',ref:'=5+2'});
 assert.throws(()=>act(review,'review',{id:'SV13',value:'return'}),/Nhập lý do/);
 act(review,'review',{id:'SV13',value:'return',reason:'Bổ sung tên sự kiện'});
 assert.throws(()=>act(newStudent,'evidence',{id:'SV13',ref:'=5+2'}),/mã mới/);
 act(newStudent,'evidence',{id:'SV13',ref:'=5+3'});
 act(review,'review',{id:'SV13',value:'approve'});
 assert.match(m.csv(m.view(state,review)),/"'=5\+3"/);
 assert.doesNotMatch(m.csv(m.view(state,review)),/SV11|SV12/);
 assert.ok(get(newStudent,'SV13').history.some(h=>h.text.includes('Bổ sung tên sự kiện')));
 assert.throws(()=>act(host,'attendance',{id:'SV13',value:'absent'}),/không thể/);
 assert.throws(()=>act(review,'revoke',{id:'SV13'}),/Nhập lý do/);
 act(review,'revoke',{id:'SV13',reason:'Kiểm tra lại minh chứng'});
 assert.equal(get(review,'SV13').status,'review');
 assert.doesNotMatch(m.csv(m.view(state,review)),/SV13/);
});

test('cancel, reopen, stale changes, data repair and role boundaries',()=>{
 state=m.createSeed();
 assert.equal(get(student,'SV05'),undefined);
 assert.equal(get(host,'SV04').ref,'');
 for(const who of [host,student]) assert.throws(()=>m.csv(m.view(state,who)),/đủ điều kiện/);
 assert.throws(()=>act(student,'review',{id:'SV05',value:'approve'}),/không thể/);
 assert.throws(()=>act(student,'evidence',{id:'SV05',ref:'A'}),/không nhận/);
 assert.throws(()=>act(review,'event',{cancelled:true}),/Nhập lý do/);
 act(review,'event',{cancelled:true,reason:'Lịch tổ chức thay đổi'});
 assert.equal(get(student,'SV04').status,'cancelled');
 assert.throws(()=>m.csv(m.view(state,review)),/đủ điều kiện/);
 assert.throws(()=>act(student,'evidence',{id:'SV04',ref:'A'}),/không nhận/);
 assert.throws(()=>m.apply(state,{type:'reset',version:0},review),/vừa thay đổi/);
 act(review,'event',{cancelled:false});
 act(review,'repair',{id:'SV11'});
 act(review,'repair',{id:'SV12'});
 assert.equal(get(review,'SV11').status,'evidence');
 assert.equal(get(review,'SV12').status,'review');
});
test('PDF evidence, validation and controlled access',()=>{
 state=m.createSeed();
 const file={name:'minh-chung.pdf',type:'application/pdf',data:Buffer.from('%PDF-1.7 example').toString('base64')};
 assert.throws(()=>act(student,'evidence',{id:'SV04',file:{...file,data:'YQ=='}}),/định dạng/);
 act(student,'evidence',{id:'SV04',file});
 assert.equal(get(review,'SV04').file.name,file.name);
 assert.equal(get(review,'SV04').file.data,undefined);
 assert.throws(()=>m.evidenceFile(state,newStudent,'SV04'),/không có quyền/);
 assert.throws(()=>m.evidenceFile(state,host,'SV04'),/không có quyền/);
 assert.equal(m.evidenceFile(state,review,'SV04').data,file.data);
 assert.throws(()=>act(host,'attendance',{id:'SV04',value:'absent'}),/nộp lại/);
 act(host,'attendance',{id:'SV04',value:'absent',confirmLoss:true});
 assert.equal(get(review,'SV04').file,null);
});
