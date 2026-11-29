import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { mkdtemp, writeFile, rename, rm, mkdir, copyFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const compilerFiles = {
  'mindar-image.prod.js': 'a21eef9a98ed73aee589a219b35e580c50b501c6f50f88d6eed16dcef9b8dec2',
  'controller-mGt1s8dJ.js': '98a90806c01077a46fc5a3daddc6441ac9d61c5b85b3cc09d3f0b2087d228713',
  'ui-fBadYuor.js': 'aed9538fec28fecfb0a564da48fbf053ac2549d3314746e67182d381b3a24c31'
};

async function compileTargets(dir) {
  const scripts = new Map();
  for (const [name, sha256] of Object.entries(compilerFiles)) {
    const response = await fetch('https://cdn.jsdelivr.net/npm/mind-ar@1.2.5/dist/' + name);
    if (!response.ok) throw new Error('Could not download ' + name);
    const bytes = Buffer.from(await response.arrayBuffer());
    if (createHash('sha256').update(bytes).digest('hex') !== sha256)
      throw new Error('Compiler checksum mismatch for ' + name);
    scripts.set('/' + name, bytes);
  }
  const browser = await chromium.launch({headless: true, args: ['--enable-unsafe-swiftshader']});
  try {
    const page = await browser.newPage();
    await page.route('**/*', async route => {
      const url = new URL(route.request().url());
      if (url.origin !== 'http://localhost') return route.abort();
      if (url.pathname === '/') return route.fulfill({contentType:'text/html', body:'<!DOCTYPE html><title>PCB targets</title>'});
      if (scripts.has(url.pathname)) return route.fulfill({contentType:'text/javascript', body:scripts.get(url.pathname)});
      if (['/top.png','/bottom.png'].includes(url.pathname)) return route.fulfill({path:path.join(dir,url.pathname.slice(1))});
      return route.abort();
    });
    await page.goto('http://localhost/');
    for (const side of ['top','bottom']) {
      const bytes = await page.evaluate(async side => {
        const {Compiler} = await import('/mindar-image.prod.js');
        const img = new Image();
        img.src = '/' + side + '.png';
        await img.decode();
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0);
        const {data} = ctx.getImageData(0, 0, img.width, img.height);
        let left = img.width, right = -1, top = img.height, bottom = -1;
        for (let y = 0; y < img.height; y++) {
          for (let x = 0; x < img.width; x++) {
            if (data[4 * (y * img.width + x) + 3] < 100) continue;
            left = Math.min(left, x);
            right = Math.max(right, x);
            top = Math.min(top, y);
            bottom = Math.max(bottom, y);
          }
        }
        if (right <= left || bottom <= top) throw new Error('Empty board render');
        canvas.width = right - left + 1;
        canvas.height = bottom - top + 1;
        ctx.drawImage(img, -left, -top);
        const compiler = new Compiler();
        await compiler.compileImageTargets([canvas], () => {});
        return Array.from(new Uint8Array(await compiler.exportData()));
      }, side);
      await writeFile(path.join(dir,side+'.mind'),Buffer.from(bytes));
    }
  } finally {
    await browser.close();
  }
}

async function build(board, output) {
  if (!board || !output || !output.toLowerCase().endsWith('.html') || !process.env.VIRTUAL_ENV)
    throw new Error('Activate a KiCad Python virtual environment, then run node build.mjs BOARD.kicad_pcb OUTPUT.html');
  const python = path.join(process.env.VIRTUAL_ENV, process.platform === 'win32' ? 'Scripts/python.exe' : 'bin/python');
  const generator = fileURLToPath(new URL('../../InteractiveHtmlBom/generate_interactive_bom.py', import.meta.url));
  const dir = await mkdtemp(path.join(tmpdir(), 'pcb-inspect-'));
  try {
    for (const side of ['top','bottom']) {
      execFileSync(process.env.KICAD_CLI || 'kicad-cli', ['pcb','render','--side',side,'--background','transparent','--width','640','--height','640','-o',path.join(dir,side+'.png'),path.resolve(board)], {windowsHide:true, stdio:'inherit'});
    }
    await compileTargets(dir);
    execFileSync(python,[generator,path.resolve(board),'--no-browser','--include-tracks','--include-nets','--enable-ar','--ar-front-mind',path.join(dir,'top.mind'),'--ar-back-mind',path.join(dir,'bottom.mind'),'--name-format','inspection','--dest-dir',dir], {
      windowsHide:true, stdio:'inherit', env:{...process.env,INTERACTIVE_HTML_BOM_NO_DISPLAY:'1',INTERACTIVE_HTML_BOM_CLI_MODE:'1'}
    });
    await mkdir(path.dirname(path.resolve(output)),{recursive:true});
    const stage = await mkdtemp(path.join(path.dirname(path.resolve(output)),'.pcb-inspect-'));
    try {
      const staged = path.join(stage,'inspection.html');
      await copyFile(path.join(dir,'inspection.html'),staged);
      await rename(staged,output);
    } finally { await rm(stage,{recursive:true,force:true}); }
    console.log(path.resolve(output));
  } finally { await rm(dir,{recursive:true,force:true}); }
}

build(...process.argv.slice(2)).catch(error => {console.error(error.message); process.exitCode = 1;});
