'use strict';
const model=require('./operations.js');

const sampleRoles=[
  ['student','Theo dõi hồ sơ và điểm rèn luyện'],
  ['newStudent','Khám phá và đăng ký hoạt động'],
  ['host','Tổ chức hoạt động và điểm danh'],
  ['review','Rà soát hồ sơ và duyệt điểm rèn luyện'],
  ['supervisor','Điểm danh lớp và lập phiếu'],
].map(([key,task])=>{
  const {id,name,label,short}=model.actors[key];
  return {id,name,label,short,task};
});

const actionsFor={
  student:new Set(['goal','bookmark','register','withdraw','evidence','self-attendance']),
  host:new Set(['create-event','edit-event','publish-event','registration','attendance','batch-attendance','attendance-exception','configure-operations','rehearse']),
  review:new Set(['event','review','repair','revoke','reset']),
};

function sessionView(actor,features,state,id) {
  if(actor.role==='institute')return {actor,features,version:0,today:model.today(),
    event:{id:'',published:false},events:[],records:[],ops:{method:'manual',slots:[]}};
  return {...model.view(state,actor,id),features};
}

module.exports={sampleRoles,actionsFor,sessionView};
