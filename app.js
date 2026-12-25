/* SPDX-License-Identifier: MIT */
(function(){
'use strict';
const C=window.SubtitleCore, $=id=>document.getElementById(id);
const key='hindi-reel-subtitles:v1';
let cues=[],videoURL=null,videoDuration=null;
try{
  const saved=JSON.parse(localStorage.getItem(key)||'null');
  if(saved&&Array.isArray(saved.cues)){
    cues=saved.cues.map(c=>({start:Number.isSafeInteger(c.start)?c.start:NaN,end:Number.isSafeInteger(c.end)?c.end:NaN,text:String(c.text||'')}));
    $('script').value=String(saved.script||'');$('total').value=saved.total||30;$('limit').value=saved.limit||34;
  }
}catch(e){console.warn('Draft not restored',e);}
const message=text=>{$('message').textContent=text;};
const save=()=>{try{localStorage.setItem(key,JSON.stringify({cues,script:$('script').value,total:$('total').value,limit:$('limit').value}));}catch{ /* localStorage may be unavailable in private/file browsing */ }};
const video=$('video');
function now(){return Number.isFinite(video.currentTime)?Math.round(video.currentTime*1000):0;}
function updatePreview(){
  const t=now(), c=cues.find(c=>Number.isFinite(c.start)&&Number.isFinite(c.end)&&c.start<=t&&t<c.end);
  $('overlay').textContent=c?c.text:'';
  $('clock').textContent=C.timestamp(Math.min(t,359999999));
}
function issues(){
  const el=$('issues');
  if(!cues.length){el.textContent='अभी कोई कैप्शन नहीं है।';el.className='issues';}
  else{
    const {errors,warnings}=C.validate(cues,videoDuration);
    el.textContent=[...errors.map(e=>'⛔ '+e),...warnings.map(w=>'⚠ '+w)].join('\n')||'✓ टाइमिंग ठीक है।';
    el.className='issues '+(errors.length?'error':warnings.length?'':'good');
  }
  const blocked=!cues.length||C.validate(cues,videoDuration).errors.length>0;
  ['srt','vtt','copy'].forEach(id=>{$(id).disabled=blocked;});
  updatePreview();save();
}
function element(tag,cls,text){const el=document.createElement(tag);if(cls)el.className=cls;if(text!=null)el.textContent=text;return el;}
function makeButton(text,cls,fn,label){let b=element('button',cls,text);b.type='button';if(label)b.setAttribute('aria-label',label);b.addEventListener('click',fn);return b;}
function field(label,input,cls){const l=element('label',cls);l.append(document.createTextNode(label),input);return l;}
function timingInput(c,k,i){
  const el=element('input');el.type='text';el.inputMode='decimal';el.value=Number.isSafeInteger(c[k])?C.timestamp(c[k]):'';el.setAttribute('aria-label',(k==='start'?'शुरुआत':'अंत')+' '+(i+1));
  el.addEventListener('input',()=>{try{c[k]=C.parseTime(el.value);el.setAttribute('aria-invalid','false');}catch{c[k]=NaN;el.setAttribute('aria-invalid','true');}issues();});
  el.addEventListener('blur',()=>{if(Number.isSafeInteger(c[k]))el.value=C.timestamp(c[k]);});
  return el;
}
function render(){
  const list=$('cues');list.replaceChildren();
  if(!cues.length)list.append(element('div','empty','स्क्रिप्ट से कैप्शन बनाएं या + कैप्शन दबाएं।'));
  cues.forEach((c,i)=>{
    const row=element('div','cue'), idx=element('div','index',String(i+1));
    const text=element('textarea');text.rows=2;text.value=c.text;text.setAttribute('aria-label','कैप्शन '+(i+1));
    text.addEventListener('input',()=>{c.text=text.value;issues();});
    const buttons=element('div','cue-buttons');
    buttons.append(
      makeButton('▶','secondary',()=>{if(!videoURL){message('पहले वीडियो चुनें।');return;}if(Number.isSafeInteger(c.start)){video.currentTime=c.start/1000;updatePreview();}},'कैप्शन '+(i+1)+' पर जाएं'),
      makeButton('कट','secondary',()=>{const t=now();if(!videoURL){message('पहले वीडियो चुनें।');return;}if(t<=c.start){message('अंत, शुरुआत के बाद होना चाहिए।');return;}c.end=t;render();},'वीडियो का वर्तमान समय अंत बनाएं'),
      makeButton('×','danger',()=>{cues.splice(i,1);render();},'कैप्शन '+(i+1)+' हटाएं')
    );
    row.append(idx,field('शुरुआत',timingInput(c,'start',i)),field('अंत',timingInput(c,'end',i)),field('टेक्स्ट',text,'cue-text'),buttons);
    list.append(row);
  });issues();
}
function replace(next){if(cues.length&&!window.confirm('मौजूदा कैप्शन बदलें?'))return false;cues=next;render();return true;}
function addAt(t){
  t=Math.max(0,Math.min(t,359997999));const c={start:t,end:t+2000,text:''};
  cues.push(c);cues.sort((a,b)=>(a.start||0)-(b.start||0));render();
  const i=cues.indexOf(c);const area=$('cues').querySelectorAll('textarea')[i];if(area){area.scrollIntoView({block:'nearest'});area.focus();}
}
function run(fn){try{fn();}catch(e){message(e.message||String(e));}}
$('videoFile').addEventListener('change',()=>{
  const f=$('videoFile').files[0];if(!f)return;
  if(videoURL)URL.revokeObjectURL(videoURL);videoDuration=null;videoURL=URL.createObjectURL(f);
  video.src=videoURL;video.hidden=false;$('blank').hidden=true;$('fileLabel').textContent=f.name;message('वीडियो चुना गया।');issues();
});
video.addEventListener('loadedmetadata',()=>{if(Number.isFinite(video.duration)){videoDuration=Math.round(video.duration*1000);$('total').value=(videoDuration/1000).toFixed(3);issues();}});
video.addEventListener('error',()=>message('यह वीडियो ब्राउज़र में नहीं चल रहा। MP4 या WebM आज़माएं।'));
video.addEventListener('timeupdate',updatePreview);video.addEventListener('seeked',updatePreview);
$('generate').addEventListener('click',()=>run(()=>{
  const next=C.autoCues($('script').value,$('total').value,Number($('limit').value));
  if(replace(next))message(next.length+' अनुमानित कैप्शन बनाए। वीडियो से मिलाकर सुधारें।');
}));
$('sample').addEventListener('click',()=>run(()=>{
  const sample='मटके का पानी ठंडा क्यों होता है?\nमिट्टी के छोटे छिद्रों से थोड़ा पानी बाहर निकलता है।\nजब पानी भाप बनता है, तो गर्मी लेकर जाता है।';
  const next=C.autoCues(sample,18,34);
  if(replace(next)){$('script').value=sample;$('total').value=18;save();message('18 सेकंड का उदाहरण तैयार है।');}
}));
$('srtFile').addEventListener('change',async()=>{
  const f=$('srtFile').files[0];if(!f)return;
  try{if(f.size>5*1024*1024)throw new Error('SRT फाइल 5 MB से छोटी रखें।');const next=C.parseSrt(await f.text());if(replace(next))message(next.length+' कैप्शन इम्पोर्ट हुए।');}
  catch(e){message('SRT इम्पोर्ट नहीं हुआ: '+e.message);}finally{$('srtFile').value='';}
});
$('stamp').addEventListener('click',()=>addAt(now()));$('add').addEventListener('click',()=>addAt(cues.reduce((max,c)=>Number.isSafeInteger(c.end)?Math.max(max,c.end):max,0)));
$('sort').addEventListener('click',()=>{cues.sort((a,b)=>(Number.isFinite(a.start)?a.start:Infinity)-(Number.isFinite(b.start)?b.start:Infinity));render();});
$('applyShift').addEventListener('click',()=>run(()=>{
  if(!cues.length)throw new Error('पहले कैप्शन बनाएं।');
  const value=Number($('shift').value);
  if(!$('shift').value.trim()||!Number.isFinite(value))throw new Error('सही सेकंड दर्ज करें।');
  if(C.validate(cues).errors.length)throw new Error('पहले गलत टाइमिंग सुधारें।');
  cues=C.shift(cues,Math.round(value*1000));render();message('टाइमिंग शिफ्ट हो गई।');
}));
$('clear').addEventListener('click',()=>{if(!cues.length||window.confirm('सभी कैप्शन हटाएं?')){cues=[];render();message('कैप्शन साफ़ किए गए।');}});
function download(type){run(()=>{const contents=C.format(cues,type), blob=new Blob([contents],{type:type==='srt'?'application/x-subrip;charset=UTF-8':'text/vtt;charset=UTF-8'}),url=URL.createObjectURL(blob),a=element('a');a.href=url;a.download='hindi-reel-subtitles.'+type;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),3000);message(type.toUpperCase()+' फाइल तैयार।');});}
$('srt').addEventListener('click',()=>download('srt'));$('vtt').addEventListener('click',()=>download('vtt'));
$('copy').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(C.format(cues,'srt'));message('SRT कॉपी हो गया।');}catch{message('कॉपी की अनुमति नहीं मिली। SRT डाउनलोड करें।');}});
['script','total','limit'].forEach(id=>$(id).addEventListener('input',save));
render();
})();
