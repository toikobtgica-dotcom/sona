'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const model = require('./campus.js');
const base = require('./model.js');
const {student,newStudent,host,review} = model.actors;
function mutate(state, actor, action) {return model.apply(state,{...action, version:state.version},actor);}
const find = (v,id) => v.events.find(e=>e.id===id);
const draft ={
  type:'create-event', title:'Thực hành thư viện', category:'learning', place:'Phòng 3', organizer:'Ban học tập',
  start:'08:30', end:'09:45', date:model.shift(model.today(),2), capacity:1, description:'Thực hành tìm sách.',
  agenda:'Giới thiệu theo nhóm\nTìm sách', proof:'Ảnh Phiếu tìm sách.',
};
test('catalog reveals activities, bookmarks and plans with conflict checking',()=>{
  let s=model.createSeed();
  assert.equal(model.view(s,student).events.length,7);
  const before=find(model.view(s,student),'WS05');
  assert.deepEqual(before.conflicts,['CV sẵn sàng ứng tuyển']);
  assert.throws(()=>mutate(s,student,{type:'register',id:'SV04',eventId:'WS05'}),/trùng lịch/);
  s=mutate(s,student,{type:'bookmark',eventId:'WS05'});
  assert.equal(find(model.view(s,student),'WS05').saved,true);
  assert.equal(find(model.view(s,newStudent),'WS05').saved,false);
  s=mutate(s,student,{type:'register',id:'SV04',eventId:'WS05',allowOverlap:true});
  assert.equal(find(model.view(s,student),'WS05').joined,true);
  assert.equal(find(model.view(s,student),'WS05').seats,before.seats-1);
  assert.equal(model.view(s,student,'WS01').records[0].status,'returned');
  s=mutate(s,student,{type:'withdraw',id:'SV04',eventId:'WS05'});
  assert.equal(find(model.view(s,student),'WS05').seats,before.seats);
  s=mutate(s,student,{type:'goal',goal:5});
  assert.equal(model.view(s,student).prefs.goal,5);
  assert.equal(model.view(s,newStudent).prefs.goal,4);
});
test('draft permission, publication, running capacity and closing registration',()=>{
  let s=model.createSeed();
  assert.throws(()=>mutate(s,student,draft),/ban tổ chức/);
  assert.throws(()=>mutate(s,host,{...draft,end:'08:00'}),/sau giờ/);
  s=mutate(s,host,draft);
  assert.equal(find(model.view(s,host),'WS08').state,'draft');
  assert.equal(find(model.view(s,student),'WS08'),undefined);
  assert.throws(()=>mutate(s,student,{type:'register',id:'SV04',eventId:'WS08'}),/chưa khả dụng/);
  s=mutate(s,host,{type:'publish-event',eventId:'WS08'});
  assert.equal(find(model.view(s,student),'WS08').state,'open');
  s=mutate(s,newStudent,{type:'register',id:'SV13',eventId:'WS08'});
  assert.throws(()=>mutate(s,student,{type:'register',id:'SV04',eventId:'WS08'}),/hết chỗ/);
  s=mutate(s,host,{type:'registration',open:false,eventId:'WS08'});
  assert.equal(find(model.view(s,student),'WS08').state,'closed');
  assert.equal(model.view(s,host,'WS08').records[0].id,'SV13');
});
test('old drafts and evidence survive migration, CSV stays scoped, ICS stores local time as UTC',()=>{
  const old=base.createSeed();
  const changed=base.apply(old,{type:'evidence',id:'SV04',ref:'MC04-v3',version:0},student);
  const migrated=model.normalize(changed);
  assert.equal(migrated.schema,2);
  assert.equal(migrated.version,1);
  assert.equal(model.view(migrated,student,'WS01').records[0].ref,'MC04-v3');
  const done=mutate(migrated,review,{type:'review',value:'approve',id:'SV04',eventId:'WS01'});
  assert.equal(find(model.view(done,student),'WS01').myStatus,'ready');
  assert.match(model.csv(model.view(done,review,'WS01')),/WS01.*SV04.*MC04-v3/);
  assert.doesNotMatch(model.csv(model.view(done,review,'WS07')),/MC04-v3|WS01/);
  const e=find(model.view(done,student),'WS03');
  const ical=model.ics([e],new Date('2026-11-30T10:00:00Z'));
  assert.match(ical,/BEGIN:VCALENDAR/);
  assert.match(ical,new RegExp('DTSTART:'+e.date.replaceAll('-','')+'T070000Z'));
  for(const line of ical.split('\r\n'))assert.ok(Buffer.byteLength(line)<=75);
});

test('batch attendance is atomic and only admits pending registrants',()=>{
  const state=model.createSeed();
  assert.throws(()=>mutate(state,student,{type:'batch-attendance',ids:['SV04'],eventId:'WS03'}),/không thể/);
  assert.throws(()=>mutate(state,host,{type:'batch-attendance',ids:['SV02','SV13'],eventId:'WS03'}),/đang chờ/);
  assert.equal(model.view(state,host,'WS03').event.counts.present,0);
  const next=mutate(state,host,{type:'batch-attendance',ids:['SV02','SV04','SV04'],eventId:'WS03'});
  assert.equal(model.view(next,host,'WS03').event.counts.present,2);
  assert.equal(next.version,state.version+1);
});
