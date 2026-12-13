/** Optional, adult-facing external product information. No checkout, tracking or storage.
 * Configure only after the seller has approved the exact published article and usage terms. */
export type WorkbookPublication={state:'published';articleUrl:string;approved:true};
export const WORKBOOK_PUBLICATION:Readonly<WorkbookPublication>|null=null;
export function approvedNoteUrl(config:unknown):string|null{
 if(!config||typeof config!=='object')return null;
 const c=config as Partial<WorkbookPublication>;
 if(c.state!=='published'||c.approved!==true||typeof c.articleUrl!=='string')return null;
 const raw=c.articleUrl;
 if(raw!==raw.trim()||!/^https:\/\/note\.com\/[A-Za-z0-9_]+\/n\/n[0-9a-f]{12,32}$/.test(raw))return null;
 try{
  const u=new URL(raw);
  if(u.protocol!=='https:'||u.hostname!=='note.com'||u.port||u.username||u.password||u.search||u.hash||u.href!==raw)return null;
  return u.href;
 }catch{return null;}
}
export function paidWorkbookPanel(config:unknown=WORKBOOK_PUBLICATION):string{
 const url=approvedNoteUrl(config);
 if(!url)return '';
 // The strict URL grammar above excludes all HTML metacharacters.
 return '<section class="r01g r01g-workbook" data-r01-paid-workbook aria-labelledby="r01-workbook-title">'+
 '<h2 id="r01-workbook-title">保護者の方へ：印刷用の家庭学習教材（有料）</h2>'+
 '<p>30日間 空間認識トレーニング。紙にかく練習・図解付き解答・保護者ガイドをまとめた教材です。無料アプリは購入しなくても利用できます。</p>'+
 '<a class="r01g-link" data-r01-workbook-link href="'+url+'" target="_blank" rel="noopener noreferrer">noteで教材の詳細を見る（外部サイト・新しいタブ）</a>'+
 '<p>価格・利用範囲は販売ページをご確認ください。学習記録や購入情報は、このアプリから送信しません。</p></section>';
}
