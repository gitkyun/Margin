import {it,expect} from 'vitest';
import {Font} from '@react-pdf/renderer';
import {fileURLToPath} from 'node:url';
import {mkdir,writeFile} from 'node:fs/promises';
import {documentPDF,pdfBlocks} from '../src/lib/document-pdf';
it('creates a fixed Korean PDF with a long table and page footers',async()=>{

 const paragraph=(text:string)=>({type:'paragraph',content:[{type:'text',text}]});
 const rows=Array.from({length:80},(_,i)=>({type:'tableRow',content:[{type:'tableCell',content:[paragraph(`항목 ${i+1}`)]},{type:'tableCell',content:[paragraph('연구 질문과 인터뷰 분석 기준을 검토합니다. 한글 내용 보존 검증입니다.')]}]}));
 const blob=await documentPDF({id:'pdf-check',researchId:'qa',documentId:'doc',number:1,title:'한글 연구 계획서 검증',content:{type:'doc',content:[{type:'heading',attrs:{level:2},content:[{type:'text',text:'연구 배경'}]},paragraph('기록과 피드백을 비교하고 수정 이유를 보존합니다.'),{type:'table',content:rows}]},text:'한글 연구 계획서 검증',createdAt:'2026-11-05T00:00:00Z',updatedAt:'2026-11-05T00:00:00Z'},fileURLToPath(new URL('../public/fonts/Pretendard-Regular.ttf',import.meta.url)));
 const bytes=Buffer.from(await blob.arrayBuffer());expect(bytes.subarray(0,4).toString()).toBe('%PDF');expect(bytes.length).toBeGreaterThan(10000);
 // 쪽 번호가 줄 간격에 눌려 사라지지 않았는지 글자로 확인합니다.
 const {getDocument}=await import('pdfjs-dist/legacy/build/pdf.mjs');
 const file=await getDocument({data:new Uint8Array(bytes)}).promise;expect(file.numPages).toBeGreaterThan(1);
 const text=(await (await file.getPage(1)).getTextContent()).items.map((item)=>'str' in item?item.str:'').join('');
 expect(text).toContain(`1 / ${file.numPages}`);
 await mkdir('../../docs/development/pdf-check-20261105',{recursive:true});await writeFile('../../docs/development/pdf-check-20261105/korean-long-table.pdf',bytes);
},30000);

it('writes the title once when the body starts with the same heading',()=>{
 const heading=(text:string)=>({type:'heading',attrs:{level:1},content:[{type:'text',text}]});
 const body={type:'paragraph',content:[{type:'text',text:'본문'}]};
 expect(pdfBlocks({title:'2장 이론적 배경',content:{type:'doc',content:[heading('2장 이론적 배경 '),body]}})).toEqual([body]);
 expect(pdfBlocks({title:'2장 이론적 배경',content:{type:'doc',content:[heading('들어가며'),body]}})).toHaveLength(2);
});
