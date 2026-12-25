/* SPDX-License-Identifier: MIT */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.SubtitleCore = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const MAX = 359999999; // 99:59:59.999
  function parseTime(value) {
    const text = String(value).trim();
    if (/^\d+(?:\.\d{1,3})?$/.test(text)) {
      const ms = Math.round(Number(text) * 1000);
      if (Number.isSafeInteger(ms) && ms <= MAX) return ms;
    }
    const match = text.match(/^(\d{1,2}):(\d{2}):(\d{2})[.,](\d{1,3})$/);
    if (!match) throw new Error('Use seconds or HH:MM:SS.mmm');
    const [, h,m,s,f] = match;
    if (+m > 59 || +s > 59) throw new Error('Invalid minutes or seconds');
    return ((+h*60 + +m)*60 + +s)*1000 + Number(f.padEnd(3,'0'));
  }
  function timestamp(ms, sep='.') {
    if (!Number.isSafeInteger(ms) || ms < 0 || ms > MAX) throw new Error('Time out of range');
    const p = (n,w=2)=>String(n).padStart(w,'0');
    return p(Math.floor(ms/3600000))+':'+p(Math.floor(ms/60000)%60)+':'+p(Math.floor(ms/1000)%60)+sep+p(ms%1000,3);
  }
  function graphemes(text) {
    return typeof Intl.Segmenter === 'function'
      ? [...new Intl.Segmenter('hi',{granularity:'grapheme'}).segment(text)].length
      : [...text.normalize('NFC')].length;
  }
  function chunkScript(script, limit=34) {
    if (!Number.isInteger(limit) || limit < 10 || limit > 100) throw new Error('Choose 10–100 characters per cue');
    const lines=[];
    for (const paragraph of String(script).split(/\r?\n/)) {
      const words=paragraph.trim().split(/\s+/).filter(Boolean);
      let current='';
      for (const word of words) {
        if(current && graphemes(current+' '+word)>limit) {
          lines.push(current); current=word;
        } else current += (current?' ':'')+word;
        if (/[।॥!?…]$/.test(current) || /[.!?]$/.test(current)) { lines.push(current); current=''; }
      }
      if(current) lines.push(current);
    }
    return lines;
  }
  function autoCues(script, totalSeconds, limit=34) {
    const lines=chunkScript(script,limit), total=parseTime(totalSeconds);
    if (!lines.length) throw new Error('Add a script first');
    if(total<lines.length*350) throw new Error('Duration too short for this script');
    const weights=lines.map(s=>Math.max(5,graphemes(s)));
    const sum=weights.reduce((a,b)=>a+b,0), left=total-lines.length*350;
    let t=0,w=0;
    return lines.map((text,i)=> {
      w+=weights[i];
      const end=i===lines.length-1?total:Math.round((i+1)*350+left*w/sum);
      const c={start:t,end,text};t=end;return c;
    });
  }
  function validate(cues,duration=null) {
    const errors=[],warnings=[];
    if(!Array.isArray(cues)||!cues.length) return {errors:['No subtitles yet'],warnings};
    let prev=null;
    cues.forEach((c,i)=>{
      const label='Cue '+(i+1)+': ';
      if(!c || typeof c.text!=='string' || !c.text.trim()) errors.push(label+'text is empty');
      if(!c || !Number.isSafeInteger(c.start) || !Number.isSafeInteger(c.end) || c.start<0 || c.end>MAX || c.end<=c.start) {
        errors.push(label+'start/end invalid');prev=null;return;
      }
      if(prev!==null && c.start<prev) errors.push(label+'overlaps or is out of order');
      if(duration!==null&&c.end>duration+50) warnings.push(label+'ends after the video');
      if(c.end-c.start<500) warnings.push(label+'under 0.5 seconds');
      if(typeof c.text==='string'&&graphemes(c.text.replace(/\s+/g,' '))/((c.end-c.start)/1000)>18) warnings.push(label+'may be too fast to read');
      if(typeof c.text==='string'&&c.text.split('\n').length>2) warnings.push(label+'more than two lines');
      prev=c.end;
    });
    return {errors,warnings};
  }
  function cleanText(s) {
    return s.trim().replace(/\r\n?/g,'\n').replace(/\n\s*\n/g,'\n');
  }
  function format(cues,type='srt') {
    const {errors}=validate(cues);
    if(errors.length) throw new Error(errors.join('; '));
    if(type!=='srt'&&type!=='vtt') throw new Error('Unknown format');
    const sep=type==='srt'?',':'.';
    const block=cues.map((c,i)=>{
      let txt=cleanText(c.text);
      if(type==='vtt') txt=txt.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
      return (type==='srt'?(i+1)+'\n':'')+timestamp(c.start,sep)+' --> '+timestamp(c.end,sep)+'\n'+txt;
    }).join('\n\n');
    return (type==='vtt'?'WEBVTT\n\n':'')+block+'\n';
  }
  function parseSrt(input) {
    const normalized=String(input).replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n').trim();
    if(!normalized) throw new Error('Subtitle file is empty');
    const blocks=normalized.split(/\n[ \t]*\n+/);
    return blocks.map((block,i)=>{
      const lines=block.split('\n');if(/^\d+$/.test(lines[0].trim())) lines.shift();
      const match=(lines.shift()||'').match(/^\s*(\d{1,2}:\d{2}:\d{2}[.,]\d{1,3})\s*-->\s*(\d{1,2}:\d{2}:\d{2}[.,]\d{1,3})\s*$/);
      if(!match||!lines.join('\n').trim()) throw new Error('Invalid SRT block '+(i+1));
      const cue={start:parseTime(match[1]),end:parseTime(match[2]),text:lines.join('\n')};
      if(cue.end<=cue.start) throw new Error('Invalid timing in SRT block '+(i+1));
      return cue;
    });
  }
  function shift(cues,ms) {
    if(!Number.isSafeInteger(ms)) throw new Error('Invalid shift');
    const out=cues.map(c=>({...c,start:c.start+ms,end:c.end+ms}));
    if(out.some(c=>c.start<0||c.end>MAX)) throw new Error('Shift would place a cue outside the allowed timeline');
    return out;
  }
  return {parseTime,timestamp,graphemes,chunkScript,autoCues,validate,format,parseSrt,shift};
});
