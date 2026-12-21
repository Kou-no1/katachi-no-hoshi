import {describe,it,expect} from 'vitest';
import {spatialLabLinks,SPATIAL_LABS} from './spatial-lab-links';
describe('spatial lab entrances',()=>{it('lists exactly five existing routes with readable descriptions',()=>{
 expect(SPATIAL_LABS.map(l=>l.href)).toEqual(['#block-secrets','#projection-lab','#net-atlas','#section-lab','#reconstruction']);
 const html=spatialLabLinks();
 for(const l of SPATIAL_LABS){expect(html.split('href="'+l.href+'"')).toHaveLength(2);expect(html).toContain(l.description);}
 expect(html).not.toContain('https:');
});});
