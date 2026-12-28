// 用自然的人工智慧語音重做單字語音檔：tools/audio-list.tsv → audio/<檔名>.m4a
// 請求格式照英語網站的語音模組。金鑰從環境變數 GEMINI_API_KEY 讀，不寫進檔案。
// 用法：node tools/make-audio-ai.mjs [只做前幾個]   可重跑，做過的記在 tools/audio-ai-done.txt
import fs from 'node:fs'; import path from 'node:path'; import {execFileSync} from 'node:child_process'; import {fileURLToPath} from 'node:url';
const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'..');
const URL_=process.env.VOCAB_TTS_URL, KEY=process.env.GEMINI_API_KEY, MODEL=process.env.EQ_GEMINI_TTS_MODEL||'gemini-3.8-flash-tts', VOICE=process.env.VOCAB_VOICE||'Kore';
if(!URL_||!KEY){console.error('缺少 VOCAB_TTS_URL 或 GEMINI_API_KEY');process.exit(1)}
const STYLE='Clear, friendly standard American English for elementary-school EFL learners, at a natural, moderate pace, saying the word once as a natural standalone word, with normal stress. Say exactly the given words and nothing else.';
const SAY={'a-an':'a, an','he-is-she-is':'he is, she is','p-e':'P.E.','pe':'P.E.','cd':'CD','tv':'TV','mrt':'MRT','a-m':'a.m.','p-m':'p.m.','r-o-c-roc':'R.O.C.','u-s-a-usa':'U.S.A.'};
const doneFile=path.join(root,'tools/audio-ai-done.txt');
const done=new Set(fs.existsSync(doneFile)?fs.readFileSync(doneFile,'utf8').split('\n').filter(Boolean):[]);
let list=fs.readFileSync(path.join(root,'tools/audio-list.tsv'),'utf8').split('\n').filter(Boolean).map(l=>l.split('\t')).filter(([f])=>!done.has(f));
if(process.argv[2])list=list.slice(0,Number(process.argv[2]));
const tmp=path.join(root,'tools/tmp-ai');fs.mkdirSync(tmp,{recursive:true});
function wav(pcm,rate=24000){const h=Buffer.alloc(44);h.write('RIFF',0);h.writeUInt32LE(36+pcm.length,4);h.write('WAVE',8);h.write('fmt ',12);h.writeUInt32LE(16,16);h.writeUInt16LE(1,20);h.writeUInt16LE(1,22);h.writeUInt32LE(rate,24);h.writeUInt32LE(rate*2,28);h.writeUInt16LE(2,32);h.writeUInt16LE(16,34);h.write('data',36);h.writeUInt32LE(pcm.length,40);return Buffer.concat([h,pcm])}
async function synth(text){
  const body={model:MODEL,input:[{type:'user_input',content:[{type:'text',text,annotations:[{type:'speech_metadata',style:STYLE}]}]}],response_format:{type:'audio',mime_type:'audio/wav',sample_rate:24000},generation_config:{speech_config:[{voice:VOICE}]},store:false};
  const r=await fetch(URL_,{method:'POST',headers:{'x-goog-api-key':KEY,'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(60000)});
  if(!r.ok){const e=new Error(`${r.status}: ${(await r.text().catch(()=>'')).slice(0,200)}`);e.status=r.status;throw e}
  const j=await r.json();let a=null;for(const s of j.steps||[])for(const c of s.content||[])if(c&&c.type==='audio'&&c.data)a=c;
  if(!a)throw new Error('沒有回傳音檔');
  let b=Buffer.from(String(a.data),'base64');if(b.toString('ascii',0,4)!=='RIFF')b=wav(b,Number(a.sample_rate)||24000);
  if(b.length<=44)throw new Error('音檔是空的');return b;
}
let ok=0,fail=[];
async function one([f,t]){
  const text=SAY[f]||t;
  for(let k=0;k<5;k++){
    try{
      const w=path.join(tmp,f+'.wav'),o=path.join(tmp,f+'.m4a');fs.writeFileSync(w,await synth(text));
      // 去掉頭尾空白、音量拉齊，轉成小檔
      execFileSync('ffmpeg',['-y','-loglevel','error','-i',w,'-af','silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.03,areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.08,areverse,loudnorm=I=-16:TP=-1.5:LRA=11','-ac','1','-ar','24000','-c:a','aac','-b:a','48k',o]);
      if(fs.statSync(o).size<1500)throw new Error('轉出來太小');
      fs.renameSync(o,path.join(root,'audio',f+'.m4a'));fs.unlinkSync(w);fs.appendFileSync(doneFile,f+'\n');ok++;return;
    }catch(e){ if(k===4){fail.push(f+' '+e.message.slice(0,80));return} await new Promise(r=>setTimeout(r,(e.status===429?15000:2000)*(k+1))) }
  }
}
const N=Number(process.env.VOCAB_PAR||4);let i=0;
await Promise.all(Array.from({length:N},async()=>{while(i<list.length){const it=list[i++];await one(it);if((ok+fail.length)%100===0)console.log('進度',ok+fail.length,'/',list.length)}}));
console.log('完成',ok,'失敗',fail.length);if(fail.length)console.log(fail.slice(0,20).join('\n'));
