// Read-only diagnostic; never automatically upgrade the lockfile.
import { spawnSync } from 'node:child_process';
const strict=process.argv.includes('--strict');
for (const scope of ['all','production']) {
  const result=spawnSync('npm',['audit','--json',...(scope==='production'?['--omit=dev']:[])],{encoding:'utf8',timeout:40000,maxBuffer:8*1024*1024});
  try {
    const report=JSON.parse(result.stdout||'{}');
    if(report.error||!report.metadata?.vulnerabilities)throw Error('audit report not available');
    const entries=Object.entries(report.vulnerabilities||{}).map(([name,v])=>({
      name,severity:v.severity,range:v.range,direct:v.isDirect,
      via:v.via.map(x=>typeof x==='string'?x:{title:x.title,url:x.url,range:x.range,severity:x.severity}),
      fixAvailable:v.fixAvailable
    }));
    console.log('DEPENDENCY_AUDIT '+JSON.stringify({scope,exit:result.status,counts:report.metadata.vulnerabilities,entries}));
    if(result.status!==0||report.metadata.vulnerabilities.total!==0){
      console.log('::warning::'+scope+' dependency audit reported findings. Review before deployment.');
      if(strict)process.exitCode=1;
    }
  } catch {
    console.log('::warning::'+scope+' npm audit did not return a usable advisory report (exit '+result.status+').');
    if(strict)process.exitCode=1;
  }
}
