export const SPATIAL_LABS=[
 {href:'#block-secrets',title:'つみきのひみつ',description:'まわして 数えよう。ぜんぶで 何こ？'},
 {href:'#projection-lab',title:'つみきの かさなり',description:'1マスに なんこ かさなるか しらべよう。'},
 {href:'#net-atlas',title:'11の てんかいず',description:'おると めんや かどは どこに あつまるかな？'},
 {href:'#section-lab',title:'立体の 切り口',description:'切る ばしょを かえて 形を くらべよう。'},
 {href:'#reconstruction',title:'3つの ずから つくる',description:'まえ・よこ・うえの ずを みて つみきで つくろう。'},
] as const;
export function spatialLabLinks(){
 return '<section class="r01g spatial-lab-links" data-spatial-lab-links aria-labelledby="spatial-lab-heading"><h2 id="spatial-lab-heading">立体を うごかして まなぶ</h2><p>2Dの ずでも 3Dの 模型でも ためせるよ。</p><div class="spatial-lab-grid">'+SPATIAL_LABS.map(l=>'<a class="r01g-link" href="'+l.href+'"><strong>'+l.title+'</strong><span>'+l.description+'</span></a>').join('')+'</div></section>';
}
