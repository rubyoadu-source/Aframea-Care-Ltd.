const CFG={TZ:'Europe/London',NAME:'Aframea Care Ltd',ADDR:'11 May Close, Chessington, KT9 2AP · info@aframeacare.co.uk · 07899663193'};
const H=['Reference','Client','Revision','Submitted','Name','Email','Status','Data','PDF','TokenHash','Expires','ReopenBy','ReopenAt','Notes','Nonce','DecidedBy','DecidedAt','FinalPDF'];
const REQUIRED=['fullName','email','telephone','house','street','town','county','postcode','ecName','ecRelation','ecPhone','services','signName','signature'];
const TICKS=['ackPrivacy','ackTerms','ackCancel','instruct','accurate'];
const props=()=>PropertiesService.getScriptProperties();

function doGet(e){
  const p=(e&&e.parameter)||{};
  if(p.page==='admin'){
    if(!isAdmin_())return HtmlService.createHtmlOutput('Access denied. Sign in with the administrator Google account.');
    ensureDb_();
    return HtmlService.createHtmlOutputFromFile('Admin').setTitle('Aframea admin');
  }
  const t=HtmlService.createTemplateFromFile('Index');
  t.token=String(p.edit||'').replace(/[^a-f0-9-]/gi,'');
  return t.evaluate().setTitle('Care Agreement | Aframea Care').addMetaTag('viewport','width=device-width, initial-scale=1');
}
function include(f){return HtmlService.createHtmlOutputFromFile(f).getContent();}

/** Optional manual setup / diagnostic. Safe to run repeatedly. */
function setup(){if(!isAdmin_())throw new Error('Not authorised');const ss=ensureDb_();Logger.log(ss.getUrl());return ss.getUrl();}

function ensureDb_(){
  const lock=LockService.getScriptLock();lock.waitLock(30000);
  try{return db_();}finally{lock.releaseLock();}
}
function db_(){
  const P=props();let id=P.getProperty('CONTRACT_SPREADSHEET_ID'),ss;
  if(id)ss=SpreadsheetApp.openById(id); // never silently replace an existing database
  else{ss=SpreadsheetApp.create('Aframea Care - Agreements');P.setProperty('CONTRACT_SPREADSHEET_ID',ss.getId());}
  [['Agreements',H],['Log',['Time','Actor','Action','Reference','Note']]].forEach(([n,h])=>{
    if(!ss.getSheetByName(n)){const s=ss.insertSheet(n);s.appendRow(h);s.setFrozenRows(1);}
  });
  if(!P.getProperty('FOLDER_ID'))P.setProperty('FOLDER_ID',DriveApp.createFolder('Aframea Care - Agreement PDFs').getId());
  return ss;
}
function sheet_(){return db_().getSheetByName('Agreements');}
function rows_(s){return s.getDataRange().getValues().slice(1).map((v,i)=>{const o={row:i+2};H.forEach((h,j)=>o[h]=v[j]);return o;});}
function set_(s,row,k,v){s.getRange(row,H.indexOf(k)+1).setValue(safe_(v));}
function safe_(v){return typeof v==='string'&&/^[=+\-@]/.test(v)?"'"+v:v;}
function log_(a,ref,note){db_().getSheetByName('Log').appendRow([new Date(),Session.getActiveUser().getEmail()||'client',a,ref,safe_(note||'')]);}
function hash_(t){return Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,t));}
function byToken_(s,t){
  const r=t&&rows_(s).find(r=>r.TokenHash===hash_(t));
  if(!r||r.Status!=='Reopened for editing'||new Date(r.Expires)<new Date())throw new Error('This editing link is invalid or has expired. Please contact Aframea Care.');
  return r;
}
function getForEdit(token){return JSON.parse(byToken_(sheet_(),token).Data);}

function clean_(p){
  const d={};
  Object.keys(p||{}).slice(0,80).forEach(k=>d[k]=typeof p[k]==='boolean'?p[k]:String(p[k]).trim().slice(0,1500));
  const miss=REQUIRED.filter(k=>!d[k]).concat(TICKS.filter(k=>d[k]!==true));
  if(miss.length)throw new Error('Please complete: '+miss.join(', '));
  if(!/^\S+@\S+\.\S+$/.test(d.email))throw new Error('Please enter a valid email address.');
  if(!/^[A-Z]{1,2}\d[A-Z\d]? ?\d[A-Z]{2}$/i.test(d.postcode))throw new Error('Please enter a valid UK postcode.');
  if([d.telephone,d.ecPhone].some(n=>n.replace(/\D/g,'').length<10))throw new Error('Please enter full telephone numbers.');
  if(JSON.stringify(d).length>45000)throw new Error('The answers are too long. Please shorten them.');
  return d;
}

function submitContract(payload,token,nonce){
  const d=clean_(payload);let ref,row;
  const lock=LockService.getScriptLock();lock.waitLock(30000);
  try{
    const s=sheet_(),all=rows_(s);
    const dup=all.find(r=>r.Nonce===nonce);
    if(dup)return{ok:true,reference:dup.Reference};
    const prev=token?byToken_(s,token):null;
    let client,rev=0;
    if(prev){client=Number(prev.Client);rev=Number(prev.Revision)+1;}
    else client=all.reduce((m,r)=>Math.max(m,Number(r.Client)),0)+1;
    if(client>99999||rev>99)throw new Error('Reference limit reached. Please contact Aframea Care.');
    const now=new Date();
    ref=['ACL',Utilities.formatDate(now,CFG.TZ,'yyMMdd'),('0000'+client).slice(-5),('0'+rev).slice(-2)].join('-');
    s.appendRow([ref,client,rev,now,d.fullName,d.email,prev?'Resubmitted':'Submitted',JSON.stringify(d),'','','','','','',String(nonce),'','',''].map(safe_));
    row=s.getLastRow();
    if(prev){set_(s,prev.row,'TokenHash','');set_(s,prev.row,'Status',String(prev.Notes).includes('[accepted]')?'Accepted':'Superseded');}
    log_(prev?'Resubmitted':'Submitted',ref);
    SpreadsheetApp.flush();
  }finally{lock.releaseLock();}
  let emailed=false;
  try{
    const pdf=pdf_(ref,d,new Date(),'Received. NOT yet accepted by Aframea Care Ltd.');
    set_(sheet_(),row,'PDF',save_(pdf));
    MailApp.sendEmail(d.email,'We received your agreement '+ref,'Thank you. Your reference is '+ref+'. A copy is attached. Receipt does not mean Aframea Care Ltd has accepted the agreement.',{attachments:[pdf],name:CFG.NAME});
    emailed=true;
    MailApp.sendEmail(Session.getEffectiveUser().getEmail(),'New submission '+ref,'Please review it in the admin page.');
  }catch(e){log_('PDF/email failed',ref,e.message);}
  return{ok:true,reference:ref,emailed:emailed};
}

function esc_(v){return String(v).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));}
function pdf_(ref,d,when,status){
  const rows=Object.keys(d).map(k=>'<tr><td>'+esc_(k.replace(/([A-Z])/g,' $1'))+'</td><td>'+esc_(d[k]===true?'Ticked':d[k]===false?'Not ticked':d[k])+'</td></tr>').join('');
  const terms=include('Terms').replace(/<\/?details[^>]*>/g,'').replace(/<(\/?)summary>/g,'<$1h3>');
  const html='<body style="font:11px Arial">'+include('Logo')+'<h1>'+CFG.NAME+'</h1><p>'+CFG.ADDR+'</p><h2>'+ref+'</h2><p>Revision '+ref.slice(-2)+' · '+Utilities.formatDate(when,CFG.TZ,'d MMMM yyyy HH:mm')+'</p><p><b>'+esc_(status)+'</b></p><h2>Part A – Client information</h2><table border="1" cellpadding="4" style="border-collapse:collapse;width:100%">'+rows+'</table><h2>Part B – Appendices</h2>'+terms+'</body>';
  return Utilities.newBlob(html,'text/html').getAs('application/pdf').setName(ref+'.pdf');
}
function save_(blob){return DriveApp.getFolderById(props().getProperty('FOLDER_ID')).createFile(blob).getId();}

function isAdmin_(){
  const me=Session.getActiveUser().getEmail().toLowerCase();
  const list=[Session.getEffectiveUser().getEmail()].concat((props().getProperty('ADMIN_EMAILS')||'').split(',')).map(x=>x.trim().toLowerCase());
  return !!me&&list.indexOf(me)>=0;
}
function adminList(q){
  if(!isAdmin_())throw new Error('Not authorised');
  q=String(q||'').toLowerCase();
  return rows_(sheet_()).filter(r=>[r.Reference,r.Name,r.Email,('0000'+r.Client).slice(-5)].join(' ').toLowerCase().includes(q)).reverse().map(r=>({
    ref:r.Reference,name:r.Name,email:r.Email,status:r.Status,notes:r.Notes,
    submitted:Utilities.formatDate(new Date(r.Submitted),CFG.TZ,'d/M/yy HH:mm'),
    decided:r.DecidedAt?r.DecidedBy+' '+Utilities.formatDate(new Date(r.DecidedAt),CFG.TZ,'d/M/yy HH:mm'):'',
    pdf:(r.FinalPDF||r.PDF)?'https://drive.google.com/file/d/'+(r.FinalPDF||r.PDF)+'/view':''}));
}
function adminAct(ref,action,note){
  if(!isAdmin_())throw new Error('Not authorised');
  const lock=LockService.getScriptLock();lock.waitLock(30000);
  try{
    const s=sheet_(),all=rows_(s),r=all.find(x=>x.Reference===ref);
    if(!r)throw new Error('Not found');
    const latest=!all.some(x=>x.Client===r.Client&&Number(x.Revision)>Number(r.Revision));
    if(action!=='note'&&!latest)throw new Error('Only the latest revision can be actioned.');
    const who=Session.getActiveUser().getEmail(),now=new Date(),d=JSON.parse(r.Data);
    let notes=String(r.Notes)+(note?' | '+note:'');
    if(action==='approve'){
      if(!['Submitted','Resubmitted'].includes(r.Status))throw new Error('This version is not awaiting review.');
      const pdf=pdf_(ref,d,new Date(r.Submitted),'Accepted on behalf of Aframea Care Ltd by '+who+' on '+Utilities.formatDate(now,CFG.TZ,'d MMMM yyyy HH:mm'));
      set_(s,r.row,'FinalPDF',save_(pdf));
      set_(s,r.row,'Status','Accepted');set_(s,r.row,'DecidedBy',who);set_(s,r.row,'DecidedAt',now);
      notes+=' [accepted]';
      all.filter(x=>x.Client===r.Client&&x.row!==r.row&&x.Status==='Accepted').forEach(x=>set_(s,x.row,'Status','Superseded'));
      MailApp.sendEmail(d.email,'Agreement accepted '+ref,'Your accepted copy is attached.',{attachments:[pdf],name:CFG.NAME});
    }else if(action==='reject'){set_(s,r.row,'Status','Rejected');set_(s,r.row,'TokenHash','');set_(s,r.row,'DecidedBy',who);set_(s,r.row,'DecidedAt',now);}
    else if(action==='request'){set_(s,r.row,'Status','Revision requested');MailApp.sendEmail(d.email,'Corrections needed '+ref,note||'Please contact us about corrections.');}
    else if(action==='reopen'){
      const t=Utilities.getUuid();
      set_(s,r.row,'TokenHash',hash_(t));set_(s,r.row,'Expires',new Date(now.getTime()+7*864e5));
      set_(s,r.row,'ReopenBy',who);set_(s,r.row,'ReopenAt',now);set_(s,r.row,'Status','Reopened for editing');
      MailApp.sendEmail(d.email,'Edit your agreement '+ref,'This private link expires in 7 days:\n'+ScriptApp.getService().getUrl()+'?edit='+t);
    }else if(action!=='note')throw new Error('Unknown action');
    set_(s,r.row,'Notes',notes);log_(action,ref,note);
  }finally{lock.releaseLock();}
}
