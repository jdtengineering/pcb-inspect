import {marked} from 'marked';
import {readFile,writeFile} from 'node:fs/promises';

const root = new URL('../../',import.meta.url);
for (const file of ['README','ARSETUP','DATAFORMAT','docs/CHANGELOG']) {
  const prefix = file.startsWith('docs/') ? '../' : '';
  const markdown = (await readFile(new URL(file+'.md',root),'utf8')).replace(/\r\n/g,'\n');
  const title = markdown.trimStart().split('\n')[0].replace(/^# /,'').trim();
  const html = '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>'+title+'</title><style>*{box-sizing:border-box}body{max-width:58rem;margin:auto;padding:clamp(1rem,4vw,3rem);font:1rem/1.6 Panton,system-ui,sans-serif;color:#292c35}a{color:#534294}pre{padding:1rem;background:#f2f4f7;overflow:auto}img{max-width:100%}table{display:block;overflow:auto}nav{padding:1rem 0}h1,h2{line-height:1.2}</style><header><img width="220" alt="JDT Engineering" src="'+prefix+'docs/assets/jdt-logo-horizontaal-tagline-kleur.svg"></header><nav><a href="'+prefix+'README.html">PCB Inspect guide</a></nav><main>'+marked.parse(markdown)+'</main></html>\n';
  const output = new URL(file+'.html',root);
  if (process.argv.includes('--check')) {
    if ((await readFile(output,'utf8')).replace(/\r\n/g,'\n') !== html) throw new Error('Stale '+file+'.html');
  } else await writeFile(output,html);
}
