import {describe,it,expect} from 'vitest';
import {WORKBOOK_PUBLICATION,approvedNoteUrl,paidWorkbookPanel} from './r01-paid-workbook';
const demo='https://note.com/example/n/n0123456789ab';
const published=(articleUrl:string)=>({state:'published',approved:true,articleUrl});
describe('R01 optional adult workbook entry',()=>{
 it('does not render a link or callout before an approved published article is configured',()=>{
  expect(WORKBOOK_PUBLICATION).toBeNull();
  expect(paidWorkbookPanel()).toBe('');
  for(const c of [null,undefined,{},false,{state:'draft',approved:true,articleUrl:demo},{state:'published',approved:false,articleUrl:demo},{state:'published',articleUrl:demo}]){
   expect(approvedNoteUrl(c)).toBeNull();
   expect(paidWorkbookPanel(c)).toBe('');
  }
 });
 it('uses a real note article URL only after explicit configuration',()=>{
  expect(approvedNoteUrl(published(demo))).toBe(demo);
  const html=paidWorkbookPanel(published(demo));
  expect(html).toContain('data-r01-paid-workbook');
  expect(html).toContain('href="'+demo+'"');
  expect(html).toContain('rel="noopener noreferrer"');
  expect(html).toContain('無料アプリは購入しなくても利用できます');
  expect(html).not.toContain('iframe');
  expect(html).not.toContain('980');
 });
 it('rejects malformed, unrelated or tracking URLs',()=>{
  for(const url of ['http://note.com/example/n/n0123456789ab','https://note.com/example','https://note.com.evil.invalid/example/n/n0123456789ab','https://note.com@evil.invalid/example/n/n0123456789ab','https://note.com:443/example/n/n0123456789ab','https://note.com/example/n/n0123456789ab?from=app','https://note.com/example/n/n0123456789ab#buy','https://note.com/example/n/fake','javascript:alert(1)','https://note.com/example/n/n0123456789ab" onclick="alert(1)',demo+' ']){
   expect(approvedNoteUrl(published(url)),url).toBeNull();
   expect(paidWorkbookPanel(published(url))).toBe('');
  }
 });
});
