(function(root) {
'use strict';
root.createSonaOpsController=function({model,opsUi,main,sheet,read,fresh,save,openSheet,inlineError,notify,download}) {
  let stream=null;
  let frameTimer=0;
  let scannerVersion=0;

  function stopScanner() {
    scannerVersion++;
    clearTimeout(frameTimer);
    for(const track of stream?.getTracks()||[])track.stop();
    stream=null;
    const video=sheet.querySelector('#qr-video');
    if(video){
      video.srcObject=null;
      video.hidden=true;
    }
  }
  function scannerMessage(form,message,error=false) {
    const status=form.querySelector('#scanner-status');
    const problem=form.querySelector('.form-error');
    status.hidden=error;
    status.textContent=error?'':message;
    problem.hidden=!error;
    problem.textContent=error?message:'';
  }
  function collectCode(form,payload) {
    stopScanner();
    try {
      const input=form.querySelector('#qr-code-input');
      input.value=model.parseQr(payload,read().event.id);
      scannerMessage(form,'Đã điền mã. Bấm Xác nhận có mặt để hoàn tất.');
      input.focus({preventScroll:true});
    } catch(error) {
      scannerMessage(form,error.message,true);
    }
  }
  function decode(canvas,source,width,height,maxEdge) {
    if(!width||!height)return '';
    const scale=Math.min(1,maxEdge/Math.max(width,height));
    canvas.width=Math.max(1,Math.round(width*scale));
    canvas.height=Math.max(1,Math.round(height*scale));
    const ctx=canvas.getContext('2d',{willReadFrequently:true});
    ctx.drawImage(source,0,0,canvas.width,canvas.height);
    return root.jsQR(ctx.getImageData(0,0,canvas.width,canvas.height).data,canvas.width,canvas.height,
      {inversionAttempts:'dontInvert'})?.data||'';
  }
  async function scanImage(input) {
    const file=input.files[0];
    const form=input.form;
    if(!file)return;
    if(file.size>10*1024*1024){scannerMessage(form,'Chọn ảnh QR nhỏ hơn 10 MB.',true);return;}
    stopScanner();
    input.value='';
    const request=scannerVersion;
    let bitmap;
    try {
      bitmap=await createImageBitmap(file);
      if(!form.isConnected||!sheet.open||request!==scannerVersion)return;
      const code=decode(document.createElement('canvas'),bitmap,bitmap.width,bitmap.height,1600);
      if(!code){scannerMessage(form,'Không đọc được mã. Thử ảnh rõ hơn hoặc nhập mã hiển thị.',true);return;}
      collectCode(form,code);
    } catch {
      if(form.isConnected&&sheet.open&&request===scannerVersion)scannerMessage(form,'Không mở được ảnh. Hãy thử một tệp PNG hoặc JPEG.',true);
    } finally {
      bitmap?.close();
    }
  }
  async function startCamera(control) {
    const form=control.closest('form');
    if(!navigator.mediaDevices?.getUserMedia){
      scannerMessage(form,'Camera chưa khả dụng ở đây. Bạn có thể đọc ảnh QR hoặc nhập mã.',true);
      return;
    }
    stopScanner();
    const request=scannerVersion;
    control.disabled=true;
    scannerMessage(form,'Đang yêu cầu mở camera…');
    try {
      const next=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false});
      if(!form.isConnected||!sheet.open||request!==scannerVersion) {
        for(const track of next.getTracks())track.stop();
        return;
      }
      stream=next;
      const video=form.querySelector('#qr-video');
      video.hidden=false;
      video.srcObject=stream;
      await video.play();
      if(!form.isConnected||!sheet.open||request!==scannerVersion)return;
      scannerMessage(form,'Hướng camera vào mã QR của ban tổ chức.');
      const canvas=document.createElement('canvas');
      function scan() {
        if(!form.isConnected||!sheet.open||request!==scannerVersion)return;
        try {
          const code=video.readyState>=2?decode(canvas,video,video.videoWidth,video.videoHeight,700):'';
          if(code){collectCode(form,code);return;}
          frameTimer=setTimeout(scan,250);
        } catch {
          stopScanner();
          scannerMessage(form,'Không đọc được hình từ camera. Bạn có thể đọc ảnh QR hoặc nhập mã.',true);
        }
      }
      scan();
    } catch {
      if(!form.isConnected||!sheet.open||request!==scannerVersion)return;
      stopScanner();
      scannerMessage(form,'Không mở được camera. Kiểm tra quyền hoặc dùng ảnh QR hay nhập mã.',true);
    } finally {
      control.disabled=false;
    }
  }
  function position() {
    return new Promise((resolve,reject)=>{
      const messages={1:'Bạn chưa cấp quyền vị trí. Hãy bật quyền và thử lại, hoặc nhờ ban tổ chức đối chiếu.',
        2:'Thiết bị chưa xác định được vị trí. Hãy bật định vị và thử lại.',
        3:'Chờ vị trí quá lâu. Hãy ra khu vực thoáng và thử lại.'};
      if(!navigator.geolocation){reject(Error('Trình duyệt chưa hỗ trợ định vị ở đây. Hãy nhờ ban tổ chức đối chiếu.'));return;}
      navigator.geolocation.getCurrentPosition(({coords})=>resolve({
        latitude:coords.latitude,longitude:coords.longitude,accuracy:coords.accuracy,
      }),error=>reject(Error(messages[error.code]||messages[2])),{enableHighAccuracy:true,maximumAge:0,timeout:12000});
    });
  }
  async function usePosition(control) {
    const center=control.dataset.action==='capture-center';
    const scope=center?control.form||control.closest('form'):main.querySelector('.ops-workspace');
    const original=read();
    control.disabled=true;
    const actionLabel=control.querySelector('span:last-child');
    const priorText=actionLabel?.textContent;
    if(actionLabel)actionLabel.textContent='Đang xác định vị trí…';
    try {
      const point=await position();
      if(read()?.event.id!==original.event.id||read()?.actor.id!==original.actor.id)return;
      if(center&&!scope.isConnected||!center&&!main.querySelector('.ops-workspace'))return;
      if(center) {
        scope.elements.gpsLat.value=point.latitude.toFixed(6);
        scope.elements.gpsLng.value=point.longitude.toFixed(6);
        scope.querySelector('.form-error').hidden=true;
        notify('Đã điền tọa độ tâm vùng.');
      } else {
        control.disabled=false;
        await sendGps(control,point);
      }
    } catch(error) {
      if(control.isConnected)inlineError(scope,error.message);
    } finally {
      control.disabled=false;
      if(actionLabel)actionLabel.textContent=priorText;
    }
  }
  async function sendGps(control,position) {
    const current=read();
    await save({type:'self-attendance',id:current.actor.id,step:control.dataset.id,position},
      control.dataset.id==='in'?'Đã ghi mốc đầu buổi. Nhớ xác nhận cuối buổi.':'Đã ghi mốc cuối buổi và xác nhận có mặt.',
      main.querySelector('.ops-workspace'));
  }
  function previewState(form) {
    const preview=form.querySelector('#registration-preview');
    if(!preview.hidden)preview.innerHTML=opsUi.preview(opsUi.questionInput(form));
  }
  function exportOperations(control) {
    control.disabled=true;
    const current=read();
    fresh(current.event.id).then(snapshot=>{
      if(!control.isConnected)return;
      const csv=model.exportRows(snapshot);
      download(new Blob([csv],{type:'text/csv;charset=utf-8'}),'SONA-'+snapshot.event.id+'-dang-ky-diem-danh.csv');
      notify('Đã tải danh sách đăng ký và điểm danh.');
    }).catch(error=>notify(error.message,true)).finally(()=>{control.disabled=false;});
  }
  function click(control) {
    const {action,id}=control.dataset;
    if(['ops-editor','qr-scanner','attendance-exception'].includes(action)){openSheet(action,id);return true;}
    if(action==='qr-camera'){startCamera(control);return true;}
    if(action==='capture-center'||action==='gps-check'){usePosition(control);return true;}
    if(action==='gps-sample-inside'||action==='gps-sample-outside'){
      sendGps(control,{fixture:action==='gps-sample-inside'?'inside':'outside'});return true;
    }
    if(action==='rehearse'){
      save({type:'rehearse',step:id},id==='live'?'Đã chuyển về giờ thực.':'Đã chuyển mốc diễn tập.');
      return true;
    }
    if(action==='download-qr'){
      main.querySelector('#checkin-canvas')?.toBlob(blob=>{if(blob)download(blob,'SONA-'+read().event.id+'-QR.png');},'image/png');
      return true;
    }
    if(action==='export-operations'){exportOperations(control);return true;}
    if(action==='add-question'||action==='remove-question'||action==='preview-registration'){
      const form=control.closest('form');
      const list=form.querySelector('#question-list');
      if(action==='add-question'){
        if(list.children.length>=8){notify('Mỗi biểu mẫu có tối đa tám câu hỏi.',true);return true;}
        list.insertAdjacentHTML('beforeend',opsUi.questionRow(undefined,list.children.length));
        list.lastElementChild.querySelector('[data-question-label]').focus();
      } else if(action==='remove-question'){
        control.closest('[data-question]').remove();
        [...list.querySelectorAll('[data-question-number]')].forEach((label,i)=>{label.textContent='Câu hỏi '+(i+1);});
        form.querySelector('[data-action="add-question"]').focus({preventScroll:true});
      } else {
        const preview=form.querySelector('#registration-preview');
        preview.hidden=!preview.hidden;
        control.querySelector('span:last-child').textContent=preview.hidden?'Xem trước form':'Ẩn bản xem trước';
      }
      previewState(form);
      return true;
    }
    return false;
  }
  function change(target) {
    if(target.id==='qr-image'){scanImage(target);return true;}
    if(target.id==='checkin-method'){
      for(const field of target.form.querySelectorAll('[data-method-fields]')){
        const active=field.dataset.methodFields===target.value;
        field.hidden=!active;
        if(field instanceof HTMLFieldSetElement)field.disabled=!active;
      }
      return true;
    }
    const question=target.closest('[data-question]');
    if(!question)return false;
    if(target.matches('[data-question-type]'))question.querySelector('[data-choice-row]').hidden=target.value!=='select';
    previewState(target.form);
    return true;
  }
  function submit(form,values) {
    const current=read();
    if(form.id==='registration-form'){
      const invalid=form.querySelector(':invalid');
      if(invalid){
        form.querySelector('[aria-invalid="true"]')?.removeAttribute('aria-invalid');
        form.querySelector('[aria-describedby="registration-error"]')?.removeAttribute('aria-describedby');
        const question=current.ops.questions.find(field=>field.id===invalid.name);
        const message=invalid.name==='allowOverlap'?'Hãy xác nhận nếu bạn vẫn muốn đăng ký dù bị trùng lịch.':
          'Hãy trả lời câu hỏi “'+(question?.label||'bắt buộc')+'”.';
        invalid.setAttribute('aria-invalid','true');
        invalid.setAttribute('aria-describedby','registration-error');
        inlineError(form,message);
        invalid.focus();
        return true;
      }
      save({type:'register',id:form.dataset.id,formRevision:current.ops.formRevision,answers:opsUi.formAnswers(form,current.ops.questions),
        allowOverlap:values.has('allowOverlap')},'Đã đăng ký hoạt động.',form);
      return true;
    }
    if(form.id==='ops-config'){
      save({type:'configure-operations',questions:opsUi.questionInput(form),attendance:opsUi.policyInputs(form)},'Đã lưu cấu hình hoạt động.',form);
      return true;
    }
    if(form.id==='qr-form'){
      save({type:'self-attendance',id:current.actor.id,step:'qr',code:values.get('code')},'Đã xác nhận có mặt.',form);
      return true;
    }
    if(form.id==='attendance-exception'){
      save({type:'attendance-exception',id:form.dataset.id,value:values.get('value'),reason:values.get('reason'),
        confirmLoss:values.has('confirmLoss')},'Đã ghi kết quả và lý do ngoại lệ.',form);
      return true;
    }
    return false;
  }
  function signature(data) {
    return [data.ops.code,data.ops.rehearsal,...data.ops.slots.map(slot=>slot.phase)].join('|');
  }
  return {click,change,submit,stopScanner,signature};
};
})(window);
