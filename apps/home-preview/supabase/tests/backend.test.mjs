import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile, readdir } from 'node:fs/promises'
import { PGlite } from '@electric-sql/pglite'
const db=new PGlite()
// 이전 버전에서 실제로 겸직을 만든 뒤, 같은 DB를 마지막 묶음에서 업그레이드한다.
const roleCutover='20261212151000_distinct_review_roles.sql'
const migrations = (await readdir(new URL('../migrations/',import.meta.url))).filter(x=>x.endsWith('.sql')).sort()
const migrate = async file => db.exec(await readFile(new URL(`../migrations/${file}`,import.meta.url),'utf8'))
const ids={student:'11111111-1111-4111-8111-111111111111',professor:'22222222-2222-4222-8222-222222222222',stranger:'33333333-3333-4333-8333-333333333333',newProfessor:'44444444-4444-4444-8444-444444444444',research:'55555555-5555-4555-8555-555555555555',otherResearch:'66666666-6666-4666-8666-666666666666',meeting:'77777777-7777-4777-8777-777777777777',feedback:'88888888-8888-4888-8888-888888888888',material:'99999999-9999-4999-8999-999999999999',v2:'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',v3:'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',resultA:'cccccccc-cccc-4ccc-8ccc-cccccccccccc',resultB:'dddddddd-dddd-4ddd-8ddd-dddddddddddd'}
const base=(id,researchId=ids.research)=>({id,researchId,createdAt:'2026-11-03T00:00:00Z',updatedAt:'2026-11-03T00:00:00Z'})
const call=async(name,params=[])=>{const fields=params.map((_,i)=>`$${i+1}`).join(',');return(await db.query(`select public.${name}(${fields}) as value`,params)).rows[0]?.value}
const as=async user=>{await db.exec('reset role');await db.query("select set_config('request.jwt.claim.sub',$1,false)",[user??'']);await db.exec('set role authenticated')}
const save=(kind,value)=>call('rms_save_record',[kind,JSON.stringify(value)])
const inputCall=(name,value)=>call(name,[JSON.stringify(value)])
const failure=async(fn,code)=>{await assert.rejects(fn,error=>{assert.equal(error.code,code);return true})}
let meeting,material,v2,v3,feedback,resultA,resultB,request,itemA,itemB,roundA,roundB,newRound
before(async()=>{
 await db.exec(`create role anon;create role authenticated;create role service_role bypassrls;
 create schema auth;create schema storage;
 create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz,raw_user_meta_data jsonb default '{}'::jsonb);
 create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
 create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
 create table storage.objects(id uuid primary key default gen_random_uuid(),bucket_id text,name text,metadata jsonb,unique(bucket_id,name));
 alter table storage.objects enable row level security;
 grant usage on schema auth,storage to anon,authenticated,service_role;grant execute on function auth.uid() to anon,authenticated,service_role;grant select,insert,update,delete on storage.objects to authenticated;grant all on storage.objects to service_role;`)
 for (const file of migrations.filter(file=>file<roleCutover)) await migrate(file)
 for(const [key,email] of [['student','student@example.test'],['professor','professor@example.test'],['stranger','other@example.test'],['newProfessor','next@example.test']]){await db.query('insert into auth.users(id,email,email_confirmed_at,raw_user_meta_data) values($1,$2,now(),$3)',[ids[key],email,JSON.stringify({name:key})]);await db.query('insert into public.rms_demo_accounts(user_id) values($1)',[ids[key]])}
 await as(ids.student)
 await call('rms_save_research',[JSON.stringify({...base(ids.research),ownerId:ids.student,name:'가상 연구',description:''})])
 meeting=await save('meetings',{...base(ids.meeting),title:'지도 미팅',date:null,time:null,status:'preparing',goal:'비교표 보완',memo:'📌 비교 기준을 보완해 주세요. 연구 질문은 구체적으로 정리했습니다.',memoRevision:1,taskIds:[],versionIds:[],questionIds:[]})
 feedback=await save('feedback',{...base(ids.feedback),title:'비교표 보완',body:'비교 기준을 보완해 주세요.',meetingId:meeting.id,sourceQuote:'비교 기준을 보완',sourceMemoRevision:meeting.memoRevision,status:'unprocessed',notes:'이 개인 메모는 공유되면 안 된다.'})
 material=await save('materials',{...base(ids.material),title:'가상 비교표',type:'draft'})
 for(const [id,number] of [['afafafaf-afaf-4faf-8faf-afafafafafaf',1],[ids.v2,2],[ids.v3,3]]){const path=`${ids.student}/${ids.research}/${id}.pdf`;await db.query('insert into storage.objects(bucket_id,name,metadata) values($1,$2,$3)',['research-files',path,JSON.stringify({size:1024,mimetype:'application/pdf'})]);const version=await save('versions',{...base(id),materialId:material.id,number,fileName:`비교표_v${number}.pdf`,storagePath:path,size:1024,mimeType:'application/pdf'});if(number===2)v2=version;else v3=version}
 resultA=await save('results',{...base(ids.resultA),title:'비교표 수정',description:'비교 기준 열을 추가했다.',feedbackIds:[feedback.id],taskIds:[],kind:'document',versionId:v2.id,location:'1쪽 표1'})
 resultB=await save('results',{...base(ids.resultB),title:'연구 질문 수정',description:'연구 대상과 상황을 구체화했다.',feedbackIds:[],taskIds:[],kind:'document',versionId:v2.id,location:'2쪽 연구 질문'})
})
after(async()=>{await db.close()})
// 트랜잭션 안에서 실패를 확인하고, 실패한 문장만 되돌린다.
async function reject(action,code) {
 await db.exec('savepoint reject_action')
 await failure(action,code)
 await db.exec('rollback to reject_action')
}
// 데모 계정 하나를 만들고 그 계정으로 바꾼다.
async function account(id,email) {
 await db.exec('reset role')
 await db.query('insert into auth.users(id,email,email_confirmed_at) values($1,$2,now())',[id,email])
 await db.query('insert into public.rms_demo_accounts(user_id) values($1)',[id])
 await as(id)
}
async function firstManuscript() {
 await db.exec('begin')
 try {
  const input = { researchId:ids.research, versionId:v2.id, professorEmail:'  Fresh@example.test ', requestKey:crypto.randomUUID() }
  const create = value => inputCall('rms_create_manuscript',value)
  const reviewer = crypto.randomUUID()
  await as(ids.student)
  const q = await create(input)
  assert.equal(q.professorId,null)
  assert.equal(q.professorEmail,'fresh@example.test')
  assert.equal(q.firstManuscript,true)
  assert.equal(q.title,v2.fileName)
  assert.equal(q.researchName,undefined)
  assert.equal((await create(input)).id,q.id,'같은 요청 키는 같은 요청')
  const claim = () => call('rms_claim_manuscript',[q.id])
  const hint = () => call('rms_manuscript_hint',[q.id])
  const read = () => call('rms_can_read_file',[v2.storagePath])
  const round = (await call('rms_bootstrap')).rounds.find(r=>r.requestId===q.id)
  const item = (await call('rms_bootstrap')).reviewItems.find(i=>i.requestId===q.id)
  const reply = (comment,page) => inputCall('rms_respond',{roundId:round.id,result:'changes_requested',comment,...(page===undefined?{}:{page})})
  await reject(()=>reply('학생은 응답하지 못한다'),'42501')
  await reject(()=>create({...input,professorEmail:'student@example.test',requestKey:crypto.randomUUID()}),'22023')
  await reject(()=>create({...input,versionId:ids.meeting,requestKey:crypto.randomUUID()}),'22023')
  await reject(()=>inputCall('rms_recheck',{requestId:q.id,itemId:item.id,resultId:null,requestKey:crypto.randomUUID()}),'22023')
  // 로그인 전: 링크로는 가린 주소 힌트만 볼 수 있다(파일 이름·연구 이름 없음).
  await db.exec('reset role; set role anon')
  assert.equal(await hint(),'f•••@example.test')
  await reject(claim,'42501')
  await reject(()=>create(input),'42501')
  // 다른 이메일로 로그인한 계정: 주소가 다르다는 것만 알고 원고·파일·응답에 닿지 못한다.
  const wrongAccount = crypto.randomUUID()
  await account(wrongAccount,'other-reader@example.test')
  assert.equal(await claim(),'mismatch')
  assert.equal(await read(),false)
  assert.equal((await call('rms_bootstrap')).reviews.length,0)
  await reject(()=>reply('다른 계정'),'42501')
  await reject(()=>create(input),'42501')
  // 학생이 적은 이메일로 가입한 교수님: 링크를 열면 연결되고 그 PDF만 읽는다.
  await account(reviewer,'fresh@example.test')
  assert.equal(await claim(),'claimed')
  assert.equal(await claim(),'claimed','다시 열어도 같은 연결')
  const view = await call('rms_bootstrap')
  assert.equal(view.reviews.length,1)
  assert.equal(view.reviews[0].researchName,undefined)
  assert.equal(view.reviewItems[0].resultId,null)
  assert.deepEqual(view.versions.map(v=>v.id),[v2.id])
  assert.equal(await read(),true)
  assert.equal(await call('rms_can_read_file',[v3.storagePath]),false)
  await reject(()=>reply('  '),'22023')
  await reject(()=>reply('쪽 번호가 틀림',0),'22023')
  await reply('표 2에 비교 대상과 선정 기준을 넣어 주세요.',4)
  await as(ids.student)
  const answer = (await call('rms_bootstrap')).responses.find(r=>r.roundId===round.id)
  assert.equal(answer.comment,'표 2에 비교 대상과 선정 기준을 넣어 주세요.')
  assert.equal(answer.page,4)
  // 의견을 할 일로 옮긴다. 같은 연구의 요청·차수·응답이 서로 맞을 때만 저장한다(07 3-1의 10).
  const ref = {requestId:q.id,roundId:round.id,responseId:answer.id,page:4}
  const task = reviewRef => ({...base(crypto.randomUUID()),title:'표 2 비교 기준 넣기',description:'',status:'todo',priority:'normal',dueDate:null,feedbackIds:[],reviewRef})
  await reject(()=>save('tasks',task({...ref,responseId:crypto.randomUUID()})),'22023')
  await reject(()=>save('tasks',task({...ref,roundId:crypto.randomUUID()})),'22023')
  await reject(()=>save('tasks',task({...ref,page:0})),'22023')
  await reject(()=>save('tasks',task({...ref,extra:true})),'22023')
  await reject(()=>save('tasks',task('not-a-ref')),'22023')
  const linked = await save('tasks',task(ref))
  assert.deepEqual(linked.reviewRef,ref)
  assert.equal((await save('tasks',{...linked,status:'doing'})).reviewRef.responseId,answer.id,'다른 칸을 고쳐도 연결은 남는다')
  // 받는 주소를 아직 가입하지 않은 주소로 바꾸면 이전 교수님은 더 이상 열지 못한다.
  const moved = await inputCall('rms_set_sharing',{requestId:q.id,status:'shared',professorEmail:'later@example.test'})
  assert.equal(moved.professorId,null)
  assert.equal(moved.professorEmail,'later@example.test')
  await as(reviewer)
  assert.equal(await read(),false)
  assert.equal(await claim(),'mismatch')
  await as(ids.student)
  assert.equal((await inputCall('rms_set_sharing',{requestId:q.id,status:'shared',professorEmail:'fresh@example.test'})).professorId,reviewer)
  // 공유 중지: 새 조회·파일·응답·연결·힌트가 모두 막힌다. 보낸 내용과 응답은 남는다.
  await inputCall('rms_set_sharing',{requestId:q.id,status:'stopped'})
  assert.equal((await call('rms_bootstrap')).responses.find(r=>r.roundId===round.id).page,4)
  await as(reviewer)
  assert.equal(await read(),false)
  assert.equal((await call('rms_bootstrap')).reviews.length,0)
  await reject(()=>reply('중지 뒤 응답'),'42501')
  assert.equal(await claim(),'unavailable')
  assert.equal(await hint(),null)
 } finally {
  await db.exec('rollback')
 }
}
test('첫 PDF는 수정 결과 없이 요청하고 지정 계정만 가입 후 열고 응답한다', firstManuscript)
test('migration enables RLS and denies browser direct mutation / helper execution',async()=>{
 await as(ids.student)
 await failure(()=>db.query("update public.rms_records set data='{}' where id=$1",[ids.meeting]),'42501')
 await failure(()=>call('rms_require_record',[ids.meeting,ids.research,'meetings']),'42501')
 const data=await call('rms_bootstrap');assert.equal(data.feedback[0].sourceStart,3);assert.equal(data.feedback[0].notes,'이 개인 메모는 공유되면 안 된다.')
})
test('optimistic locking rejects stale writes and retains captured source',async()=>{
 await as(ids.student);const old=meeting
 meeting=await save('meetings',{...meeting,memo:'이후 메모를 바꿨다.'})
 assert.equal(meeting.memoRevision,old.memoRevision+1)
 await failure(()=>save('meetings',{...old,title:'오래된 창의 덮어쓰기'}),'PT409')
 feedback=await save('feedback',{...feedback,status:'in_progress',sourceQuote:'바꿔치기'})
 assert.equal(feedback.sourceQuote,'비교 기준을 보완')
})
test('preparation saves atomically; invalid link rolls back new question',async()=>{
 await as(ids.student);const question={...base('eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee'),meetingId:meeting.id,text:'다음 질문',status:'open'}
 await failure(()=>call('rms_save_preparation',[JSON.stringify({...meeting,questionIds:[question.id],taskIds:[ids.stranger]}),JSON.stringify([question])]),'22023')
 const data=await call('rms_bootstrap');assert.equal(data.questions.length,0)
 meeting=await call('rms_save_preparation',[JSON.stringify({...meeting,questionIds:[question.id]}),JSON.stringify([question])]);assert.deepEqual(meeting.questionIds,[question.id])
})
test('creates two immutable item snapshots without private notes',async()=>{
 await as(ids.student)
 request=await inputCall('rms_create_review',{researchId:ids.research,title:'가상 수정 결과 검토',professorEmail:'professor@example.test',resultIds:[resultA.id,resultB.id]})
 let data=await call('rms_bootstrap');[itemA,itemB]=[data.reviewItems.find(x=>x.resultId===resultA.id),data.reviewItems.find(x=>x.resultId===resultB.id)];roundA=data.rounds.find(x=>x.itemId===itemA.id);roundB=data.rounds.find(x=>x.itemId===itemB.id)
 assert.equal(roundA.number,1);assert.equal(roundA.versionId,v2.id);assert.equal(roundA.createdBy,ids.student);assert.ok(!JSON.stringify(roundA).includes('개인 메모'))
 resultA=await save('results',{...resultA,description:'이후 개인 설명을 고쳤다.',versionId:v3.id})
 data=await call('rms_bootstrap');assert.equal(data.rounds.find(x=>x.id===roundA.id).description,'비교 기준 열을 추가했다.')
 await failure(()=>save('versions',{...v2,fileName:'바꾼파일.pdf'}),'22023')
 await failure(()=>call('rms_delete_record',['versions',v2.id]),'22023')
})
test('only designated professor can respond and read shared file, not private records',async()=>{
 await as(ids.student);await failure(()=>inputCall('rms_respond',{roundId:roundA.id,result:'confirmed',comment:''}),'42501')
 await as(ids.stranger);const none=await call('rms_bootstrap');assert.equal(none.reviews.length,0);assert.equal((await db.query('select * from public.rms_review_requests')).rows.length,0);assert.equal(await call('rms_can_read_file',[v2.storagePath]),false)
 await as(ids.professor);const data=await call('rms_bootstrap');assert.equal(data.researches.length,0);assert.equal(data.feedback.length,0);assert.equal(data.meetings.length,0);assert.equal(data.reviews.length,1);assert.equal(data.versions.length,1);assert.equal(await call('rms_can_read_file',[v2.storagePath]),true);assert.equal(await call('rms_can_read_file',[v3.storagePath]),false)
 await failure(()=>inputCall('rms_respond',{roundId:roundA.id,result:'changes_requested',comment:'  '}),'22023')
 await inputCall('rms_respond',{roundId:roundA.id,result:'changes_requested',comment:'비교 기준을 하나 더 보완해 주세요.'});await inputCall('rms_respond',{roundId:roundB.id,result:'confirmed',comment:''})
})
// 검토 요청 행 읽기(RLS)와 연구 편집 권한: 학생 편집자만 둘 다 통과한다.
test('review notify: only an editor of the research passes; professor, stranger and anonymous do not',async()=>{
 const readable=async()=>(await db.query('select id,professor_email,status from public.rms_review_requests where id=$1',[request.id])).rows[0]
 await as(ids.student);const own=await readable();assert.equal(own.professor_email,'professor@example.test');assert.equal(own.status,'shared');assert.equal(await call('rms_can_edit_research',[ids.research]),true)
 await as(ids.professor);assert.ok(await readable());assert.equal(await call('rms_can_edit_research',[ids.research]),false)
 await as(ids.stranger);assert.equal(await readable(),undefined);assert.equal(await call('rms_can_edit_research',[ids.research]),false)
 await db.exec('reset role');await db.query("select set_config('request.jwt.claim.sub','',false)");await db.exec('set role anon')
 await assert.rejects(()=>db.query('select id from public.rms_review_requests where id=$1',[request.id]))
 await assert.rejects(()=>call('rms_can_edit_research',[ids.research]))
})
test('professor sees research name and direction on the request, but not the research or its records',async()=>{
 await as(ids.student)
 const own=(await call('rms_bootstrap')).researches.find(x=>x.id===ids.research)
 await call('rms_save_research',[JSON.stringify({...own,purpose:'가상 연구 목적',questions:['가상 질문 하나','가상 질문 둘']})])
 await as(ids.professor);const data=await call('rms_bootstrap');const shared=data.reviews.find(x=>x.id===request.id)
 assert.equal(shared.researchName,'가상 연구');assert.equal(shared.researchPurpose,'가상 연구 목적');assert.deepEqual(shared.researchQuestions,['가상 질문 하나','가상 질문 둘'])
 assert.equal(data.researches.length,0);assert.equal(data.feedback.length,0)
 await as(ids.stranger);assert.equal((await call('rms_bootstrap')).reviews.length,0)
 await failure(()=>db.query('select public.rms_request_json(q) from public.rms_review_requests q'),'42501')
 // 형식이 어긋난 목적·질문은 걸러서 문자열만, 질문은 앞에서 5개까지 보냅니다.
 await as(ids.student)
 const now=(await call('rms_bootstrap')).researches.find(x=>x.id===ids.research)
 await call('rms_save_research',[JSON.stringify({...now,purpose:{secret:'x'},questions:[{secret:'x'},123,'  ','하나','둘','셋','넷','다섯','여섯']})])
 await as(ids.professor);const odd=(await call('rms_bootstrap')).reviews.find(x=>x.id===request.id)
 assert.equal(odd.researchPurpose,undefined);assert.deepEqual(odd.researchQuestions,['하나','둘','셋','넷','다섯']);assert.ok(!JSON.stringify(odd).includes('secret'))
 await as(ids.student)
 const restore=(await call('rms_bootstrap')).researches.find(x=>x.id===ids.research)
 await call('rms_save_research',[JSON.stringify({...restore,purpose:'가상 연구 목적',questions:['가상 질문 하나']})])
})
test('recheck creates a new round for one item and preserves the other result',async()=>{
 await as(ids.student);await inputCall('rms_recheck',{requestId:request.id,itemId:itemA.id,resultId:resultA.id});const data=await call('rms_bootstrap');newRound=data.rounds.find(x=>x.itemId===itemA.id&&x.number===2);assert.equal(newRound.versionId,v3.id);assert.equal(data.rounds.find(x=>x.id===roundA.id).versionId,v2.id);assert.equal(data.responses.find(x=>x.roundId===roundB.id).result,'confirmed');assert.ok(!data.responses.some(x=>x.roundId===newRound.id))
 await as(ids.professor);await failure(()=>inputCall('rms_respond',{roundId:roundA.id,result:'confirmed',comment:''}),'PT409')
})
test('response changes preserve author and history; new professor writes their own response',async()=>{
 await as(ids.professor);await inputCall('rms_respond',{roundId:newRound.id,result:'changes_requested',comment:'기준을 명확히 적어 주세요.'});await inputCall('rms_respond',{roundId:newRound.id,result:'confirmed',comment:'확인했습니다.'});let history=await call('rms_response_history',[newRound.id]);assert.equal(history.length,1);assert.equal(history[0].userId,ids.professor)
 await as(ids.student);await inputCall('rms_set_sharing',{requestId:request.id,status:'shared',professorEmail:'next@example.test'})
 await as(ids.newProfessor);await inputCall('rms_respond',{roundId:newRound.id,result:'changes_requested',comment:'새 검토 의견입니다.'});const data=await call('rms_bootstrap');assert.equal(data.responses.find(x=>x.roundId===newRound.id).userId,ids.newProfessor);history=await call('rms_response_history',[newRound.id]);assert.equal(history.length,2);assert.equal(history[1].userId,ids.professor)
})
test('comments are scoped to one round and sharing stop revokes future reads',async()=>{
 await as(ids.student);const comment=await inputCall('rms_comment',{roundId:newRound.id,body:'수정하겠습니다.'});await failure(()=>inputCall('rms_comment',{roundId:roundB.id,parentId:comment.id,body:'다른 항목의 답글'}),'22023');await call('rms_resolve_comment',[comment.id,true]);let data=await call('rms_bootstrap');assert.equal(data.comments[0].resolved,true);assert.equal(data.responses.find(x=>x.roundId===newRound.id).result,'changes_requested')
 await inputCall('rms_set_sharing',{requestId:request.id,status:'stopped'});await as(ids.newProfessor);data=await call('rms_bootstrap');assert.equal(data.reviews.length,0);assert.equal(data.versions.length,0);assert.equal(await call('rms_can_read_file',[v3.storagePath]),false);await failure(()=>inputCall('rms_comment',{roundId:newRound.id,body:'접근 중지 후 댓글'}),'42501')
})
test('allowlist and service-only AI admission cannot be bypassed by browser',async()=>{
 await as(ids.student);await failure(()=>call('rms_ai_begin',[ids.student,ids.research,'hash']),'42501')
 await db.exec('reset role');await db.query('update public.rms_demo_accounts set active=false where user_id=$1',[ids.stranger]);await as(ids.stranger);await failure(()=>call('rms_bootstrap'),'42501')
})
test('review create and recheck retries with the same request key do not duplicate records',async()=>{
 await as(ids.student)
 const input={researchId:ids.research,title:'중복 방지 검토',professorEmail:'professor@example.test',resultIds:[resultB.id],requestKey:'ffffffff-ffff-4fff-8fff-ffffffffffff'}
 const first=await inputCall('rms_create_review',input),second=await inputCall('rms_create_review',input);assert.equal(first.id,second.id)
 await failure(()=>inputCall('rms_create_review',{...input,title:'다른 요청'}),'22023')
 const data=await call('rms_bootstrap'),item=data.reviewItems.find(x=>x.requestId===first.id)
 const recheck={requestId:first.id,itemId:item.id,resultId:resultB.id,requestKey:'abababab-abab-4bab-8bab-abababababab'}
 const round1=await inputCall('rms_recheck',recheck),round2=await inputCall('rms_recheck',recheck);assert.equal(round1.id,round2.id)
 const result=await call('rms_bootstrap');assert.equal(result.rounds.filter(x=>x.itemId===item.id).length,2)
})
test('cross-research references and forged storage metadata are rejected',async()=>{
 await as(ids.stranger);await failure(()=>call('rms_bootstrap'),'42501')
 await as(ids.student)
 await call('rms_save_research',[JSON.stringify({...base(ids.otherResearch),ownerId:ids.student,name:'다른 가상 연구',description:''})])
 await failure(()=>save('results',{...base('acacacac-acac-4cac-8cac-acacacacacac',ids.otherResearch),title:'잘못된 연결',description:'다른 연구의 파일을 연결한다.',feedbackIds:[],taskIds:[],kind:'document',versionId:v2.id,location:'1쪽'}),'22023')
 await failure(()=>save('versions',{...base('adadadad-adad-4dad-8dad-adadadadadad'),materialId:material.id,number:99,fileName:'없는파일.pdf',storagePath:`${ids.student}/${ids.research}/adadadad-adad-4dad-8dad-adadadadadad.pdf`,size:1024,mimeType:'application/pdf'}),'22023')
})
test('lost version metadata response can be retried without overwriting a file',async()=>{
 await as(ids.student);const retry=await save('versions',{...v2,createdAt:'2026-01-01T00:00:00Z',updatedAt:'2026-01-01T00:00:00Z'});assert.equal(retry.id,v2.id);assert.equal(retry.updatedAt,v2.updatedAt);await failure(()=>save('versions',{...v2,size:999}),'22023')
})
test('AI admission serializes duplicate inputs and enforces per-account limits',async()=>{
 await db.exec('reset role');await db.exec('set role service_role')
 const first=await call('rms_ai_begin',[ids.student,ids.research,'same-hash']);assert.ok(first)
 await failure(()=>call('rms_ai_begin',[ids.student,ids.research,'same-hash']),'55000')
 for(let i=0;i<5;i++)await call('rms_ai_begin',[ids.student,ids.research,`other-${i}`])
 await failure(()=>call('rms_ai_begin',[ids.student,ids.research,'seventh']),'P0001')
})
test('storage rejects other-account uploads and has no overwrite policy',async()=>{
 await as(ids.professor)
 await failure(()=>db.query('insert into storage.objects(bucket_id,name,metadata) values($1,$2,$3)',['research-files',`${ids.student}/${ids.research}/aeaeaeae-aeae-4eae-8eae-aeaeaeaeaeae.pdf`,JSON.stringify({size:1024,mimetype:'application/pdf'})]),'42501')
 await as(ids.student)
 const changed=await db.query("update storage.objects set metadata='{}'::jsonb where bucket_id='research-files' and name=$1 returning id",[v2.storagePath]);assert.equal(changed.rows.length,0)
})
test('identical saved payload retries return canonical values despite old timestamps',async()=>{
 await as(ids.student)
 const stale={...meeting,createdAt:'2026-01-01T00:00:00Z',updatedAt:'2026-01-01T00:00:00Z',memoRevision:1}
 const retry=await save('meetings',stale);assert.equal(retry.id,meeting.id);assert.equal(retry.updatedAt,meeting.updatedAt);assert.equal(retry.memoRevision,meeting.memoRevision)
 const different={...stale,title:'다른 내용'};await failure(()=>save('meetings',different),'PT409')
})
test('preparation retry after lost response keeps one set of questions and links',async()=>{
 await as(ids.student);const data=await call('rms_bootstrap'),questions=data.questions.filter(x=>meeting.questionIds.includes(x.id));const result=await call('rms_save_preparation',[JSON.stringify({...meeting,updatedAt:'2026-01-01T00:00:00Z'}),JSON.stringify(questions.map(q=>({...q,updatedAt:'2026-01-01T00:00:00Z'})))]);assert.deepEqual(result.questionIds,meeting.questionIds);assert.equal((await call('rms_bootstrap')).questions.length,questions.length)
})

test('stale upload numbers are allocated on the server and lost replies remain retryable',async()=>{
 await as(ids.student)
 const uploads=[]
 for(const id of ['bcbcbcbc-bcbc-4cbc-8cbc-bcbcbcbcbcbc','bdbdbdbd-bdbd-4dbd-8dbd-bdbdbdbdbdbd']){
  const path=`${ids.student}/${ids.research}/${id}.pdf`
  await db.query('insert into storage.objects(bucket_id,name,metadata) values($1,$2,$3)',['research-files',path,JSON.stringify({size:1024,mimetype:'application/pdf'})])
  const input={...base(id),materialId:material.id,number:3,fileName:'new.pdf',storagePath:path,size:1024,mimeType:'application/pdf'}
  const saved=await save('versions',input)
  uploads.push(saved)
  const retried=await save('versions',input)
  assert.equal(retried.number,saved.number)
  assert.equal(retried.updatedAt,saved.updatedAt)
 }
 assert.equal(uploads[0].number,4)
 assert.equal(uploads[1].number,5)
})

test('AI usage reports only the caller and denies anonymous access',async()=>{
 await as(ids.professor);const own=await call('rms_ai_usage');assert.equal(own.total,0);assert.equal(own.limit,100)
 await as(ids.student);const used=await call('rms_ai_usage');assert.ok(used.total>0);assert.equal(used.total,used.complete+used.failed+used.running);assert.equal(used.windowHours,24)
 await db.exec('reset role; set role anon');await failure(()=>call('rms_ai_usage'),'42501')
})

test('research archive and restore retain records and existing shared reviews',async()=>{
 await as(ids.student);const before=await call('rms_bootstrap');const original=before.researches.find(r=>r.id===ids.research)
 const archived=await call('rms_save_research',[JSON.stringify({...original,archivedAt:new Date().toISOString()})]);assert.ok(archived.archivedAt)
 let after=await call('rms_bootstrap');assert.equal(after.meetings.length,before.meetings.length);assert.equal(after.reviews.length,before.reviews.length)
 const restored={...archived};delete restored.archivedAt;await call('rms_save_research',[JSON.stringify(restored)]);after=await call('rms_bootstrap');assert.equal(after.researches.find(r=>r.id===ids.research).archivedAt,undefined)
})

let sharedDoc,docVersion,collabPoll
const docId='abababab-abab-4bab-8bab-abababababab'
test('coauthor invitation does not expose personal notes, private records, or direct rows',async()=>{
 await db.exec('reset role');await db.query('update public.rms_demo_accounts set active=true where user_id=$1',[ids.stranger]);await as(ids.student)
 await inputCall('rms_member_action',{action:'invite',researchId:ids.research,email:'other@example.test'})
 await as(ids.stranger);assert.equal((await call('rms_bootstrap')).researches.length,0)
 await inputCall('rms_member_action',{action:'accept',researchId:ids.research})
 const data=await call('rms_bootstrap');assert.equal(data.researches.length,1);assert.equal(data.meetings.length,0);assert.equal(data.feedback[0].notes,'')
 const rows=(await db.query('select data from public.rms_records')).rows;assert.ok(!JSON.stringify(rows).includes('개인 메모'));assert.ok(!rows.some(x=>x.data.id===meeting.id))
 await failure(()=>save('meetings',{...meeting,memo:'비공개 기록 변경'}),'42501')
 sharedDoc=await save('documents',{...base(docId),title:'공동 연구 계획서',type:'plan',content:{type:'doc',content:[]},text:'초안',revision:0,visibility:'shared'})
 await as(ids.student);assert.ok((await call('rms_bootstrap')).documents.some(x=>x.id===docId))
})
test('document conflict rejects lost updates and immutable versions survive restore',async()=>{
 await as(ids.student);const original=sharedDoc
 sharedDoc=await save('documents',{...sharedDoc,text:'소유자의 변경',content:{type:'doc',content:[{type:'paragraph',content:[{type:'text',text:'소유자의 변경'}]}]}})
 await as(ids.stranger);await failure(()=>save('documents',{...original,text:'편집자의 오래된 변경'}),'PT409')
 docVersion=await save('documentVersions',{...base('acacacac-acac-4cac-8cac-acacacacacac'),documentId:sharedDoc.id,title:'1차 정리',number:0,content:sharedDoc.content,text:sharedDoc.text})
 await failure(()=>save('documentVersions',{...docVersion,text:'덮어쓰기'}),'22023')
 sharedDoc=await save('documents',{...sharedDoc,text:'편집자의 변경'});assert.equal(sharedDoc.updatedBy,ids.stranger)
 await as(ids.student);assert.equal((await call('rms_bootstrap')).documentVersions[0].text,'소유자의 변경')
})
test('schedule participants respond without research access; confirmation creates only one meeting',async()=>{
 await as(ids.student)
 collabPoll=await inputCall('rms_poll_action',{action:'create',researchId:ids.research,title:'시간 조율',emails:['professor@example.test'],options:[{id:'adadadad-adad-4dad-8dad-adadadadadad',start:'2026-12-10T05:00:00Z',end:'2026-12-10T05:30:00Z'}]})
 await as(ids.professor);await inputCall('rms_poll_action',{action:'respond',pollId:collabPoll.id,available:[collabPoll.options[0].id]});assert.equal((await call('rms_bootstrap')).documents.length,0)
 await failure(()=>inputCall('rms_poll_action',{action:'confirm',pollId:collabPoll.id,optionId:collabPoll.options[0].id}),'42501')
 await as(ids.student);const a=await inputCall('rms_poll_action',{action:'confirm',pollId:collabPoll.id,optionId:collabPoll.options[0].id});const b=await inputCall('rms_poll_action',{action:'confirm',pollId:collabPoll.id,optionId:collabPoll.options[0].id});assert.equal(a.meetingId,b.meetingId)
})
test('trash blocks collaborator and professor; restore keeps sharing stopped; owner can revoke editor',async()=>{
 await as(ids.student);let r=(await call('rms_bootstrap')).researches.find(r=>r.id===ids.research)
 await call('rms_set_sharing',[JSON.stringify({requestId:request.id,status:'shared',professorEmail:'professor@example.test'})])
 r=await call('rms_save_research',[JSON.stringify({...r,nextMeetingId:meeting.id,deletedAt:new Date().toISOString()})])
 await as(ids.stranger);assert.equal((await call('rms_bootstrap')).documents.length,0)
 await as(ids.professor);assert.equal((await call('rms_bootstrap')).reviews.length,0);assert.equal(await call('rms_can_read_file',[v2.storagePath]),false)
 await as(ids.student);r=await call('rms_save_research',[JSON.stringify({...r,deletedAt:undefined})]);assert.equal((await call('rms_bootstrap')).reviews.find(x=>x.id===request.id).status,'stopped')
 await inputCall('rms_member_action',{action:'remove',researchId:ids.research,userId:ids.stranger})
 await as(ids.stranger);assert.equal((await call('rms_bootstrap')).documents.length,0)
})

test('AI cancellation wins before admission and ignores a late completion',async()=>{
 await db.exec('reset role');await db.query("update public.rms_ai_runs set created_at=now()-interval '2 days' where user_id=$1",[ids.student]);
 const cancelled='a1111111-1111-4111-8111-111111111111',late='a2222222-2222-4222-8222-222222222222';
 await as(ids.student);await call('rms_cancel_ai',[cancelled]);
 await db.exec('reset role;set role service_role');await failure(()=>call('rms_ai_begin_v2',[ids.student,ids.research,'cancelled-input',cancelled,'organize_meeting','test-model','minimal']),'57014');
 await call('rms_ai_begin_v2',[ids.student,ids.research,'late-input',late,'organize_meeting','test-model','minimal']);
 await as(ids.student);await call('rms_cancel_ai',[late]);
 await db.exec('reset role;set role service_role');assert.equal(await call('rms_ai_finish_v2',[late,'complete',JSON.stringify({candidates:[{title:'늦은 결과',body:'적용하면 안 된다.'}]}),'[]',null]),false);
 await as(ids.student);const data=await call('rms_bootstrap');assert.ok(!data.aiCandidates.some(c=>c.runId===late));assert.equal(data.aiRuns.find(r=>r.id===late).status,'cancelled');
})
test('AI adoption is atomic, private, caller-owned and idempotent after a lost response',async()=>{
 const run='a3333333-3333-4333-8333-333333333333';await db.exec('reset role;set role service_role');await call('rms_ai_begin_v2',[ids.student,ids.research,'adoption-input',run,'plan_research','test-model','minimal']);
 await call('rms_ai_finish_v2',[run,'complete',JSON.stringify({candidates:[{title:'비교 기준 정리',method:'기준표를 보완한다.'}]}),'[]',null]);
 await as(ids.student);const data=await call('rms_bootstrap'),c=data.aiCandidates.find(c=>c.runId===run);
 const input={candidateId:c.id,kind:'tasks',value:{...base('a4444444-4444-4444-8444-444444444444'),title:c.title,description:'기준표를 보완한다.',status:'todo',priority:'normal',dueDate:null,feedbackIds:[]}};
 const first=await inputCall('rms_adopt_candidate',input),retry=await inputCall('rms_adopt_candidate',{...input,value:{...input.value,id:'a5555555-5555-4555-8555-555555555555'}});assert.equal(first.id,retry.id);assert.equal(first.visibility,'private');assert.equal(first.createdBy,ids.student);
 await as(ids.professor);await failure(()=>inputCall('rms_adopt_candidate',input),'42501');
})
test('a finished AI run can be read again only by its owner (resume after leaving the screen)',async()=>{
 const run='a3333333-3333-4333-8333-333333333333';
 await as(ids.student);const mine=await call('rms_ai_run_result',[run]);assert.equal(mine.status,'complete');assert.equal(mine.output.candidates[0].title,'비교 기준 정리');
 await as(ids.professor);assert.equal(await call('rms_ai_run_result',[run]),null);
 await as(ids.student);assert.equal(await call('rms_ai_run_result',['a9999999-9999-4999-8999-999999999999']),null);
 const late=await call('rms_ai_run_result',['a2222222-2222-4222-8222-222222222222']);assert.equal(late.status,'cancelled');assert.equal(late.output,undefined);
 await as(null);await failure(()=>call('rms_ai_run_result',[run]),'42501');
})
test('private attachment record rejects mismatched stored MIME metadata',async()=>{
 await as(ids.student);const id='a6666666-6666-4666-8666-666666666666',path=`${ids.student}/${ids.research}/${id}.pdf`;
 await db.query('insert into storage.objects(bucket_id,name,metadata) values($1,$2,$3)',['research-private',path,JSON.stringify({size:1024,mimetype:'text/plain'})]);
 await failure(()=>save('attachments',{...base(id),title:'잘못된 파일',fileName:'sample.pdf',storagePath:path,size:1024,mimeType:'application/pdf',text:''}),'22023');
})
test('another account cannot cancel a private AI execution',async()=>{
 await as(ids.professor);await failure(()=>call('rms_cancel_ai',['a3333333-3333-4333-8333-333333333333']),'42501');
 await as(ids.student);assert.equal((await call('rms_bootstrap')).aiRuns.find(r=>r.id==='a3333333-3333-4333-8333-333333333333').status,'complete');
})

let liveRecording,liveTranscript
const transcriptArgs=(text,revision=liveTranscript?.revision??0,segments=liveTranscript?.raw_segments??[{text:'연구 계획을 보완해 주세요.',final:true},{text:'분석 기준',final:false}])=>[liveRecording.id,JSON.stringify(segments),text,liveTranscript?.consent_at??'2026-11-05T00:00:00Z',JSON.stringify(liveTranscript?.warnings??[]),revision]
test('live transcript stores Korean text and uncertain source segments independently of audio sharing',async()=>{
 await as(ids.student)
 const id='e1111111-1111-4111-8111-111111111111',path=`${ids.student}/${ids.research}/${id}.webm`
 await db.query('insert into storage.objects(bucket_id,name,metadata) values($1,$2,$3)',['research-private',path,JSON.stringify({size:1024,mimetype:'audio/webm'})])
 liveRecording=await save('recordings',{...base(id),meetingId:meeting.id,title:'한국어 음성 기록',fileName:'recording.webm',storagePath:path,size:1024,mimeType:'audio/webm',duration:20,consentAt:'2026-11-05T00:00:00Z',visibility:'shared'})
 liveTranscript=await call('rms_save_live_transcript',transcriptArgs('연구 계획을 보완해 주세요.\n분석 기준'))
 assert.equal(liveTranscript.language,'ko-KR');assert.equal(liveTranscript.engine,'browser-speech-recognition');assert.equal(liveTranscript.revision,1);assert.equal(liveTranscript.raw_segments[1].final,false)
 assert.equal((await db.query('select * from public.rms_live_transcripts')).rows.length,1)
 await failure(()=>db.query("update public.rms_live_transcripts set edited_text='임의 변경'"),'42501')
})
test('live transcript edit uses optimistic locking, preserves source, and survives a lost response retry',async()=>{
 await as(ids.student);const original=liveTranscript
 liveTranscript=await call('rms_save_live_transcript',transcriptArgs('연구 계획의 분석 기준을 보완해 주세요.'))
 assert.equal(liveTranscript.revision,2);assert.deepEqual(liveTranscript.raw_segments,original.raw_segments)
 const retry=await call('rms_save_live_transcript',transcriptArgs(liveTranscript.edited_text,1));assert.equal(retry.revision,2)
 await failure(()=>call('rms_save_live_transcript',transcriptArgs('다른 창의 오래된 초안',1)),'PT409')
 await failure(()=>call('rms_save_live_transcript',transcriptArgs('원문 바꾸기',2,[{text:'교수가 승인했다고 위조',final:true}])),'22023')
 const rows=(await db.query('select * from public.rms_live_transcripts')).rows;assert.equal(rows[0].edited_text,liveTranscript.edited_text)
})
test('shared audio never grants transcript access to a coauthor or professor',async()=>{
 await as(ids.student);await inputCall('rms_member_action',{action:'invite',researchId:ids.research,email:'other@example.test'})
 await as(ids.stranger);await inputCall('rms_member_action',{action:'accept',researchId:ids.research})
 assert.equal(await call('rms_can_read_record',[liveRecording.id]),true)
 assert.equal((await db.query('select * from public.rms_live_transcripts')).rows.length,0)
 await failure(()=>call('rms_save_live_transcript',transcriptArgs('다른 사람의 전사문')),'42501')
 await as(ids.professor);assert.equal((await db.query('select * from public.rms_live_transcripts')).rows.length,0)
 await failure(()=>call('rms_save_live_transcript',transcriptArgs('교수 계정의 변경')),'42501')
 await db.exec('reset role;set role anon');await failure(()=>db.query('select * from public.rms_live_transcripts'),'42501')
})
test('transcript validates field types and length without truncating user text',async()=>{
 await as(ids.student)
 await failure(()=>call('rms_save_live_transcript',transcriptArgs('가'.repeat(100001))),'22023')
 await failure(()=>call('rms_save_live_transcript',transcriptArgs('입력',2,[{text:'문장',final:'false'}])),'22023')
 const args=transcriptArgs('입력');args[4]='[123]';await failure(()=>call('rms_save_live_transcript',args),'22023')
})
test('trash revokes even direct transcript reads and restore preserves the saved text',async()=>{
 await as(ids.student);let research=(await call('rms_bootstrap')).researches.find(r=>r.id===ids.research)
 research=await call('rms_save_research',[JSON.stringify({...research,deletedAt:new Date().toISOString()})])
 assert.equal((await db.query('select * from public.rms_live_transcripts')).rows.length,0)
 await failure(()=>call('rms_save_live_transcript',transcriptArgs('휴지통 이후 변경')),'42501')
 await call('rms_save_research',[JSON.stringify({...research,deletedAt:undefined})])
 const rows=(await db.query('select * from public.rms_live_transcripts')).rows;assert.equal(rows[0].edited_text,liveTranscript.edited_text)
})

const purgeResearch='f1000000-0000-4000-8000-000000000001'
let purgeValue,purgePath,purgeOtherPath
const purgeInput=(name='삭제 검증 연구')=>({researchId:purgeResearch,confirmationName:name})
test('permanent deletion requires owner, trash state, and exact name',async()=>{
 await as(ids.student)
 purgeValue=await call('rms_save_research',[JSON.stringify({...base(purgeResearch),name:'삭제 검증 연구',description:''})])
 await failure(()=>inputCall('rms_purge_research',purgeInput()),'22023')
 await as(ids.professor);await failure(()=>inputCall('rms_purge_research',purgeInput()),'42501')
 await as(ids.student)
 purgeValue=await call('rms_save_research',[JSON.stringify({...purgeValue,deletedAt:new Date().toISOString()})])
 await failure(()=>inputCall('rms_purge_research',purgeInput('다른 이름')),'22023')
 assert.ok((await call('rms_bootstrap')).researches.some(r=>r.id===purgeResearch))
 // Restore only this isolated test research to populate records and reviews.
 purgeValue=await call('rms_save_research',[JSON.stringify({...purgeValue,deletedAt:undefined})])
})
test('permanent deletion removes related reviews and nested comments atomically, retains cleanup manifest',async()=>{
 await as(ids.student)
 const mat='f1000000-0000-4000-8000-000000000002',ver='f1000000-0000-4000-8000-000000000003',res='f1000000-0000-4000-8000-000000000004'
 await save('materials',{...base(mat,purgeResearch),title:'검증 자료',type:'draft'})
 purgePath=`${ids.student}/${purgeResearch}/${ver}.pdf`
 purgeOtherPath=`${ids.student}/${ids.research}/f1000000-0000-4000-8000-000000000099.pdf`
 await db.query('insert into storage.objects(bucket_id,name,metadata) values($1,$2,$3),($1,$4,$3)',['research-files',purgePath,JSON.stringify({size:1024,mimetype:'application/pdf'}),purgeOtherPath])
 await save('versions',{...base(ver,purgeResearch),materialId:mat,number:1,fileName:'검증.pdf',storagePath:purgePath,size:1024,mimeType:'application/pdf'})
 await save('results',{...base(res,purgeResearch),title:'수정 결과',description:'비교 기준 보완',kind:'document',versionId:ver,location:'1쪽',feedbackIds:[],taskIds:[]})
 const req=await inputCall('rms_create_review',{researchId:purgeResearch,title:'삭제 검증',professorEmail:'professor@example.test',resultIds:[res]})
 const data=await call('rms_bootstrap'),round=data.rounds.find(r=>r.requestId===req.id)
 const comment=await inputCall('rms_comment',{roundId:round.id,body:'검증 댓글'})
 await inputCall('rms_comment',{roundId:round.id,parentId:comment.id,body:'검증 답글'})
 await as(ids.professor);await inputCall('rms_respond',{roundId:round.id,result:'confirmed',comment:''})
 await as(ids.student);await call('rms_save_research',[JSON.stringify({...purgeValue,deletedAt:new Date().toISOString()})])
 const job=await inputCall('rms_purge_research',purgeInput())
 assert.deepEqual(job.files,[{bucket:'research-files',path:purgePath}])
 const remaining=await call('rms_bootstrap');assert.ok(!remaining.researches.some(r=>r.id===purgeResearch));assert.ok(remaining.researches.some(r=>r.id===ids.research))
 assert.ok(!remaining.reviews.some(r=>r.id===req.id));assert.equal(await call('rms_can_read_file',[purgePath]),false)
 assert.deepEqual(await call('rms_pending_deletions'),[{id:purgeResearch,name:'삭제 검증 연구'}])
 // Storage removal happens through Edge Functions, never a direct SQL delete.
 await db.exec('reset role');assert.equal((await db.query('select name from storage.objects where name=$1',[purgeOtherPath])).rows.length,1)
})
test('cleanup retries are idempotent and private to the original owner',async()=>{
 await as(ids.student);const first=await inputCall('rms_purge_research',purgeInput()),second=await inputCall('rms_purge_research',purgeInput());assert.deepEqual(first,second)
 await failure(()=>db.query('select * from public.rms_deletion_jobs'),'42501')
 await as(ids.professor);assert.deepEqual(await call('rms_pending_deletions'),[]);await failure(()=>inputCall('rms_purge_research',purgeInput()),'42501')
 await db.exec('reset role;set role service_role');await db.query('update public.rms_deletion_jobs set completed_at=now(),files=$1 where research_id=$2',['[]',purgeResearch])
 await as(ids.student);assert.deepEqual(await call('rms_pending_deletions'),[]);assert.deepEqual((await inputCall('rms_purge_research',purgeInput())).files,[])
})


test('review preview validates recipient and denies unrelated and anonymous callers', async()=>{
 await as(ids.student)
 assert.equal(await call('rms_validate_reviewer',[ids.research,'professor@example.test']),true)
 await failure(()=>call('rms_validate_reviewer',[ids.research,'unknown@example.test']),'22023')
 await failure(()=>call('rms_validate_reviewer',[ids.research,'student@example.test']),'22023')
 await as(ids.professor)
 await failure(()=>call('rms_validate_reviewer',[ids.research,'student@example.test']),'42501')
 await db.exec('reset role;set role anon')
 await failure(()=>call('rms_validate_reviewer',[ids.research,'professor@example.test']),'42501')
})
test('anyone with a confirmed email can join without an invite',async()=>{
 const walkIn='abababab-abab-4bab-8bab-abababababab',unconfirmed='cdcdcdcd-cdcd-4dcd-8dcd-cdcdcdcdcdcd'
 await db.exec('reset role')
 await db.query('insert into auth.users(id,email,email_confirmed_at) values($1,$2,now()),($3,$4,null)',[walkIn,'walkin@example.test',unconfirmed,'unconfirmed@example.test'])
 // 가입만 하고 아직 들어오지 않은 계정은 기록을 못 본다.
 await as(walkIn)
 await failure(()=>call('rms_bootstrap'),'42501')
 // 들어오면 허용 목록에 오르고, 다시 불러도 그대로다.
 assert.equal(await call('rms_join'),true)
 assert.equal(await call('rms_join'),true)
 assert.ok(await call('rms_bootstrap'))
 // 이메일을 확인하지 않은 계정과 로그인하지 않은 방문자는 들어올 수 없다.
 await as(unconfirmed)
 await failure(()=>call('rms_join'),'42501')
 await db.exec('reset role');await db.query("select set_config('request.jwt.claim.sub','',false)");await db.exec('set role anon')
 await failure(()=>call('rms_join'),'42501')
 // 중지된 계정은 되살아나지 않는다.
 await db.exec('reset role')
 await db.query('update public.rms_demo_accounts set active=false where user_id=$1',[walkIn])
 await as(walkIn)
 await failure(()=>call('rms_join'),'42501')
 await failure(()=>call('rms_bootstrap'),'42501')
 await as(ids.student)
})
test('invite links still add an account to the allow list',async()=>{
 const guest='eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',unconfirmed='ffffffff-ffff-4fff-8fff-ffffffffffff'
 await db.exec('reset role')
 await db.query('insert into auth.users(id,email,email_confirmed_at) values($1,$2,now()),($3,$4,null)',[guest,'guest@example.test',unconfirmed,'pending@example.test'])
 // 초대를 쓰지 않은 가입 계정은 아무것도 못 하고, 초대도 만들지 못한다.
 await as(guest)
 await failure(()=>call('rms_bootstrap'),'42501')
 await failure(()=>call('rms_create_invite'),'42501')
 await failure(()=>call('rms_redeem_invite',['0'.repeat(32)]),'22023')
 await failure(()=>db.query('select * from public.rms_invites'),'42501')
 // 허용된 계정이 만든 초대는 다시 불러도 같은 코드다.
 await as(ids.student)
 const invite=await call('rms_create_invite');assert.match(invite.code,/^[0-9a-f]{32}$/)
 assert.equal((await call('rms_create_invite')).code,invite.code)
 // 로그인 전(anon)에도 유효한지 물을 수 있다.
 await db.exec('reset role');await db.query("select set_config('request.jwt.claim.sub','',false)");await db.exec('set role anon')
 assert.equal(await call('rms_check_invite',[invite.code]),true)
 assert.equal(await call('rms_check_invite',['nope']),false)
 await failure(()=>call('rms_redeem_invite',[invite.code]),'42501')
 // 이메일을 확인하지 않은 계정은 초대를 쓸 수 없다.
 await as(unconfirmed)
 await failure(()=>call('rms_redeem_invite',[invite.code]),'42501')
 // 초대를 쓰면 허용 목록에 들어가고, 다시 써도 그대로다.
 await as(guest)
 assert.equal(await call('rms_redeem_invite',[invite.code]),true)
 assert.equal(await call('rms_redeem_invite',['nope']),true)
 assert.ok(await call('rms_bootstrap'))
 // 중지된 계정은 초대로 되살아나지 않고, 만료·취소된 초대는 닫힌다.
 await db.exec('reset role')
 await db.query('update public.rms_demo_accounts set active=false where user_id=$1',[guest])
 await as(guest)
 await failure(()=>call('rms_redeem_invite',[invite.code]),'42501')
 await db.exec('reset role')
 await db.query('delete from public.rms_invite_uses where user_id=$1',[guest]);await db.query('delete from public.rms_demo_accounts where user_id=$1',[guest])
 await db.query("update public.rms_invites set expires_at=now()-interval '1 minute' where code=$1",[invite.code])
 await as(guest)
 assert.equal(await call('rms_check_invite',[invite.code]),false)
 await failure(()=>call('rms_redeem_invite',[invite.code]),'22023')
 await as(ids.student)
 const next=await call('rms_create_invite');assert.notEqual(next.code,invite.code)
 // 초대를 만든 계정이 중지되면 그 초대도 닫힌다.
 await db.exec('reset role')
 await db.query('update public.rms_demo_accounts set active=false where user_id=$1',[ids.student])
 await as(guest)
 assert.equal(await call('rms_check_invite',[next.code]),false)
 await failure(()=>call('rms_redeem_invite',[next.code]),'22023')
 await db.exec('reset role')
 await db.query('update public.rms_demo_accounts set active=true where user_id=$1',[ids.student])
 // 쓴 기록만 남고 허용 목록에서 빠진 계정도 다시 초대를 쓸 수 있다.
 await db.query('insert into public.rms_invite_uses(user_id,code) values($1,$2)',[guest,next.code])
 await as(guest)
 assert.equal(await call('rms_redeem_invite',[next.code]),true)
 assert.ok(await call('rms_bootstrap'))
})
// ── 연구 초대 메일(rms_project_invites) ──────────────────────────────────────
const pi={owner:'a1a1a1a1-a1a1-4a1a-8a1a-a1a1a1a1a1a1',editor:'c7c7c7c7-c7c7-4c7c-8c7c-c7c7c7c7c7c7',invitee:'a3a3a3a3-a3a3-4a3a-8a3a-a3a3a3a3a3a3',wrong:'a4a4a4a4-a4a4-4a4a-8a4a-a4a4a4a4a4a4',prof:'a5a5a5a5-a5a5-4a5a-8a5a-a5a5a5a5a5a5',research:'a6a6a6a6-a6a6-4a6a-8a6a-a6a6a6a6a6a6',other:'a7a7a7a7-a7a7-4a7a-8a7a-a7a7a7a7a7a7'}
const hashOf=async token=>(await db.query("select encode(sha256(convert_to($1,'UTF8')),'hex') as h",[token])).rows[0].h
const token=n=>`tok-${n}-`.padEnd(43,'x')
const admin=async sql=>{await db.exec('reset role');return db.query(sql)}
const invite=async(n,email,role='editor',research=pi.research)=>inputCall('rms_project_invite_create',{researchId:research,email,role,tokenHash:await hashOf(token(n))})
test('project invite: setup accounts and research',async()=>{
 await db.exec('reset role')
 // owner·editor는 허용된 계정, invitee·wrong·prof는 가입만 하고 아직 허용 목록에 없는 계정
 for(const [key,email,allowed] of [['owner','pi-owner@example.test',true],['editor','pi-editor@example.test',true],['invitee','Pi-Invitee@example.test',false],['wrong','pi-wrong@example.test',false],['prof','pi-prof@example.test',false]]){
  await db.query('insert into auth.users(id,email,email_confirmed_at,raw_user_meta_data) values($1,$2,now(),$3)',[pi[key],email,JSON.stringify({name:key})])
  if(allowed) await db.query('insert into public.rms_demo_accounts(user_id) values($1)',[pi[key]])
 }
 await as(pi.owner)
 await call('rms_save_research',[JSON.stringify({...base(pi.research,pi.research),ownerId:pi.owner,name:'초대 연구',description:''})])
 await call('rms_save_research',[JSON.stringify({...base(pi.other,pi.other),ownerId:pi.owner,name:'다른 연구',description:''})])
 await save('feedback',{...base('a8a8a8a8-a8a8-4a8a-8a8a-a8a8a8a8a8a8',pi.research),title:'공동 기록',body:'함께 보는 기록',status:'unprocessed'})
})
test('project invite: only permitted members can invite, table is closed to the browser',async()=>{
 await as(pi.owner)
 await failure(()=>db.query('select * from public.rms_project_invites'),'42501')
 await failure(()=>invite(1,'not-an-email'),'22023')
 await failure(()=>invite(1,'pi-owner@example.test'),'22023')
 await failure(()=>invite(1,'x@example.test','owner'),'22023')
 await failure(()=>inputCall('rms_project_invite_create',{researchId:pi.research,email:'x@example.test',role:'editor',tokenHash:'short'}),'22023')
 // 연구에 속하지 않은 계정과 허용되지 않은 계정은 초대할 수 없다
 await as(pi.editor);await failure(()=>invite(1,'x@example.test'),'42501');await failure(()=>invite(1,'x@example.test','advisor'),'42501')
 await failure(()=>call('rms_project_invite_list',[pi.research]),'42501')
 await as(pi.invitee);await failure(()=>invite(1,'x@example.test'),'42501')
 await db.exec('reset role;set role anon')
 await failure(()=>invite(1,'x@example.test'),'42501')
 await failure(()=>call('rms_project_invite_accept',[token(1)]),'42501')
 await failure(()=>call('rms_project_invite_email_result',[pi.research,'a','sent','b','']),'42501')
 await as(pi.owner);await failure(()=>call('rms_project_invite_email_result',[pi.research,'a','sent','b','']),'42501')
})
test('project invite: create stores only the hash, blocks duplicates, previews by token',async()=>{
 await as(pi.owner)
 const created=await invite(1,' PI-Invitee@Example.test ')
 assert.equal(created.email,'pi-invitee@example.test');assert.equal(created.status,'pending');assert.equal(created.emailStatus,'queued');assert.equal(created.role,'editor');assert.equal(created.researchName,'초대 연구')
 assert.ok(!JSON.stringify(created).includes(token(1)));assert.ok(!('tokenHash' in created))
 const row=(await admin(`select token_hash from public.rms_project_invites where id='${created.id}'`)).rows[0]
 assert.equal(row.token_hash,await hashOf(token(1)));assert.notEqual(row.token_hash,token(1))
 await as(pi.owner)
 await failure(()=>invite(2,'pi-invitee@example.test'),'22023')
 // 같은 이메일이라도 다른 연구에는 따로 초대할 수 있다
 assert.equal((await invite(3,'pi-invitee@example.test','editor',pi.other)).status,'pending')
 await db.exec('reset role;set role anon')
 const seen=await call('rms_project_invite_preview',[token(1)])
 assert.deepEqual([seen.email,seen.role,seen.status,seen.researchName,seen.invitedByName],['pi-invitee@example.test','editor','pending','초대 연구','owner'])
 assert.equal(await call('rms_project_invite_preview',[token(99)]),null)
 assert.equal(await call('rms_project_invite_preview',['short']),null)
 // 서버 함수(service_role)가 발송 결과를 적는다. 초대 상태는 그대로다.
 await db.exec('reset role;set role service_role')
 await call('rms_project_invite_email_result',[created.id,await hashOf(token(1)),'sent','re_123',null])
 await call('rms_project_invite_email_result',[created.id,await hashOf(token(77)),'failed',null,'stale'])
 await as(pi.owner)
 const list=await call('rms_project_invite_list',[pi.research])
 assert.equal(list.length,1);assert.deepEqual([list[0].status,list[0].emailStatus,list[0].canManage],['pending','sent',true])
})
test('project invite: accept needs the token and the invited email, then creates membership once',async()=>{
 // 수락 전: 초대받은 계정은 허용 목록에 없어 아무 기록도 못 본다
 await as(pi.invitee);await failure(()=>call('rms_bootstrap'),'42501')
 // 다른 이메일로 로그인한 사람은 토큰이 있어도 수락할 수 없다
 await as(pi.wrong);await failure(()=>call('rms_project_invite_accept',[token(1)]),'42501')
 await as(pi.editor);await failure(()=>call('rms_project_invite_accept',[token(1)]),'42501')
 await as(pi.invitee)
 await failure(()=>call('rms_project_invite_accept',[token(99)]),'22023')
 // 이메일 확인 전에는 수락할 수 없다
 await admin(`update auth.users set email_confirmed_at=null where id='${pi.invitee}'`);await as(pi.invitee)
 await failure(()=>call('rms_project_invite_accept',[token(1)]),'42501')
 await admin(`update auth.users set email_confirmed_at=now() where id='${pi.invitee}'`);await as(pi.invitee)
 const done=await call('rms_project_invite_accept',[token(1)])
 assert.deepEqual(done,{researchId:pi.research,role:'editor',already:false})
 // 같은 링크를 다시 열어도 결과가 같고 멤버십은 하나다
 assert.deepEqual(await call('rms_project_invite_accept',[token(1)]),{researchId:pi.research,role:'editor',already:true})
 const data=await call('rms_bootstrap')
 assert.deepEqual(data.researches.map(r=>r.id),[pi.research]);assert.equal(data.feedback.length,1)
 const members=(await admin(`select role,status from public.rms_members where research_id='${pi.research}' and user_id='${pi.invitee}'`)).rows
 assert.deepEqual(members,[{role:'editor',status:'active'}])
 // 초대받지 않은 다른 연구는 여전히 못 본다. 편집자가 된 뒤에도 공동연구자 초대는 소유자만 한다.
 await as(pi.invitee)
 await failure(()=>call('rms_project_invite_list',[pi.other]),'42501')
 await failure(()=>invite(4,'someone@example.test'),'42501')
 // 다른 사람은 이미 쓴 링크를 쓸 수 없다
 await as(pi.wrong);await failure(()=>call('rms_project_invite_accept',[token(1)]),'42501')
 await as(pi.owner)
 const list=await call('rms_project_invite_list',[pi.research]);assert.equal(list[0].status,'accepted')
 await failure(()=>call('rms_project_invite_revoke',[list[0].id]),'22023')
 await failure(()=>invite(5,'pi-invitee@example.test'),'22023')
})
test('project invite: revoked and expired links cannot be accepted; resend rotates the token',async()=>{
 await as(pi.owner)
 const a=await invite(10,'pi-wrong@example.test')
 // 편집자(초대한 사람도 소유자도 아님)는 남의 초대를 취소·재발송할 수 없다
 await as(pi.invitee);await failure(()=>call('rms_project_invite_revoke',[a.id]),'42501')
 await failure(async()=>inputCall('rms_project_invite_resend',{id:a.id,tokenHash:await hashOf(token(11))}),'42501')
 await as(pi.owner)
 // 방금 보낸 초대는 바로 다시 보낼 수 없다
 await failure(async()=>inputCall('rms_project_invite_resend',{id:a.id,tokenHash:await hashOf(token(11))}),'53400')
 await admin(`update public.rms_project_invites set last_sent_at=now()-interval '2 minutes',expires_at=now()-interval '1 hour' where id='${a.id}'`)
 // 만료: 미리보기는 expired, 수락은 거부
 await db.exec('reset role;set role anon');assert.equal((await call('rms_project_invite_preview',[token(10)])).status,'expired')
 await as(pi.wrong);await failure(()=>call('rms_project_invite_accept',[token(10)]),'22023')
 await as(pi.owner);assert.equal((await call('rms_project_invite_list',[pi.research])).find(x=>x.id===a.id).status,'expired')
 // 다시 보내면 새 토큰만 통하고 옛 토큰은 죽는다
 const again=await inputCall('rms_project_invite_resend',{id:a.id,tokenHash:await hashOf(token(11))})
 assert.deepEqual([again.status,again.sendCount,again.emailStatus],['pending',2,'queued'])
 await as(pi.wrong);await failure(()=>call('rms_project_invite_accept',[token(10)]),'22023')
 // 취소한 초대는 수락할 수 없고, 취소는 여러 번 해도 같다
 await as(pi.owner);assert.equal((await call('rms_project_invite_revoke',[a.id])).status,'revoked');assert.equal((await call('rms_project_invite_revoke',[a.id])).status,'revoked')
 await as(pi.wrong);await failure(()=>call('rms_project_invite_accept',[token(11)]),'22023')
 await failure(()=>call('rms_bootstrap'),'42501')
 await as(pi.owner);await failure(async()=>inputCall('rms_project_invite_resend',{id:a.id,tokenHash:await hashOf(token(12))}),'22023')
 // 취소 뒤에는 같은 이메일로 새로 초대할 수 있다. 재발송은 5번까지다.
 const b=await invite(13,'pi-wrong@example.test')
 await admin(`update public.rms_project_invites set send_count=5,last_sent_at=now()-interval '2 minutes' where id='${b.id}'`)
 await as(pi.owner);await failure(async()=>inputCall('rms_project_invite_resend',{id:b.id,tokenHash:await hashOf(token(14))}),'53400')
})
test('project invite: closes when the research is trashed or the inviter loses access',async()=>{
 await as(pi.owner)
 // 연구가 휴지통에 가면 열려 있던 초대는 수락할 수 없다
 const research=(await call('rms_bootstrap')).researches.find(r=>r.id===pi.research)
 const trashed=await call('rms_save_research',[JSON.stringify({...research,deletedAt:'2026-11-11T00:00:00Z'})])
 await db.exec('reset role;set role anon');assert.equal((await call('rms_project_invite_preview',[token(13)])).status,'closed')
 await as(pi.wrong);await failure(()=>call('rms_project_invite_accept',[token(13)]),'22023')
 await as(pi.owner);await call('rms_save_research',[JSON.stringify({...trashed,deletedAt:null})])
 // 초대한 계정이 중지되면 그 계정의 초대도 닫힌다
 await admin(`update public.rms_demo_accounts set active=false where user_id='${pi.owner}'`)
 await as(pi.wrong);await failure(()=>call('rms_project_invite_accept',[token(13)]),'22023')
 await admin(`update public.rms_demo_accounts set active=true where user_id='${pi.owner}'`)
 // 중지된 계정은 초대로 되살아나지 않는다
 await admin(`insert into public.rms_demo_accounts(user_id,active) values('${pi.wrong}',false)`)
 await as(pi.wrong);await failure(()=>call('rms_project_invite_accept',[token(13)]),'42501')
 await admin(`delete from public.rms_demo_accounts where user_id='${pi.wrong}'`)
 await as(pi.wrong);assert.equal((await call('rms_project_invite_accept',[token(13)])).already,false)
})
test('project invite: advisor role grants an account but no research membership',async()=>{
 // 활성 편집자도 지도교수는 초대할 수 있다(지도교수 목록 편집 권한과 같음)
 await as(pi.invitee)
 const adv=await invite(20,'pi-prof@example.test','advisor')
 assert.equal(adv.role,'advisor')
 await as(pi.prof)
 assert.deepEqual(await call('rms_project_invite_accept',[token(20)]),{researchId:pi.research,role:'advisor',already:false})
 const data=await call('rms_bootstrap')
 assert.equal(data.researches.length,0);assert.equal(data.feedback.length,0)
 assert.equal((await admin(`select count(*)::int as n from public.rms_members where user_id='${pi.prof}'`)).rows[0].n,0)
 await as(pi.prof);await failure(()=>call('rms_project_invite_list',[pi.research]),'42501')
 // 이미 마진을 쓰는 이메일은 지도교수로 다시 초대하지 않는다
 await as(pi.owner);await failure(()=>invite(21,'pi-prof@example.test','advisor'),'22023')
 // 초대한 편집자의 접근이 해제되면 그 사람이 보낸 초대도 닫힌다
 await as(pi.invitee);await invite(22,'later-prof@example.test','advisor')
 await as(pi.owner);await inputCall('rms_member_action',{researchId:pi.research,action:'remove',userId:pi.invitee})
 await db.exec('reset role;set role anon');assert.equal((await call('rms_project_invite_preview',[token(22)])).status,'closed')
})
test('project invite: daily sending limit per inviter',async()=>{
 await admin(`update public.rms_project_invites set last_sent_at=now()-interval '2 days' where invited_by='${pi.owner}'`)
 await as(pi.owner)
 for(let i=0;i<20;i++) await invite(100+i,`bulk${i}@example.test`,'editor',pi.other)
 await failure(()=>invite(130,'bulk-over@example.test','editor',pi.other),'53400')
})
test('project invite: permanent research deletion removes its invites',async()=>{
 await as(pi.owner)
 const research=(await call('rms_bootstrap')).researches.find(r=>r.id===pi.other)
 await call('rms_save_research',[JSON.stringify({...research,deletedAt:'2026-11-11T00:00:00Z'})])
 await inputCall('rms_purge_research',{researchId:pi.other,confirmationName:'다른 연구'})
 assert.equal((await admin(`select count(*)::int as n from public.rms_project_invites where research_id='${pi.other}'`)).rows[0].n,0)
})
test('R2 file registry: upload permission, secret-only register, versions accept R2 files, no direct access',async()=>{
 const secret='r2-test-secret-0123456789abcdef0123456789'
 await db.exec('reset role');await db.query("insert into public.rms_file_service(secret_sha256) values(encode(sha256(convert_to($1,'UTF8')),'hex'))",[secret])
 const outsider='e9e9e9e9-e9e9-4e9e-8e9e-e9e9e9e9e9e9'
 await db.query('insert into auth.users(id,email,email_confirmed_at) values($1,$2,now())',[outsider,'outsider@example.test']);await db.query('insert into public.rms_demo_accounts(user_id) values($1)',[outsider])
 const id='e8e8e8e8-e8e8-4e8e-8e8e-e8e8e8e8e8e8',path=`${ids.student}/${ids.research}/${id}.pdf`
 // anonymous, other account, professor cannot upload into the student's research
 await as(null);await db.exec('set role anon');await failure(()=>call('rms_file_can_upload',['research-files',path]),'42501');await failure(()=>call('rms_can_read_file',[v2.storagePath]),'42501')
 await as(outsider);assert.equal(await call('rms_file_can_upload',['research-files',path]),false)
 await as(ids.professor);assert.equal(await call('rms_file_can_upload',['research-files',path]),false)
 await as(ids.student);assert.equal(await call('rms_file_can_upload',['research-files',path]),true)
 assert.equal(await call('rms_file_can_upload',['research-files',`${ids.stranger}/${ids.research}/${id}.pdf`]),false)
 assert.equal(await call('rms_file_can_upload',['research-files',`${ids.student}/${ids.research}/${id}.exe`]),false)
 // browser cannot register or read the registry without the secret
 await failure(()=>call('rms_file_register',['wrong-secret-wrong-secret-wrong-secret',JSON.stringify({bucket:'research-files',name:path,size:400000000,mimetype:'application/pdf'})]),'42501')
 await failure(()=>db.query('select * from public.rms_file_objects'),'42501')
 await failure(()=>db.query('insert into public.rms_file_objects(bucket,name,size,mimetype) values($1,$2,1,$3)',['research-files',path,'application/pdf']),'42501')
 await failure(()=>save('versions',{...base(id),materialId:material.id,number:9,fileName:'large.pdf',storagePath:path,size:400000000,mimeType:'application/pdf'}),'22023')
 await call('rms_file_register',[secret,JSON.stringify({bucket:'research-files',name:path,size:400000000,mimetype:'application/pdf'})])
 assert.equal(await call('rms_file_can_upload',['research-files',path]),false,'no overwrite after upload')
 const version=await save('versions',{...base(id),materialId:material.id,number:9,fileName:'large.pdf',storagePath:path,size:400000000,mimeType:'application/pdf'})
 assert.ok(version.number>=1)
 assert.equal(await call('rms_can_read_file',[path]),true)
 await as(outsider);assert.equal(await call('rms_can_read_file',[path]),false)
 await as(ids.professor);assert.equal(await call('rms_can_read_file',[path]),false,'not shared with the professor')
 await failure(()=>call('rms_file_purge_list',['wrong-secret-wrong-secret-wrong-secret',ids.research,ids.student]),'42501')
 assert.equal(await call('rms_file_is_service'),false);await failure(()=>call('rms_file_list_service'),'42501')
 await db.exec('reset role');await db.exec('set role service_role');assert.equal(await call('rms_file_is_service'),true);assert.equal((await call('rms_file_list_service')).r2.length,1);await db.exec('reset role')
})

// ---- AI 크레딧: 월 20000, 예약→확정/반환, 원장, 접근 격리 ----
let creditRunSeq=0
const service=async()=>{await db.exec('reset role;set role service_role')}
const resetCredits=async()=>{await db.exec('reset role');await db.exec('delete from public.rms_ai_credit_holds;delete from public.rms_ai_credit_ledger;delete from public.rms_ai_credit_balances')}
const newRun=async(user=ids.student)=>{
 await db.exec('reset role');await db.query("update public.rms_ai_runs set created_at=now()-interval '2 days' where user_id=$1",[user])
 const id=`c0ffee00-0000-4000-8000-${String(++creditRunSeq).padStart(12,'0')}`;await service()
 await call('rms_ai_begin_v2',[user,ids.research,`credit-${id}`,id,'organize_meeting','test-model','minimal']);return id
}
const summary=async user=>{await as(user);return(await call('rms_ai_usage')).credits}
const reserve=async(run,amount,user=ids.student)=>{await service();return call('rms_ai_reserve_credits',[run,user,amount])}
const settle=async(run,amount,refund=false,usage={})=>{await service();return call('rms_ai_settle_credits',[run,amount,JSON.stringify(usage),refund])}
const ghost='99999999-0000-4000-8000-000000000000'
test('credits: browser, anonymous, professor and other accounts cannot reserve, settle, grant or read the tables',async()=>{
 await resetCredits();const run=await newRun()
 for(const role of ['student','professor','anon']){
  if(role==='anon'){await db.exec('reset role;set role anon')}else await as(ids[role])
  await failure(()=>call('rms_ai_reserve_credits',[run,ids.student,1]),'42501');await failure(()=>call('rms_ai_settle_credits',[run,1,'{}',false]),'42501')
  await failure(()=>call('rms_ai_credit_grant',[ids.student,1000,'x','k']),'42501');await failure(()=>call('rms_ai_credit_init',[ids.student]),'42501')
  await failure(()=>db.query('select * from public.rms_ai_credit_ledger'),'42501');await failure(()=>db.query('select * from public.rms_ai_credit_balances'),'42501')
  await failure(()=>call('rms_ai_credit_summary',[ids.student]),'42501')
 }
 await service();await failure(()=>reserve(run,1,ids.professor),'42501')
 await reserve(run,5);await settle(run,2,false,{model:'test-model',inputTokens:10,outputTokens:20})
 const mine=await summary(ids.student);assert.equal(mine.ledger.length,1)
 const theirs=await summary(ids.professor);assert.equal(theirs.balance,20000);assert.deepEqual(theirs.ledger,[]);assert.equal(theirs.used,0)
 await db.exec('reset role;set role anon');await failure(()=>call('rms_ai_usage'),'42501')
})
test('credits: usage keeps the old fields and reports balance, allowance, reserved, used, resetsAt and ledger',async()=>{
 await resetCredits();await as(ids.student);const usage=await call('rms_ai_usage')
 for(const key of ['total','complete','failed','running','cancelled','limit','windowHours'])assert.ok(key in usage,key)
 const c=usage.credits;assert.equal(c.allowance,20000);assert.equal(c.balance,20000);assert.equal(c.reserved,0);assert.equal(c.used,0);assert.deepEqual(c.ledger,[])
 const now=new Date();assert.equal(new Date(c.resetsAt).getTime(),Date.UTC(now.getUTCFullYear(),now.getUTCMonth()+1,1))
 await service();assert.equal((await call('rms_ai_credit_init',[ids.student])).balance,20000);await failure(()=>call('rms_ai_credit_init',[ghost]),'42501')
})
test('credits: reserve is idempotent, settle rounds up to 0.001 once, late or repeated results never charge twice',async()=>{
 await resetCredits();const run=await newRun();await service()
 assert.equal(await reserve(run,12.5),true);assert.equal(await reserve(run,12.5),true);await failure(()=>reserve(run,13),'55000')
 let c=await summary(ids.student);assert.equal(c.reserved,12.5);assert.equal(c.balance,19987.5)
 await service();assert.equal(await settle(run,3.0004,false,{inputTokens:100}),true)
 c=await summary(ids.student);assert.equal(c.used,3.001);assert.equal(c.reserved,0);assert.equal(c.balance,19996.999)
 await service();assert.equal(await settle(run,50),false);assert.equal(await settle(run,0,true),false);assert.equal(await reserve(run,12.5),false)
 c=await summary(ids.student);assert.equal(c.used,3.001);assert.equal(c.ledger.length,1)
 assert.deepEqual([c.ledger[0].kind,c.ledger[0].amount,c.ledger[0].runId,c.ledger[0].model],['charge',-3.001,run,'test-model']);assert.ok(c.ledger[0].id&&c.ledger[0].createdAt)
 assert.equal(await settle('c0ffee00-0000-4000-8000-ffffffffffff',1),false)
 for(const bad of [0,-1,null])await failure(()=>reserve(run,bad),'22023');await failure(()=>settle(run,-1),'22023')
})
test('credits: refund returns the whole hold once; a late result after a refund or cancellation is ignored',async()=>{
 await resetCredits();const run=await newRun();await service();await reserve(run,100)
 assert.equal(await settle(run,0,true),true);let c=await summary(ids.student);assert.equal(c.balance,20000);assert.equal(c.used,0);assert.equal(c.ledger[0].kind,'refund')
 await service();assert.equal(await settle(run,40),false);assert.equal((await summary(ids.student)).used,0)
 const cancelled=await newRun();await service();await reserve(cancelled,50);await as(ids.student);await call('rms_cancel_ai',[cancelled])
 await service();assert.equal((await summary(ids.student)).reserved,50)
 assert.equal(await settle(cancelled,12),true);assert.equal(await settle(cancelled,12),false);assert.equal((await summary(ids.student)).used,12)
 const before=await newRun();await as(ids.student);await call('rms_cancel_ai',[before]);await service();await failure(()=>reserve(before,5),'57014')
})
test('credits: insufficient balance is rejected and parallel reserves cannot exceed the allowance',async()=>{
 await resetCredits();const runs=[await newRun(),await newRun(),await newRun()];await service()
 const results=await Promise.allSettled(runs.map(r=>reserve(r,9000)))
 assert.equal(results.filter(x=>x.status==='fulfilled'&&x.value===true).length,2)
 const refused=results.find(x=>x.status==='rejected');assert.equal(refused.reason.code,'P0001')
 let c=await summary(ids.student);assert.equal(c.reserved,18000);assert.equal(c.balance,2000)
 const last=await newRun();await service();assert.equal(await reserve(last,2000),true);const tiny=await newRun();await service();await failure(()=>reserve(tiny,0.001),'P0001')
 await service();for(const r of [...runs,last])await settle(r,0,true)
 await service();const dup=await newRun();await service()
 const twice=await Promise.all([reserve(dup,10),reserve(dup,10)]);assert.deepEqual(twice,[true,true]);assert.equal((await summary(ids.student)).reserved,10)
 await service();const both=await Promise.all([settle(dup,4),settle(dup,0,true)]);assert.equal(both.filter(Boolean).length,1)
 await service();assert.equal(await db.query('select count(*)::int n from public.rms_ai_credit_ledger where run_id=$1 and kind<>$2',[dup,'reserve']).then(x=>x.rows[0].n),1)
})
test('credits: a result larger than the hold only charges what remains and never makes the balance negative',async()=>{
 await resetCredits();const run=await newRun();await service();await reserve(run,10)
 await db.exec('reset role');await db.exec("update public.rms_ai_credit_balances set monthly_used=19990");await service()
 assert.equal(await settle(run,25),true);const c=await summary(ids.student)
 assert.equal(c.used,20000);assert.equal(c.balance,0);assert.equal(c.reserved,0);assert.equal(c.ledger[0].amount,-10)
 await db.exec('reset role');assert.equal(Number((await db.query("select usage->>'clamped' as c from public.rms_ai_credit_ledger where run_id=$1 and kind='charge'",[run])).rows[0].c),15)
})
test('credits: on the 1st (UTC) usage resets without carry-over, an old hold settles to its own month, grants stay',async()=>{
 await resetCredits();await service();await call('rms_ai_credit_grant',[ids.student,700,'운영 지급','g-reset'])
 const old=await newRun();await service();await reserve(old,100)
 await db.exec('reset role');await db.exec("update public.rms_ai_credit_balances set period_start=period_start-interval '1 month',monthly_used=5000;update public.rms_ai_credit_holds set period_start=period_start-interval '1 month'")
 let c=await summary(ids.student);assert.equal(c.used,0);assert.equal(c.reserved,0);assert.equal(c.balance,20700);assert.equal(c.grant,700)
 const fresh=await newRun();await service();assert.equal(await reserve(fresh,200),true)
 assert.equal(await settle(old,40),true);c=await summary(ids.student);assert.equal(c.used,0);assert.equal(c.reserved,200);assert.equal(c.balance,20500)
 await service();assert.equal(await settle(fresh,150),true);c=await summary(ids.student);assert.equal(c.used,150);assert.equal(c.balance,20550)
 assert.equal(c.ledger.filter(x=>x.runId===old).length,1)
})
test('credits: operator grants are a separate balance, applied after the monthly allowance and idempotent by key',async()=>{
 await resetCredits();await service()
 let g=await call('rms_ai_credit_grant',[ids.student,500.0004,'운영 지급','promo-1']);assert.equal(g.grant,500.001)
 g=await call('rms_ai_credit_grant',[ids.student,500,'재시도','promo-1']);assert.equal(g.grant,500.001);assert.equal(g.balance,20500.001)
 await failure(()=>call('rms_ai_credit_grant',[ids.student,0,'x','k']),'22023');await failure(()=>call('rms_ai_credit_grant',[ghost,10,'x','k2']),'42501')
 const run=await newRun();await service();await db.exec('reset role');await db.exec('update public.rms_ai_credit_balances set monthly_used=19990');await service()
 assert.equal(await reserve(run,100),true);let c=await summary(ids.student);assert.equal(c.reserved,100);assert.equal(c.balance,410.001)
 await service();assert.equal(await settle(run,95),true);c=await summary(ids.student);assert.equal(c.used,20000);assert.equal(c.grant,415.001);assert.equal(c.balance,415.001);assert.equal(c.reserved,0)
})
test('credits: the old 24-hour 100-run limit is gone but the per-minute safety limit stays',async()=>{
 await db.exec('reset role');await db.query("update public.rms_ai_runs set created_at=now()-interval '2 days' where user_id=$1",[ids.student]);await db.query("insert into public.rms_ai_runs(user_id,research_id,input_hash,status,created_at) select $1,$2,'bulk-'||g,'complete',now()-interval '2 hours' from generate_series(1,101) g",[ids.student,ids.research])
 await service();const id=await call('rms_ai_begin',[ids.student,ids.research,'after-bulk']);assert.ok(id)
 for(let i=0;i<5;i++)await call('rms_ai_begin',[ids.student,ids.research,`burst-${i}`]);await failure(()=>call('rms_ai_begin',[ids.student,ids.research,'burst-6']),'P0001')
})
test('credits: operators can list stale unsettled holds, browsers cannot',async()=>{
 await resetCredits();await service()
 const stale=await newRun();await service();await reserve(stale,50)
 const done=await newRun();await service();await reserve(done,60);await settle(done,10)
 await db.exec('reset role');await db.query("update public.rms_ai_credit_holds set created_at=now()-interval '1 hour' where run_id in($1,$2)",[stale,done])
 const fresh=await newRun();await service();await reserve(fresh,70)
 await service();const rows=(await db.query('select * from public.rms_ai_credit_unresolved()')).rows
 assert.deepEqual(rows.map(r=>r.run_id),[stale]);assert.equal(Number(rows[0].reserved),50)
 await as(ids.student);await failure(()=>db.query('select * from public.rms_ai_credit_unresolved()'),'42501')
})
test('inline_edit mode runs without saving ai_candidates and enforces per-run limits',async()=>{
 await db.exec('reset role');await db.query("update public.rms_ai_runs set created_at=now()-interval '2 days' where user_id=$1",[ids.student]);
 const run='b1111111-1111-4111-8111-111111111111';
 await service();
 await call('rms_ai_begin_v2',[ids.student,ids.research,'inline-edit-input',run,'inline_edit','test-model','minimal']);
 await failure(()=>call('rms_ai_begin_v2',[ids.student,ids.research,'inline-edit-input','b2222222-2222-4222-8222-222222222222','inline_edit','test-model','minimal']),'55000');
 assert.equal(await call('rms_ai_finish_v2',[run,'complete',JSON.stringify({candidates:[]}),'[]',null]),true);
 await as(ids.student);const data=await call('rms_bootstrap');
 assert.ok(!data.aiCandidates.some(c=>c.runId===run));
 assert.equal(data.aiRuns.find(r=>r.id===run).status,'complete');
})
test('credits: one-trip start and complete keep the same rules as the separate calls (speed work 5-2·5-4)',async()=>{
 await resetCredits();await db.exec('reset role');await db.query("update public.rms_ai_runs set created_at=now()-interval '2 days' where user_id=$1",[ids.student])
 const start=async(id,amount)=>{await service();return call('rms_ai_start',[ids.student,ids.research,`fast-${id}`,id,'ask_research','test-model','low',amount])}
 const complete=async(id,amount,output={answer:'OK',candidates:[]})=>{await service();return call('rms_ai_complete',[id,amount,JSON.stringify({inputTokens:10}),JSON.stringify(output),'[]'])}
 // 브라우저·익명은 부를 수 없음
 const a='c0ffee00-0000-4000-8000-0000000fa001'
 await as(ids.student);await failure(()=>call('rms_ai_start',[ids.student,ids.research,'x',a,'ask_research','m','low',1]),'42501')
 await failure(()=>call('rms_ai_complete',[a,1,'{}','{}','[]']),'42501')
 // 시작+예약 → 정산+결과 저장
 assert.deepEqual(await start(a,10),{run_id:a,held:true});assert.equal((await summary(ids.student)).reserved,10)
 const done=await complete(a,2.5);assert.deepEqual([done.settled,done.closed,done.accepted,Number(done.charged)],[true,true,true,2.5])
 let c=await summary(ids.student);assert.equal(c.used,2.5);assert.equal(c.reserved,0)
 await as(ids.student);assert.equal((await call('rms_ai_run_result',[a])).status,'complete')
 // 두 번 끝내도 다시 차감하지 않음
 const again=await complete(a,9);assert.deepEqual([again.closed,again.accepted],[false,false]);assert.equal((await summary(ids.student)).used,2.5)
 // 예약 오류는 실행 기록을 남기고 코드로 돌려줌
 const b='c0ffee00-0000-4000-8000-0000000fa002'
 const blocked=await start(b,0);assert.equal(blocked.run_id,b);assert.equal(blocked.held,false);assert.equal(blocked.error_code,'22023')
 await as(ids.student);assert.equal((await call('rms_ai_run_result',[b])).status,'running')
 // 시작 단계 오류(중복 실행 번호)는 그대로 올라옴
 await failure(()=>start(a,10),'55000')
 // [중단]한 실행: 실제 사용량은 정산하되 결과는 받지 않음
 const d='c0ffee00-0000-4000-8000-0000000fa003'
 await start(d,10);await as(ids.student);await call('rms_cancel_ai',[d])
 const late=await complete(d,1);assert.deepEqual([late.settled,late.closed,late.accepted],[true,true,false])
 // 결과 저장이 실패해도(너무 큰 결과) 정산은 되돌리지 않음
 const e='c0ffee00-0000-4000-8000-0000000fa004'
 await start(e,10);const big=await complete(e,1,{answer:'x'.repeat(300000)})
 assert.deepEqual([big.closed,big.accepted,big.finish_error],[true,false,'22023']);await as(ids.student);assert.equal((await call('rms_ai_run_result',[e])).status,'running')
})

test('Wave 2 Slice 1: new materials default to private, keep existing shared visibility, and enforce role-based file access',async()=>{
 const coauthor='d1111111-1111-4111-8111-111111111111'
 await db.exec('reset role')
 await db.query('insert into auth.users(id,email,email_confirmed_at,raw_user_meta_data) values($1,$2,now(),$3)',[coauthor,'coauthor-w2@example.test',JSON.stringify({name:'coauthor'})])
 await db.query('insert into public.rms_demo_accounts(user_id) values($1)',[coauthor])
 await as(ids.student)
 await inputCall('rms_member_action',{action:'invite',researchId:ids.research,email:'coauthor-w2@example.test'})
 await as(coauthor)
 await inputCall('rms_member_action',{action:'accept',researchId:ids.research})

 // 1) 신규 Material은 visibility 미지정 시 private로 저장되고, 버전도 부모 private를 상속한다
 await as(ids.student)
 const privMatId='d2222222-2222-4222-8222-222222222222'
 const privVerId='d3333333-3333-4333-8333-333333333333'
 const privPath=`${ids.student}/${ids.research}/${privVerId}.pdf`
 const privMat=await save('materials',{...base(privMatId),title:'비공개 선행연구',type:'reference',typeExplicit:true})
 assert.equal(privMat.visibility,'private')
 await db.query('insert into storage.objects(bucket_id,name,metadata) values($1,$2,$3)',['research-files',privPath,JSON.stringify({size:2048,mimetype:'application/pdf'})])
 const privVer=await save('versions',{...base(privVerId),materialId:privMatId,number:0,fileName:'private_paper.pdf',storagePath:privPath,size:2048,mimeType:'application/pdf'})
 assert.equal(privVer.number,1)

 // 2) 명시적으로 shared로 저장한 Material은 수정 시 visibility 생략해도 shared를 유지한다
 const sharedMatId='d4444444-4444-4444-8444-444444444444'
 const sharedVerId='d5555555-5555-4555-8555-555555555555'
 const sharedPath=`${ids.student}/${ids.research}/${sharedVerId}.pdf`
 let sharedMat=await save('materials',{...base(sharedMatId),title:'기존 공유 자료',type:'reference',visibility:'shared'})
 assert.equal(sharedMat.visibility,'shared')
 await db.query('insert into storage.objects(bucket_id,name,metadata) values($1,$2,$3)',['research-files',sharedPath,JSON.stringify({size:2048,mimetype:'application/pdf'})])
 await save('versions',{...base(sharedVerId),materialId:sharedMatId,number:0,fileName:'shared_paper.pdf',storagePath:sharedPath,size:2048,mimeType:'application/pdf'})
 const updatedShared=await save('materials',{...sharedMat,title:'기존 공유 자료 (제목 수정)',visibility:undefined})
 assert.equal(updatedShared.visibility,'shared')

 // 3) 공동연구자는 shared 자료(메타+파일)만 읽을 수 있고, 타인의 private 자료(메타+파일)는 차단되며 visibility 변경도 거부된다
 await as(coauthor)
 assert.equal(await call('rms_can_read_record',[privMatId]),false)
 assert.equal(await call('rms_can_read_record',[privVerId]),false)
 assert.equal(await call('rms_can_read_file',[privPath]),false)
 assert.equal(await call('rms_can_read_record',[sharedMatId]),true)
 assert.equal(await call('rms_can_read_record',[sharedVerId]),true)
 assert.equal(await call('rms_can_read_file',[sharedPath]),true)
 await failure(()=>save('materials',{...updatedShared,visibility:'private'}),'42501')

 // 4) 공유 미팅에 private 자료 버전을 연결해도 공동연구자의 파일 접근 권한은 확대되지 않는다
 await as(ids.student)
 const sharedMeetingId='d6666666-6666-4666-8666-666666666666'
 await save('meetings',{...base(sharedMeetingId),title:'공유 미팅',date:null,time:null,status:'preparing',goal:'',memo:'',memoRevision:1,visibility:'shared',taskIds:[],versionIds:[privVerId],questionIds:[]})
 await as(coauthor)
 assert.equal(await call('rms_can_read_record',[sharedMeetingId]),true)
 assert.equal(await call('rms_can_read_record',[privVerId]),false)
 assert.equal(await call('rms_can_read_file',[privPath]),false)
 // 4-1) 2026-12-05 통합 검수 QA-04: 공동연구자가 그 공유 미팅의 메모를 고쳐 저장할 수 있어야 한다(연결은 그대로)
 const sharedMeeting=(await call('rms_bootstrap')).meetings.find(m=>m.id===sharedMeetingId)
 assert.ok(sharedMeeting,'공동연구자에게 공유 미팅이 보여야 한다')
 const savedByCoauthor=await save('meetings',{...sharedMeeting,memo:'공동연구자가 덧붙인 메모'})
 assert.equal(savedByCoauthor.memo,'공동연구자가 덧붙인 메모')
 assert.deepEqual(savedByCoauthor.versionIds,[privVerId])
 // 연결을 새로 바꾸는 것은 여전히 막는다: 공동연구자가 못 읽는 버전을 새로 붙일 수 없다
 await failure(()=>save('meetings',{...savedByCoauthor,versionIds:[privVerId,'d0000000-0000-4000-8000-00000000dead']}),'22023')

 // 5) private 자료로 교수 검토 스냅샷을 공유해도 지정 교수만 스냅샷 파일을 읽을 수 있고, 원본 Material은 private 유지
 await as(ids.student)
 const privResId='d7777777-7777-4777-8777-777777777777'
 await save('results',{...base(privResId),title:'비공개 자료 검토 제출',description:'제출 본문',feedbackIds:[],taskIds:[],kind:'document',versionId:privVerId,location:'1쪽'})
 await inputCall('rms_create_review',{researchId:ids.research,title:'비공개 자료 검토 요청',professorEmail:'professor@example.test',resultIds:[privResId]})
 await as(ids.professor)
 assert.equal(await call('rms_can_read_file',[privPath]),true)
 assert.equal(await call('rms_can_read_record',[privMatId]),false)
 await as(coauthor)
 assert.equal(await call('rms_can_read_record',[privMatId]),false)
 assert.equal(await call('rms_can_read_file',[privPath]),false)

 // 6) 동시 수정 낙관적 잠금(PT409)과 동일 버전 재시도 멱등성 확인
 await as(ids.student)
 const staleMat=updatedShared
 const newerMat=await save('materials',{...staleMat,title:'최신 제목'})
 assert.equal(newerMat.title,'최신 제목')
 await failure(()=>save('materials',{...staleMat,title:'오래된 창의 제목'}),'PT409')
 const retryVer=await save('versions',{...privVer,createdAt:'2026-01-01T00:00:00Z',updatedAt:'2026-01-01T00:00:00Z'})
 assert.equal(retryVer.id,privVer.id)
 assert.equal(retryVer.number,1)
})

test('review sender permissions follow the current recipient and preserve rounds after sharing stops', async () => {
 const invite = email => inputCall('rms_member_action', {action:'invite', researchId:ids.research, email})
 const accept = () => inputCall('rms_member_action', {action:'accept', researchId:ids.research})
 await as(ids.student)
 await invite('professor@example.test')
 await invite('next@example.test')
 const result = await save('results', {
  ...base('bfafabab-abab-4bab-8bab-abababababac'),
  kind:'other', title:'인용문 수정', description:'인용문을 추가했어요.',
  feedbackIds:[], taskIds:[], location:'', visibility:'shared',
 })
 const shared = await inputCall('rms_create_review', {
  researchId:ids.research, title:'공동편집 연구 검토', professorEmail:'professor@example.test', resultIds:[result.id],
 })
 const initial = await call('rms_bootstrap')
 const item = initial.reviewItems.find(entry => entry.requestId === shared.id)
 const firstRound = initial.rounds.find(entry => entry.itemId === item.id)
 const recheck = {
  requestId:shared.id, itemId:item.id, resultId:result.id, requestKey:'bfafabab-abab-4bab-8bab-abababababab',
 }
 const setSharing = (status, professorEmail) =>
  inputCall('rms_set_sharing', {requestId:shared.id, status, professorEmail})

 await as(ids.professor)
 await accept()
 assert.equal(await call('rms_can_edit_research', [ids.research]), true)
 await failure(() => setSharing('shared', 'next@example.test'), '42501')
 await failure(() => setSharing('stopped'), '42501')
 await failure(() => inputCall('rms_recheck', recheck), '42501')
 const firstResponse = await inputCall('rms_respond', {
  roundId:firstRound.id, result:'changes_requested', comment:'인용문을 보완해 주세요.',
 })
 const firstComment = await inputCall('rms_comment', {roundId:firstRound.id, body:'참고할 자료를 남겨요.'})

 await db.exec('reset role')
 await db.query("select set_config('request.jwt.claim.sub','',false)")
 await db.exec('set role anon')
 await failure(() => setSharing('stopped'), '42501')
 await failure(() => inputCall('rms_recheck', recheck), '42501')
 await as(ids.newProfessor)
 await failure(() => setSharing('stopped'), '42501')
 await failure(() => inputCall('rms_recheck', recheck), '42501')
 await accept()
 const revised = await save('results', {...result, description:'인용문에 출처를 달았어요.'})
 const secondRound = await inputCall('rms_recheck', recheck)
 assert.equal(secondRound.number, 2)
 assert.equal(secondRound.description, revised.description)
 assert.equal((await inputCall('rms_recheck', recheck)).id, secondRound.id)

 await as(ids.student)
 await setSharing('shared', 'next@example.test')
 await as(ids.newProfessor)
 await failure(() => inputCall('rms_recheck', recheck), '42501')
 await as(ids.professor)
 await setSharing('stopped')
 const stopped = await call('rms_bootstrap')
 assert.equal(stopped.reviews.find(entry => entry.id === shared.id).status, 'stopped')
 const rounds = stopped.rounds.filter(entry => entry.itemId === item.id)
 assert.deepEqual(rounds.map(entry => entry.id), [firstRound.id, secondRound.id])
 assert.deepEqual(rounds[0], firstRound)
 assert.deepEqual(stopped.responses.find(entry => entry.roundId === firstRound.id), firstResponse)
 assert.equal(stopped.comments.find(entry => entry.id === firstComment.id).body, firstComment.body)

 await as(ids.newProfessor)
 assert.equal(await call('rms_can_edit_research', [ids.research]), true)
 assert.equal(await call('rms_can_read_request', [shared.id]), false)
 assert.equal(await call('rms_can_read_round', [firstRound.id]), false)
 const recipient = await call('rms_bootstrap')
 assert.ok(!recipient.reviews.some(entry => entry.id === shared.id))
 assert.ok(!recipient.rounds.some(entry => entry.requestId === shared.id))
 await failure(() => inputCall('rms_respond', {roundId:secondRound.id, result:'confirmed'}), '42501')
})

test('scholar cache exposes only public metadata to signed-in users and accepts service writes', async () => {
  await db.exec('reset role; set role service_role')
  await db.query("insert into public.rms_work_cache(doi,csl_json,source) values('10.1234/test','{\"title\":\"Public title\"}','doi')")
  await failure(() => db.query("insert into public.rms_work_cache(doi,csl_json,source) values('10.1234/UPPER','{}','doi')"), '23514')
  for (const user of [ids.student, ids.professor, ids.stranger]) {
    await as(user)
    const { rows } = await db.query('select doi,csl_json from public.rms_work_cache')
    assert.deepEqual(rows, [{ doi: '10.1234/test', csl_json: { title: 'Public title' } }])
    await failure(() => db.query("update public.rms_work_cache set source='openalex'"), '42501')
    await failure(() => db.query("insert into public.rms_work_cache(doi,csl_json,source) values('10.1234/other','{}','doi')"), '42501')
  }
  await as(null)
  assert.equal((await db.query('select doi from public.rms_work_cache')).rows.length, 0)
  await db.exec('reset role; set role anon')
  await failure(() => db.query('select doi from public.rms_work_cache'), '42501')
})

test('scholar quota supports 30 reservations per user and prevents browser access', async () => {
  await db.exec('reset role; set role service_role')
  await Promise.all(Array.from({ length: 35 }, () => call('rms_take_scholar_search', [ids.student]))).then((results) => {
    assert.equal(results.filter(Boolean).length, 30)
    assert.equal(results.filter((result) => result === false).length, 5)
  })
  assert.equal(await call('rms_take_scholar_search', [ids.professor]), true)
  await db.exec('reset role')
  const { rows } = await db.query("select user_id,searches, day = (now() at time zone 'Asia/Seoul')::date as today from public.rms_scholar_usage order by user_id")
  assert.deepEqual(rows, [{ user_id: ids.student, searches: 30, today: true }, { user_id: ids.professor, searches: 1, today: true }])
  await db.query('update public.rms_scholar_usage set day = day - 1 where user_id = $1', [ids.student])
  await db.exec('set role service_role')
  assert.equal(await call('rms_take_scholar_search', [ids.student]), true)
  for (const user of [ids.student, ids.professor, ids.stranger]) {
    await as(user)
    await failure(() => call('rms_take_scholar_search', [ids.student]), '42501')
    await failure(() => db.query('select * from public.rms_scholar_usage'), '42501')
    await failure(() => db.query('update public.rms_scholar_usage set searches = 1'), '42501')
  }
  await db.exec('reset role; set role anon')
  await failure(() => call('rms_take_scholar_search', [ids.student]), '42501')
})

test('reference material preserves work metadata through save, update and bootstrap', async () => {
  await as(ids.student)
  const id = '15151515-1515-4515-8515-151515151515'
  const work = {
    doi: '10.1234/test', cacheDoi: '10.1234/test', cslJson: { title: 'Public title' },
    oa: { url: 'https://example.test/paper', source: 'unpaywall', license: 'cc-by' },
    verifiedAt: '2026-12-03T00:00:00Z',
  }
  const saved = await save('materials', { ...base(id), type: 'reference', title: 'Public title', work })
  assert.equal(saved.visibility, 'private')
  assert.deepEqual(saved.work, work)
  await save('materials', { ...saved, title: 'Public title (edited)' })
  assert.deepEqual((await call('rms_bootstrap')).materials.find((entry) => entry.id === id).work, work)
  await as(ids.professor)
  assert.equal((await call('rms_bootstrap')).materials.some((entry) => entry.id === id), false)
})

test('citation checks require a readable document and stay private to their author', async () => {
  await as(ids.student)
  const documentId = '4a3cb7d6-4677-4956-9bd1-5821be195c58'
  const versionId = '2e65dd72-1a58-45c8-84c5-d1852a3c86c2'
  const checkId = 'a0347480-62e3-4b8e-942a-c4d95a09aa23'
  const text = 'References\nLee, J. (2024). Citation study.'
  const content = {type: 'doc', content: []}
  await save('documents', {...base(documentId), title: 'Citation manuscript', type: 'manuscript', visibility: 'shared', content, text})
  await save('documentVersions', {...base(versionId), documentId, title: 'Citation manuscript', content, text})
  const value = {...base(checkId), documentId, versionId, entryText: 'Lee, J. (2024). Citation study.', entryHash: '7a90cae8', entryIndex: 0, checkedAt: '2026-12-03T00:00:00Z', bib: {verdict: 'match', fields: [], source: 'crossref'}}
  await failure(() => save('citationChecks', {...value, documentId: ids.material}), '22023')
  const saved = await save('citationChecks', {...value, visibility: 'shared'})
  assert.equal(saved.visibility, 'private')
  assert.equal((await call('rms_bootstrap')).citationChecks.find(row => row.id === checkId).versionId, versionId)
  const uncitedId = '99aadf82-23bf-4bd3-b453-b283130c9f65'
  const uncitedValue = {
    ...base(uncitedId), documentId, versionId: null, visibility: 'private',
    createdBy: ids.student, updatedBy: ids.student, entryIndex: 0,
    entryText: 'citation_uncited', entryHash: '11224455', checkedAt: value.checkedAt,
    bib: {verdict: 'excluded', fields: []},
    uncited: {
      scope: 'full', sentenceCount: 1, totalCount: 1, revision: 1,
      rows: [{index: 1, reason: 'causal', note: 'Check the source.', text: 'Writing tools halve the time.', hash: '0a0b0c0d'}],
    },
  }
  const uncited = await save('citationChecks', uncitedValue)
  assert.deepEqual(await save('citationChecks', uncitedValue), uncited)
  assert.deepEqual((await call('rms_bootstrap')).citationChecks.find(row => row.id === uncitedId).uncited, uncitedValue.uncited)
  for (const id of [ids.professor, ids.stranger, null]) {
    await as(id)
    if (id) assert.equal((await call('rms_bootstrap')).citationChecks.some(row => [checkId, uncitedId].includes(row.id)), false)
    await failure(() => save('citationChecks', value), '42501')
  }
})
test('citation summary rides along on a review only in sanitized form',async()=>{
 await as(ids.student)
 const counts={match:3,mismatch:1,'not-found':1,excluded:0,unverified:0}
 const base={researchId:ids.research,title:'인용 요약 검토',professorEmail:'professor@example.test',resultIds:[resultB.id]}
 const request=await inputCall('rms_create_review',{...base,citationSummary:{documentTitle:' 2장 원고 ',checkedAt:'2026-12-03T01:00:00.000Z',counts,rows:[{entry:'Kim, J. (2020). Missing paper.',verdict:'not-found',extra:'x'}],documentId:'secret'}})
 assert.deepEqual(request.citationSummary,{documentTitle:'2장 원고',checkedAt:'2026-12-03T01:00:00.000Z',counts,rows:[{entry:'Kim, J. (2020). Missing paper.',verdict:'not-found'}]})
 const plain=await inputCall('rms_create_review',{...base,title:'요약 없는 검토'});assert.equal(plain.citationSummary,undefined)
 await failure(()=>inputCall('rms_create_review',{...base,title:'잘못된 요약',citationSummary:{counts:{...counts,match:-1}}}),'22023')
 await failure(()=>inputCall('rms_create_review',{...base,title:'잘못된 항목',citationSummary:{counts,rows:[{entry:'x',verdict:'match'}]}}),'22023')
 await as(ids.professor);const seen=(await call('rms_bootstrap')).reviews.find(x=>x.id===request.id)
 assert.equal(seen.citationSummary.rows.length,1);assert.equal(seen.citationSummary.documentId,undefined)
})
test('comparisons are private to their author and validated',async()=>{
 await as(ids.student)
 const save=value=>call('rms_save_record',['comparisons',value])
 const value={id:'abcdef01-2345-4678-89ab-cdef01234567',researchId:ids.research,title:'선행연구 비교',columns:[{id:'k1',name:'연구 방법',instruction:''}],rows:[],createdBy:ids.student}
 const saved=await save(value);assert.equal(saved.visibility,'private')
 await failure(()=>save({...value,id:'abcdef01-2345-4678-89ab-cdef01234568',columns:[]}),'22023')
 assert.equal((await call('rms_bootstrap')).comparisons.length,1)
 await as(ids.professor);assert.equal(((await call('rms_bootstrap')).comparisons??[]).length,0)
})
// QA-32: 겸직 교수(연구 편집자 + 받는 교수)는 공유가 중지되면 요청을 못 보지만, 그 수정 결과가
// '요청 전'으로 보이지 않도록 결과 id와 상태만 받는다. 학생·다른 사람·익명에게는 해당 없음.
test('dual-role professor learns which results sit in a stopped request without reading it',async()=>{
 await as(ids.student)
 const result=await save('results',{...base('cdcdcdcd-cdcd-4dcd-8dcd-cdcdcdcdcdcd'),kind:'other',title:'겸직 확인용 수정 결과',description:'표를 정리했어요.',feedbackIds:[],taskIds:[],location:'',visibility:'shared'})
 const review=await inputCall('rms_create_review',{researchId:ids.research,title:'겸직 교수 검토',professorEmail:'professor@example.test',resultIds:[result.id]})
 await as(ids.professor)
 assert.equal(await call('rms_can_edit_research',[ids.research]),true)
 assert.ok(!(await call('rms_hidden_review_results')).some(x=>x.resultId===result.id))
 await as(ids.student)
 await inputCall('rms_set_sharing',{requestId:review.id,status:'stopped'})
 assert.deepEqual(await call('rms_hidden_review_results'),[])
 await as(ids.professor)
 const data=await call('rms_bootstrap')
 assert.ok(!data.reviews.some(x=>x.id===review.id))
 assert.ok(!data.reviewItems.some(x=>x.resultId===result.id))
 const hidden=await call('rms_hidden_review_results')
 assert.deepEqual(hidden.find(x=>x.resultId===result.id),{resultId:result.id,status:'stopped'})
 assert.ok(!JSON.stringify(hidden).includes('겸직 교수 검토'))
 await as(ids.stranger);assert.deepEqual(await call('rms_hidden_review_results'),[])
 await db.exec('reset role');await db.query("select set_config('request.jwt.claim.sub','',false)");await db.exec('set role anon')
 await assert.rejects(()=>call('rms_hidden_review_results'))
 await as(ids.student);await inputCall('rms_set_sharing',{requestId:review.id,status:'shared'})
 await as(ids.professor);assert.ok(!(await call('rms_hidden_review_results')).some(x=>x.resultId===result.id))
})
test('only the sending side can set a professor suggestion status (QA-66)',async()=>{
 await as(ids.student)
 const request=await inputCall('rms_create_review',{researchId:ids.research,title:'수정 제안 처리 검토',professorEmail:'professor@example.test',resultIds:[resultB.id]})
 const round=(await call('rms_bootstrap')).rounds.find(x=>x.requestId===request.id)
 await as(ids.professor)
 const suggestion=await inputCall('rms_comment',{roundId:round.id,body:'[p.1 @ 10%,10%][suggest]\n수정 제안: 참여자들은 → 연구 참여자는\n{"quote":"참여자들은","replacement":"연구 참여자는"}'})
 await failure(()=>inputCall('rms_comment',{roundId:round.id,parentId:suggestion.id,body:'[suggest-status:applied]'}),'42501')
 const plain=await inputCall('rms_comment',{roundId:round.id,parentId:suggestion.id,body:'반영 여부를 알려 주세요.'})
 await failure(()=>call('rms_update_comment',[plain.id,' [suggest-status:declined] 바꿔치기']),'42501')
 await as(ids.student)
 await failure(()=>inputCall('rms_comment',{roundId:round.id,body:'[suggest-status:applied]'}),'42501')
 const status=await inputCall('rms_comment',{roundId:round.id,parentId:suggestion.id,body:'[suggest-status:declined] 앞 장과 겹쳐요'})
 assert.equal(status.userId,ids.student)
 const edited=await call('rms_update_comment',[status.id,'[suggest-status:applied]'])
 assert.equal(edited.body,'[suggest-status:applied]')
 const comments=(await call('rms_bootstrap')).comments.filter(x=>x.parentId===suggestion.id)
 assert.deepEqual(comments.map(x=>x.userId).sort(),[ids.professor,ids.student].sort())
})

test('conflicts use PT409 so PostgREST answers 409 instead of retrying 40001 forever',async()=>{
 await db.exec('reset role')
 const left=(await db.query("select p.proname from pg_proc p where p.pronamespace='public'::regnamespace and p.prosrc ~ $1",["errcode\\s*=\\s*'40001'"])).rows
 assert.deepEqual(left,[])
 const moved=(await db.query("select count(*)::int as n from pg_proc p where p.pronamespace='public'::regnamespace and p.prosrc ~ $1 and p.proname = any($2)",["errcode='PT409'",['rms_save_record','rms_restore_document_version','rms_respond','rms_save_preparation','rms_save_research']])).rows[0].n
 assert.equal(moved,5)
})

test('역할 분리 적용 뒤 기존 겸직은 보존하고 신규 지정·초대·소유권 이전은 막는다',async()=>{
 await db.exec('reset role')
 for (const file of migrations.filter(file=>file>=roleCutover)) await migrate(file)
 await as(ids.professor)
 assert.equal(await call('rms_can_edit_research',[ids.research]),true)
 await as(ids.student)
 const review = {researchId:ids.research,title:'신규 겸직 차단',professorEmail:'professor@example.test',resultIds:[resultB.id]}
 await failure(()=>inputCall('rms_create_review',review),'22023')
 await db.exec('reset role')
 await failure(()=>db.query('update public.rms_researches set owner_id=$1 where id=$2',[ids.professor,ids.research]),'22023')
 await as(ids.student)
 const rid=crypto.randomUUID()
 await inputCall('rms_save_research',{...base(rid,rid),name:'신규 역할 검증',description:'',ownerId:ids.student})
 const result=await save('results',{...base(crypto.randomUUID(),rid),kind:'other',title:'원고 검토',description:'검토 요청',feedbackIds:[],taskIds:[],location:''})
 const send = email=>inputCall('rms_create_review',{...review,researchId:rid,resultIds:[result.id],professorEmail:email})
 const add = email=>inputCall('rms_member_action',{action:'invite',researchId:rid,email})
 const request=await send('professor@example.test')
 await failure(()=>add('professor@example.test'),'22023')
 await failure(()=>invite(184,'professor@example.test','editor',rid),'22023')
 await add('next@example.test')
 await failure(()=>send('next@example.test'),'22023')
 await failure(()=>inputCall('rms_set_sharing',{requestId:request.id,status:'shared',professorEmail:'next@example.test'}),'22023')
 await as(ids.newProfessor)
 await inputCall('rms_member_action',{action:'accept',researchId:rid})
 await as(ids.student)
 await failure(()=>send('next@example.test'),'22023')
 // 만들기 전 미리 보기(rms_validate_reviewer)도 같은 겸직을 알린다. 겸직이 아닌 교수님은 그대로 통과한다.
 await failure(()=>call('rms_validate_reviewer',[rid,'next@example.test']),'22023')
 assert.equal(await call('rms_validate_reviewer',[rid,'professor@example.test']),true)
 await inputCall('rms_set_sharing',{requestId:request.id,status:'stopped'})
 await failure(()=>add('professor@example.test'),'22023')
 await db.exec('reset role')
})
test('역할 분리 적용 뒤에도 처음 가입하는 교수님이 첫 원고만 열고 응답한다',firstManuscript)
test('첫 원고 2차 검토는 같은 항목의 최신 차수에서 고친 PDF로 만들고 1차 파일과 이유를 남긴다',async()=>{
 await db.exec('begin')
 try {
  const reviewer = crypto.randomUUID()
  await as(ids.student)
  const q = await inputCall('rms_create_manuscript',{researchId:ids.research,versionId:v2.id,professorEmail:'second@example.test',requestKey:crypto.randomUUID()})
  const state = async () => await call('rms_bootstrap')
  const first = (await state()).rounds.find(r=>r.requestId===q.id)
  const item = (await state()).reviewItems.find(i=>i.requestId===q.id)
  await account(reviewer,'second@example.test')
  assert.equal(await call('rms_claim_manuscript',[q.id]),'claimed')
  await inputCall('rms_respond',{roundId:first.id,result:'changes_requested',comment:'표 2에 비교 대상을 적어 주세요.',page:4})
  // 학생: 고친 PDF와 바뀐 곳으로 2차를 만든다.
  await as(ids.student)
  const input = {requestId:q.id,itemId:item.id,afterRoundId:first.id,versionId:v3.id,description:' 표 2에 비교 대상과 선정 기준을 넣었어요. ',location:'4쪽 표 2',requestKey:crypto.randomUUID()}
  const recheck = value => inputCall('rms_recheck_manuscript',value)
  const fresh = value => ({...input,requestKey:crypto.randomUUID(),...value})
  await reject(()=>recheck(fresh({description:'  '})),'22023')
  await reject(()=>recheck(fresh({description:undefined})),'22023')
  await reject(()=>recheck(fresh({description:'가'.repeat(2001)})),'22023')
  await reject(()=>recheck(fresh({versionId:v2.id})),'22023')
  await reject(()=>recheck(fresh({versionId:ids.meeting})),'22023')
  await reject(()=>recheck(fresh({itemId:crypto.randomUUID()})),'22023')
  await reject(()=>recheck(fresh({afterRoundId:crypto.randomUUID()})),'PT409')
  await reject(()=>inputCall('rms_recheck',{requestId:q.id,itemId:item.id,resultId:null,requestKey:crypto.randomUUID()}),'22023')
  const second = await recheck(input)
  assert.equal(second.number,2)
  assert.equal(second.description,'표 2에 비교 대상과 선정 기준을 넣었어요.')
  assert.equal(second.location,'4쪽 표 2')
  assert.equal(second.versionId,v3.id)
  assert.equal(second.fileName,v3.fileName)
  assert.equal(second.title,item.title,'항목 제목은 그대로')
  assert.equal((await recheck(input)).id,second.id,'같은 요청 키는 같은 차수')
  await reject(()=>recheck(fresh({versionId:v2.id,afterRoundId:first.id})),'PT409')
  // 연구와 관계없는 계정·받는 교수님은 다음 차수를 만들지 못한다.
  await account(crypto.randomUUID(),'outsider@example.test')
  await reject(()=>recheck(fresh({afterRoundId:second.id,versionId:v2.id})),'42501')
  await as(reviewer)
  await reject(()=>recheck(fresh({afterRoundId:second.id,versionId:v2.id})),'42501')
  // 교수님: 1차 파일·이유는 남고, 응답은 최신 차수에만 남긴다. 2차의 '추가 수정 필요'에도 이유가 필요하다.
  const view = await state()
  assert.deepEqual(view.rounds.filter(r=>r.requestId===q.id).map(r=>r.number),[1,2])
  assert.equal(view.responses.find(r=>r.roundId===first.id).comment,'표 2에 비교 대상을 적어 주세요.')
  assert.equal(await call('rms_can_read_file',[v2.storagePath]),true)
  assert.equal(await call('rms_can_read_file',[v3.storagePath]),true)
  await reject(()=>inputCall('rms_respond',{roundId:first.id,result:'confirmed',comment:''}),'PT409')
  await reject(()=>inputCall('rms_respond',{roundId:second.id,result:'changes_requested',comment:' '}),'22023')
  await inputCall('rms_respond',{roundId:second.id,result:'confirmed',comment:''})
  // 공유를 멈추면 다음 차수도 만들 수 없다.
  await as(ids.student)
  await inputCall('rms_set_sharing',{requestId:q.id,status:'stopped'})
  await reject(()=>recheck(fresh({afterRoundId:second.id,versionId:v2.id})),'22023')
 } finally {
  await db.exec('rollback')
 }
})
test('역할 분리 전부터 소유자가 교수로 지정된 연구도 저장하고, 만료 초대를 되살릴 때도 역할을 가른다',async()=>{
 const rid=crypto.randomUUID()
 await as(ids.student)
 let research=await inputCall('rms_save_research',{...base(rid,rid),name:'옛 겸직 연구',description:'',ownerId:ids.student})
 // D20 이전에 생긴 겸직을 그대로 만든다: 다른 편집자가 연구 소유자를 같은 연구 검토의 교수로 지정해 뒀다(운영에 2건).
 await db.exec('reset role')
 await db.exec('alter table public.rms_review_requests disable trigger rms_check_reviewer')
 await db.query("insert into public.rms_review_requests(id,research_id,owner_id,professor_id,professor_email,title,status) values($1,$2,$3,$4,'student@example.test','옛 겸직','stopped')",[crypto.randomUUID(),rid,ids.stranger,ids.student])
 await db.exec('alter table public.rms_review_requests enable trigger rms_check_reviewer')
 // 저장할 때마다 넣는 소유자 행(on conflict do nothing)이 겸직 검사에 걸리지 않는다.
 await as(ids.student)
 research=await inputCall('rms_save_research',{...research,name:'옛 겸직 연구(이름 바꿈)'})
 assert.equal(research.name,'옛 겸직 연구(이름 바꿈)')
 research=await inputCall('rms_save_research',{...research,archivedAt:'2026-12-14T00:00:00Z'})
 research=await inputCall('rms_save_research',{...research,archivedAt:null})
 assert.equal(research.archivedAt,null)
 // 만료된 편집자 초대를 '새 링크 만들기'로 되살려도, 그사이 교수님으로 지정됐다면 막는다(expires_at 감시).
 const editorInvite=await invite(201,'next@example.test','editor',rid)
 await db.exec('reset role')
 await db.query("update public.rms_project_invites set expires_at=now()-interval '1 day',last_sent_at=now()-interval '2 days' where id=$1",[editorInvite.id])
 await as(ids.student)
 const result=await save('results',{...base(crypto.randomUUID(),rid),kind:'other',title:'원고 검토',description:'검토 요청',feedbackIds:[],taskIds:[],location:''})
 await inputCall('rms_create_review',{researchId:rid,title:'만료 뒤 지정',professorEmail:'next@example.test',resultIds:[result.id]})
 await failure(()=>inputCall('rms_project_invite_resend',{id:editorInvite.id,tokenHash:'a'.repeat(64)}),'22023')
 await db.exec('reset role')
})
// ---- AI 사용량 막대(D-PRD-29): 이번 주 사용량과 월 기본분 예약. 위 역할 분리 테스트에서 마지막 마이그레이션까지 적용된 뒤에 돈다 ----
test('credits: summary adds this week (Monday 0:00 UTC = 9:00 Seoul, same hour as the monthly reset) usage and the monthly part of reservations, read-only',async()=>{
 await resetCredits()
 let c=await summary(ids.student)
 assert.equal(c.weekUsed,0);assert.equal(c.weekReserved,0);assert.equal(c.monthlyReserved,0)
 const start=new Date(c.weekStart),seoul=new Date(start.getTime()+9*3600e3)
 assert.deepEqual([start.getUTCDay(),start.getUTCHours(),start.getUTCMinutes()],[1,0,0],'UTC 월요일 0시')
 assert.deepEqual([seoul.getUTCDay(),seoul.getUTCHours()],[1,9],'한국 시간 월요일 오전 9시(월 초기화와 같은 시각)')
 assert.equal(new Date(c.weekResetsAt).getTime()-start.getTime(),7*864e5)
 assert.ok(start.getTime()<=Date.now()&&Date.now()<new Date(c.weekResetsAt).getTime())
 // 이번 주 사용량은 정산한 금액만, 진행 중 예약은 weekReserved로 따로 센다. 반환한 실행은 세지 않는다.
 const settled=await newRun();await reserve(settled,30);await settle(settled,12)
 const live=await newRun();await reserve(live,40)
 const refunded=await newRun();await reserve(refunded,50);await settle(refunded,0,true)
 c=await summary(ids.student)
 assert.deepEqual([c.weekUsed,c.weekReserved,c.monthlyReserved,c.reserved,c.used],[12,40,40,40,12])
 // 지난주에 시작한 실행은 월 사용량에는 들어가도 이번 주에는 들어가지 않는다.
 const old=await newRun();await reserve(old,20);await settle(old,20)
 await db.exec('reset role');await db.query("update public.rms_ai_credit_holds set created_at=$2::timestamptz-interval '1 second' where run_id=$1",[old,c.weekStart])
 c=await summary(ids.student);assert.deepEqual([c.weekUsed,c.weekReserved,c.used],[12,40,32])
 // 월 기본분을 다 써 추가 지급분에서 잡은 예약은 reserved에만 들어가고 monthlyReserved에는 들어가지 않는다. 주간 예약에는 들어간다.
 await service();await call('rms_ai_credit_grant',[ids.student,500,'운영 지급','week-grant'])
 await db.exec('reset role');await db.exec('update public.rms_ai_credit_balances set monthly_used=19960')
 const extra=await newRun();await reserve(extra,100)
 c=await summary(ids.student)
 assert.deepEqual([c.monthlyReserved,c.reserved,c.weekUsed,c.weekReserved,c.balance],[40,140,12,140,400])
 // 다른 계정은 자기 몫만, 브라우저는 요약 함수를 직접 부르지 못한다.
 assert.equal((await summary(ids.professor)).weekUsed,0)
 await as(ids.student);await failure(()=>call('rms_ai_credit_summary',[ids.student]),'42501')
 await db.exec('reset role;set role anon');await failure(()=>call('rms_ai_usage'),'42501')
 await db.exec('reset role')
})
