import { mkdir, writeFile } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { createServer } from 'vite';

const server=await createServer({configFile:false,appType:'custom',server:{middlewareMode:true,hmr:false,ws:false},logLevel:'error'});
try{
 const {curriculumInventory,curriculumReferenceAudit}=await server.ssrLoadModule('/src/portal/r01-curriculum-review.ts');
 const inventory=curriculumInventory(),references=curriculumReferenceAudit();
 const output=resolve(process.env.CHECK_OUTPUT||'work/r01-release-browser/curriculum');
 const issues=[...references.tasks.issues,...references.themes.issues,...references.movies.issues,...references.missingMovieTasks];
 const report={inventory,references,issues,scope:'Grade and skill labels overlap. Inventory and reference integrity are not official curriculum coverage or mastery.'};
 await mkdir(output,{recursive:true});
 await writeFile(join(output,'report.json'),JSON.stringify(report,null,2)+'\n');
 console.log(JSON.stringify(report,null,2));
 if(issues.length)throw Error('Curriculum reference audit failed: '+issues.join('; '));
}finally{await server.close();}
