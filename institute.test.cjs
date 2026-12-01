'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {createInstitute,localDay}=require('./institute.cjs');
const model=require('./operations.js');
const {student,newStudent,host,review,supervisor}=model.actors;
const date='2026-12-01';
const now='2026-12-01T03:20:00Z';
const classId='AV01',period='1-2';
function setup(run) {
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'sona-institute-test-'));
  const file=path.join(dir,'institute.json');
  const campus=model.createSeed();
  const service=createInstitute(file,{now:()=>now,campusView:(actor,id)=>model.view(campus,actor,id)});
  const act=(actor,action)=>service.run(actor,{version:service.view(actor).version,...action});
  try {run(service,act);} finally {
    if(fs.existsSync(file))fs.unlinkSync(file);
    fs.rmdirSync(dir);
  }
}
function roster(overrides={}) {
  return ['SV01','SV03','SV04','SV13'].map(student=>({student,status:'present',...(overrides[student]||{})}));
}
const session=(type,rows)=>({type,classId,date,period,rows});
const late=roster({SV04:{status:'late',minutes:9}});
const sampleCase={type:'create-case',classId,student:'SV04',date,rule:'uniform',details:'Có ghi nhận theo biên bản mẫu.',evidence:'BB-01'};
test('class roster supports draft, completion, own student view, and supervised corrections',()=>setup((api,act)=>{
  assert.equal(localDay('2026-11-30T23:00:00Z'),date);
  assert.throws(()=>api.view(host),{status:403});
  assert.throws(()=>api.run(student,{...session('close-session',late),version:0}),{status:403});
  assert.throws(()=>act(supervisor,session('close-session',roster({SV01:{status:'unmarked'}}))),/tất cả sinh viên/);
  assert.throws(()=>act(supervisor,session('save-session',roster({SV04:{status:'late'}}))),/phút đi trễ/);
  assert.throws(()=>act(supervisor,session('save-session',roster({SV13:{status:'excused'}}))),/Ghi chú/);
  assert.throws(()=>act(supervisor,session('save-session',late.slice(1))),/Danh sách điểm danh/);
  let next=act(supervisor,session('save-session',late)).view;
  assert.equal(next.sessions[0].closed,false);
  assert.equal(api.view(student).attendance.length,0);
  assert.throws(()=>act(supervisor,{...session('close-session',late),version:0}),{status:409});
  next=act(supervisor,session('close-session',late)).view;
  const entry=next.sessions[0];
  assert.equal(entry.closed,true);
  assert.equal(api.view(student).attendance[0].minutes,9);
  assert.equal(api.view(student).score.total,86);
  assert.equal(api.view(newStudent).attendance[0].status,'present');
  assert.equal(api.view(student).sessions,undefined);
  assert.throws(()=>act(supervisor,session('save-session',late)),/đã chốt/);
  assert.throws(()=>act(supervisor,{type:'reopen-session',id:entry.id,reason:'Mẫu'}),{status:403});
  assert.equal(act(review,{type:'reopen-session',id:entry.id,reason:'So lại sổ lớp'}).view.sessions[0].closed,false);
}));
test('deductions require a second role, record their basis, block duplicates and support refund',()=>setup((api,act)=>{
  const sessionId=act(supervisor,session('close-session',late)).view.sessions[0].id;
  assert.throws(()=>act(supervisor,{...sampleCase,evidence:''}),/Căn cứ/);
  const linked={...sampleCase,rule:'late',attendanceId:sessionId};
  assert.throws(()=>act(supervisor,{...linked,student:'SV13'}),/Căn cứ điểm danh/);
  const item=act(supervisor,linked).view.cases[0];
  assert.equal(api.view(student).score.total,86);
  assert.throws(()=>act(supervisor,linked),/Đã có phiếu/);
  assert.throws(()=>act(supervisor,{type:'decide-case',id:item.id,decision:'approved',reason:'Đã kiểm tra'}),{status:403});
  act(review,{type:'decide-case',id:item.id,decision:'approved',reason:'Đã kiểm tra sổ lớp'});
  assert.equal(api.view(student).score.total,85);
  assert.equal(api.view(newStudent).score.items.length,0);
  assert.throws(()=>act(newStudent,{type:'object-case',id:item.id,reason:'Ví dụ'}),{status:404});
  assert.throws(()=>act(review,{type:'reopen-session',id:sessionId,reason:'Ví dụ'}),/Hoàn điểm/);
  act(student,{type:'object-case',id:item.id,reason:'Kiểm tra lại giờ vào lớp.'});
  act(review,{type:'resolve-case',id:item.id,decision:'reverse',reason:'Cập nhật giờ ghi nhận.'});
  const result=api.view(student).score;
  assert.equal(result.total,86);
  assert.equal(result.items[0].status,'reversed');
  assert.equal(result.items[0].log.length,5);
  const reopening=act(review,{type:'reopen-session',id:sessionId,reason:'Điều chỉnh theo giờ đã đối chiếu'});
  assert.equal(reopening.view.sessions[0].closed,false);
}));
test('archive keeps exact workbooks, names by local export date, notes scope and respects role',()=>setup((api,act)=>{
  act(supervisor,session('close-session',late));
  const first=act(supervisor,{type:'create-archive',kind:'attendance',classId});
  const a=api.getArchive(supervisor,first.archiveId);
  assert.equal(a.name,'DiemDanhLop_01-12-2026.xlsx');
  assert.equal(a.bytes.readUInt32LE(0),0x04034b50);
  assert.equal(first.view.archives[0].payload,undefined);
  assert.throws(()=>act(supervisor,{type:'create-archive',kind:'attendance',classId,from:'2026-12-01',to:'2026-11-30'}),/Ngày bắt đầu/);
  assert.throws(()=>api.getArchive(student,first.archiveId),{status:403});
  assert.throws(()=>act(supervisor,{type:'create-archive',kind:'campus',eventId:'WS01'}),{status:403});
  const campus=act(review,{type:'create-archive',kind:'campus',eventId:'WS01'});
  assert.equal(api.getArchive(review,campus.archiveId).name,'HoSoHoatDong_01-12-2026.xlsx');
  assert.throws(()=>api.getArchive(supervisor,campus.archiveId),{status:403});
  assert.ok(api.view(supervisor).archives.every(item=>item.kind!=='campus'));
  act(supervisor,sampleCase);
  const second=act(supervisor,{type:'create-archive',kind:'attendance',classId});
  assert.equal(api.getArchive(supervisor,second.archiveId).name,'DiemDanhLop_01-12-2026_02.xlsx');
  assert.deepEqual(api.getArchive(review,first.archiveId).bytes,a.bytes);
}));

test('student numbers are persistent and unique while existing roster snapshots stay intact',()=>setup((api,act)=>{
  act(supervisor,session('save-session',late));
  const request={type:'create-student',name:'Lê Minh Hà',intakeRef:'TN-998',classId,base:''};
  assert.throws(()=>api.run(student,{...request,version:1}),{status:403});
  const first=act(supervisor,request);
  assert.equal(first.studentId,'SV000014');
  assert.equal(first.view.scores.find(row=>row.id===first.studentId).total,null);
  assert.throws(()=>act(review,{...request,intakeRef:'tn-998'}),{status:409});
  const next=act(review,{...request,intakeRef:'TN-999',base:82});
  assert.equal(next.studentId,'SV000015');
  const rosterView=next.view.classes.find(item=>item.id===classId);
  assert.equal(rosterView.students.length,6);
  assert.ok(rosterView.students.includes(next.studentId));
  assert.equal(act(supervisor,session('close-session',late)).view.sessions[0].rows.length,4);
  assert.throws(()=>act(supervisor,{...session('close-session',late),period:'3-4'}),/Danh sách điểm danh/);
  const secondRows=[...late,{student:first.studentId,status:'present'},{student:next.studentId,status:'present'}];
  const saved=act(supervisor,{...session('close-session',secondRows),period:'3-4'}).view.sessions.find(item=>item.period==='3-4');
  assert.equal(saved.rows.length,6);
}));
