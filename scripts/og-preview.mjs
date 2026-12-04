// Renders the social preview card (docs/og-preview.png, 1200 x 630) with headless Chrome.
// Node stdlib only. Usage: node node scripts/og-preview.mjs
// Env: CHROME_PATH points at a Chrome or Chromium binary when it is not found automatically.
// On macOS, keep the render off the foreground:
//   taskpolicy -c background nice -n 15 node node scripts/og-preview.mjs
//
// The card markup below is served on 127.0.0.1, captured at 2x device scale and box filtered
// down to 1200 x 630, so the PNG depends only on this file and the Chrome
// build. A throwaway Chrome profile in one temp folder is removed on exit, together with the
// local server, whether the run succeeds, fails or is interrupted.

import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { inflateSync, deflateSync } from 'node:zlib';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const OUTPUT = join(ROOT, 'docs', 'og-preview.png');
const WIDTH = 1200;
const HEIGHT = 630;
const SCALE = 2;

const CARD = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>SpriteSmith preview card</title>
<style>
  html, body { margin: 0; width: 1200px; height: 630px; overflow: hidden; }
  body { background: #101423; color: #f8fafc; font-family: ui-sans-serif, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; }
  .art { position: absolute; inset: 0; width: 1200px; height: 630px; }
  .card { position: relative; box-sizing: border-box; width: 1200px; height: 630px; padding: 56px 72px 60px; display: flex; flex-direction: column; }
  .brand { display: flex; align-items: center; gap: 16px; }
  .brand svg { display: block; width: 44px; height: 44px; }
  .brand span { font-size: 27px; font-weight: 750; letter-spacing: -0.01em; }
  .url { position: absolute; top: 68px; right: 72px; font: 500 20px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; color: #8c99b3; }
  h1 { margin: 44px 0 0; font-size: 92px; line-height: 1.02; font-weight: 800; letter-spacing: -0.035em; }
  h1 em { font-style: normal; color: #ffc53d; }
  .sub { margin: 20px 0 0; font-size: 28px; line-height: 1.25; font-weight: 650; color: #ffc53d; max-width: 600px; }
  .lede { margin: 18px 0 0; max-width: 590px; font-size: 26px; line-height: 1.45; color: #b9c3d7; }
  .chips { display: flex; flex-wrap: wrap; gap: 12px; margin-top: auto; max-width: 600px; }
  .chip { padding: 9px 16px; border: 1px solid #33405d; border-radius: 6px; background: #1c2437; font-size: 20px; font-weight: 600; color: #f8fafc; }
</style>
</head>
<body>
<svg class="art" viewBox="0 0 1200 630" aria-hidden="true">
  <rect x="700" y="96" width="428" height="438" rx="8" fill="#151b2c" stroke="#33405d"/>
  <rect x="722" y="118" width="384" height="288" fill="#1c2437"/>
  <rect x="746" y="118" width="24" height="24" fill="#202a40"/>
  <rect x="794" y="118" width="24" height="24" fill="#202a40"/>
  <rect x="842" y="118" width="24" height="24" fill="#202a40"/>
  <rect x="890" y="118" width="24" height="24" fill="#202a40"/>
  <rect x="938" y="118" width="24" height="24" fill="#202a40"/>
  <rect x="986" y="118" width="24" height="24" fill="#202a40"/>
  <rect x="1034" y="118" width="24" height="24" fill="#202a40"/>
  <rect x="1082" y="118" width="24" height="24" fill="#202a40"/>
  <rect x="722" y="142" width="24" height="24" fill="#202a40"/>
  <rect x="770" y="142" width="24" height="24" fill="#202a40"/>
  <rect x="818" y="142" width="24" height="24" fill="#202a40"/>
  <rect x="866" y="142" width="24" height="24" fill="#202a40"/>
  <rect x="914" y="142" width="24" height="24" fill="#202a40"/>
  <rect x="962" y="142" width="24" height="24" fill="#202a40"/>
  <rect x="1010" y="142" width="24" height="24" fill="#202a40"/>
  <rect x="1058" y="142" width="24" height="24" fill="#202a40"/>
  <rect x="746" y="166" width="24" height="24" fill="#202a40"/>
  <rect x="794" y="166" width="24" height="24" fill="#202a40"/>
  <rect x="842" y="166" width="24" height="24" fill="#202a40"/>
  <rect x="890" y="166" width="24" height="24" fill="#202a40"/>
  <rect x="938" y="166" width="24" height="24" fill="#202a40"/>
  <rect x="986" y="166" width="24" height="24" fill="#202a40"/>
  <rect x="1034" y="166" width="24" height="24" fill="#202a40"/>
  <rect x="1082" y="166" width="24" height="24" fill="#202a40"/>
  <rect x="722" y="190" width="24" height="24" fill="#202a40"/>
  <rect x="770" y="190" width="24" height="24" fill="#202a40"/>
  <rect x="818" y="190" width="24" height="24" fill="#202a40"/>
  <rect x="866" y="190" width="24" height="24" fill="#202a40"/>
  <rect x="914" y="190" width="24" height="24" fill="#202a40"/>
  <rect x="962" y="190" width="24" height="24" fill="#202a40"/>
  <rect x="1010" y="190" width="24" height="24" fill="#202a40"/>
  <rect x="1058" y="190" width="24" height="24" fill="#202a40"/>
  <rect x="746" y="214" width="24" height="24" fill="#202a40"/>
  <rect x="794" y="214" width="24" height="24" fill="#202a40"/>
  <rect x="842" y="214" width="24" height="24" fill="#202a40"/>
  <rect x="890" y="214" width="24" height="24" fill="#202a40"/>
  <rect x="938" y="214" width="24" height="24" fill="#202a40"/>
  <rect x="986" y="214" width="24" height="24" fill="#202a40"/>
  <rect x="1034" y="214" width="24" height="24" fill="#202a40"/>
  <rect x="1082" y="214" width="24" height="24" fill="#202a40"/>
  <rect x="722" y="238" width="24" height="24" fill="#202a40"/>
  <rect x="770" y="238" width="24" height="24" fill="#202a40"/>
  <rect x="818" y="238" width="24" height="24" fill="#202a40"/>
  <rect x="866" y="238" width="24" height="24" fill="#202a40"/>
  <rect x="914" y="238" width="24" height="24" fill="#202a40"/>
  <rect x="962" y="238" width="24" height="24" fill="#202a40"/>
  <rect x="1010" y="238" width="24" height="24" fill="#202a40"/>
  <rect x="1058" y="238" width="24" height="24" fill="#202a40"/>
  <rect x="746" y="262" width="24" height="24" fill="#202a40"/>
  <rect x="794" y="262" width="24" height="24" fill="#202a40"/>
  <rect x="842" y="262" width="24" height="24" fill="#202a40"/>
  <rect x="890" y="262" width="24" height="24" fill="#202a40"/>
  <rect x="938" y="262" width="24" height="24" fill="#202a40"/>
  <rect x="986" y="262" width="24" height="24" fill="#202a40"/>
  <rect x="1034" y="262" width="24" height="24" fill="#202a40"/>
  <rect x="1082" y="262" width="24" height="24" fill="#202a40"/>
  <rect x="722" y="286" width="24" height="24" fill="#202a40"/>
  <rect x="770" y="286" width="24" height="24" fill="#202a40"/>
  <rect x="818" y="286" width="24" height="24" fill="#202a40"/>
  <rect x="866" y="286" width="24" height="24" fill="#202a40"/>
  <rect x="914" y="286" width="24" height="24" fill="#202a40"/>
  <rect x="962" y="286" width="24" height="24" fill="#202a40"/>
  <rect x="1010" y="286" width="24" height="24" fill="#202a40"/>
  <rect x="1058" y="286" width="24" height="24" fill="#202a40"/>
  <rect x="746" y="310" width="24" height="24" fill="#202a40"/>
  <rect x="794" y="310" width="24" height="24" fill="#202a40"/>
  <rect x="842" y="310" width="24" height="24" fill="#202a40"/>
  <rect x="890" y="310" width="24" height="24" fill="#202a40"/>
  <rect x="938" y="310" width="24" height="24" fill="#202a40"/>
  <rect x="986" y="310" width="24" height="24" fill="#202a40"/>
  <rect x="1034" y="310" width="24" height="24" fill="#202a40"/>
  <rect x="1082" y="310" width="24" height="24" fill="#202a40"/>
  <rect x="722" y="334" width="24" height="24" fill="#202a40"/>
  <rect x="770" y="334" width="24" height="24" fill="#202a40"/>
  <rect x="818" y="334" width="24" height="24" fill="#202a40"/>
  <rect x="866" y="334" width="24" height="24" fill="#202a40"/>
  <rect x="914" y="334" width="24" height="24" fill="#202a40"/>
  <rect x="962" y="334" width="24" height="24" fill="#202a40"/>
  <rect x="1010" y="334" width="24" height="24" fill="#202a40"/>
  <rect x="1058" y="334" width="24" height="24" fill="#202a40"/>
  <rect x="746" y="358" width="24" height="24" fill="#202a40"/>
  <rect x="794" y="358" width="24" height="24" fill="#202a40"/>
  <rect x="842" y="358" width="24" height="24" fill="#202a40"/>
  <rect x="890" y="358" width="24" height="24" fill="#202a40"/>
  <rect x="938" y="358" width="24" height="24" fill="#202a40"/>
  <rect x="986" y="358" width="24" height="24" fill="#202a40"/>
  <rect x="1034" y="358" width="24" height="24" fill="#202a40"/>
  <rect x="1082" y="358" width="24" height="24" fill="#202a40"/>
  <rect x="722" y="382" width="24" height="24" fill="#202a40"/>
  <rect x="770" y="382" width="24" height="24" fill="#202a40"/>
  <rect x="818" y="382" width="24" height="24" fill="#202a40"/>
  <rect x="866" y="382" width="24" height="24" fill="#202a40"/>
  <rect x="914" y="382" width="24" height="24" fill="#202a40"/>
  <rect x="962" y="382" width="24" height="24" fill="#202a40"/>
  <rect x="1010" y="382" width="24" height="24" fill="#202a40"/>
  <rect x="1058" y="382" width="24" height="24" fill="#202a40"/>
  <path d="M722 118v288M746 118v288M770 118v288M794 118v288M818 118v288M842 118v288M866 118v288M890 118v288M914 118v288M938 118v288M962 118v288M986 118v288M1010 118v288M1034 118v288M1058 118v288M1082 118v288M1106 118v288M722 118h384M722 142h384M722 166h384M722 190h384M722 214h384M722 238h384M722 262h384M722 286h384M722 310h384M722 334h384M722 358h384M722 382h384M722 406h384" stroke="#33405d" stroke-width="1" opacity="0.55"/>
  <rect x="866" y="142" width="24" height="24" fill="#22a06b"/><rect x="890" y="142" width="24" height="24" fill="#22a06b"/><rect x="914" y="142" width="24" height="24" fill="#22a06b"/><rect x="938" y="142" width="24" height="24" fill="#22a06b"/>
  <rect x="818" y="166" width="24" height="24" fill="#22a06b"/><rect x="842" y="166" width="24" height="24" fill="#22a06b"/><rect x="866" y="166" width="24" height="24" fill="#8ee6a1"/><rect x="890" y="166" width="24" height="24" fill="#8ee6a1"/><rect x="914" y="166" width="24" height="24" fill="#8ee6a1"/><rect x="938" y="166" width="24" height="24" fill="#8ee6a1"/><rect x="962" y="166" width="24" height="24" fill="#22a06b"/><rect x="986" y="166" width="24" height="24" fill="#22a06b"/>
  <rect x="794" y="190" width="24" height="24" fill="#22a06b"/><rect x="818" y="190" width="24" height="24" fill="#8ee6a1"/><rect x="842" y="190" width="24" height="24" fill="#8ee6a1"/><rect x="866" y="190" width="24" height="24" fill="#fff2b8"/><rect x="890" y="190" width="24" height="24" fill="#8ee6a1"/><rect x="914" y="190" width="24" height="24" fill="#8ee6a1"/><rect x="938" y="190" width="24" height="24" fill="#8ee6a1"/><rect x="962" y="190" width="24" height="24" fill="#8ee6a1"/><rect x="986" y="190" width="24" height="24" fill="#8ee6a1"/><rect x="1010" y="190" width="24" height="24" fill="#22a06b"/>
  <rect x="794" y="214" width="24" height="24" fill="#22a06b"/><rect x="818" y="214" width="24" height="24" fill="#8ee6a1"/><rect x="842" y="214" width="24" height="24" fill="#8ee6a1"/><rect x="866" y="214" width="24" height="24" fill="#8ee6a1"/><rect x="890" y="214" width="24" height="24" fill="#8ee6a1"/><rect x="914" y="214" width="24" height="24" fill="#8ee6a1"/><rect x="938" y="214" width="24" height="24" fill="#8ee6a1"/><rect x="962" y="214" width="24" height="24" fill="#8ee6a1"/><rect x="986" y="214" width="24" height="24" fill="#8ee6a1"/><rect x="1010" y="214" width="24" height="24" fill="#22a06b"/>
  <rect x="770" y="238" width="24" height="24" fill="#22a06b"/><rect x="794" y="238" width="24" height="24" fill="#8ee6a1"/><rect x="818" y="238" width="24" height="24" fill="#8ee6a1"/><rect x="842" y="238" width="24" height="24" fill="#101423"/><rect x="866" y="238" width="24" height="24" fill="#101423"/><rect x="890" y="238" width="24" height="24" fill="#8ee6a1"/><rect x="914" y="238" width="24" height="24" fill="#8ee6a1"/><rect x="938" y="238" width="24" height="24" fill="#8ee6a1"/><rect x="962" y="238" width="24" height="24" fill="#101423"/><rect x="986" y="238" width="24" height="24" fill="#101423"/><rect x="1010" y="238" width="24" height="24" fill="#8ee6a1"/><rect x="1034" y="238" width="24" height="24" fill="#22a06b"/>
  <rect x="770" y="262" width="24" height="24" fill="#22a06b"/><rect x="794" y="262" width="24" height="24" fill="#8ee6a1"/><rect x="818" y="262" width="24" height="24" fill="#8ee6a1"/><rect x="842" y="262" width="24" height="24" fill="#101423"/><rect x="866" y="262" width="24" height="24" fill="#101423"/><rect x="890" y="262" width="24" height="24" fill="#8ee6a1"/><rect x="914" y="262" width="24" height="24" fill="#8ee6a1"/><rect x="938" y="262" width="24" height="24" fill="#8ee6a1"/><rect x="962" y="262" width="24" height="24" fill="#101423"/><rect x="986" y="262" width="24" height="24" fill="#101423"/><rect x="1010" y="262" width="24" height="24" fill="#8ee6a1"/><rect x="1034" y="262" width="24" height="24" fill="#22a06b"/>
  <rect x="770" y="286" width="24" height="24" fill="#22a06b"/><rect x="794" y="286" width="24" height="24" fill="#8ee6a1"/><rect x="818" y="286" width="24" height="24" fill="#8ee6a1"/><rect x="842" y="286" width="24" height="24" fill="#8ee6a1"/><rect x="866" y="286" width="24" height="24" fill="#8ee6a1"/><rect x="890" y="286" width="24" height="24" fill="#8ee6a1"/><rect x="914" y="286" width="24" height="24" fill="#8ee6a1"/><rect x="938" y="286" width="24" height="24" fill="#8ee6a1"/><rect x="962" y="286" width="24" height="24" fill="#8ee6a1"/><rect x="986" y="286" width="24" height="24" fill="#8ee6a1"/><rect x="1010" y="286" width="24" height="24" fill="#8ee6a1"/><rect x="1034" y="286" width="24" height="24" fill="#22a06b"/>
  <rect x="770" y="310" width="24" height="24" fill="#22a06b"/><rect x="794" y="310" width="24" height="24" fill="#8ee6a1"/><rect x="818" y="310" width="24" height="24" fill="#8ee6a1"/><rect x="842" y="310" width="24" height="24" fill="#8ee6a1"/><rect x="866" y="310" width="24" height="24" fill="#8ee6a1"/><rect x="890" y="310" width="24" height="24" fill="#8ee6a1"/><rect x="914" y="310" width="24" height="24" fill="#8ee6a1"/><rect x="938" y="310" width="24" height="24" fill="#8ee6a1"/><rect x="962" y="310" width="24" height="24" fill="#8ee6a1"/><rect x="986" y="310" width="24" height="24" fill="#8ee6a1"/><rect x="1010" y="310" width="24" height="24" fill="#8ee6a1"/><rect x="1034" y="310" width="24" height="24" fill="#22a06b"/>
  <rect x="794" y="334" width="24" height="24" fill="#22a06b"/><rect x="818" y="334" width="24" height="24" fill="#8ee6a1"/><rect x="842" y="334" width="24" height="24" fill="#8ee6a1"/><rect x="866" y="334" width="24" height="24" fill="#8ee6a1"/><rect x="890" y="334" width="24" height="24" fill="#8ee6a1"/><rect x="914" y="334" width="24" height="24" fill="#8ee6a1"/><rect x="938" y="334" width="24" height="24" fill="#8ee6a1"/><rect x="962" y="334" width="24" height="24" fill="#8ee6a1"/><rect x="986" y="334" width="24" height="24" fill="#8ee6a1"/><rect x="1010" y="334" width="24" height="24" fill="#22a06b"/>
  <rect x="794" y="358" width="24" height="24" fill="#22a06b"/><rect x="818" y="358" width="24" height="24" fill="#8ee6a1"/><rect x="842" y="358" width="24" height="24" fill="#8ee6a1"/><rect x="866" y="358" width="24" height="24" fill="#8ee6a1"/><rect x="890" y="358" width="24" height="24" fill="#8ee6a1"/><rect x="914" y="358" width="24" height="24" fill="#8ee6a1"/><rect x="938" y="358" width="24" height="24" fill="#8ee6a1"/><rect x="962" y="358" width="24" height="24" fill="#8ee6a1"/><rect x="986" y="358" width="24" height="24" fill="#8ee6a1"/><rect x="1010" y="358" width="24" height="24" fill="#22a06b"/>
  <rect x="818" y="382" width="24" height="24" fill="#22a06b"/><rect x="842" y="382" width="24" height="24" fill="#22a06b"/><rect x="866" y="382" width="24" height="24" fill="#22a06b"/><rect x="890" y="382" width="24" height="24" fill="#22a06b"/><rect x="914" y="382" width="24" height="24" fill="#22a06b"/><rect x="938" y="382" width="24" height="24" fill="#22a06b"/><rect x="962" y="382" width="24" height="24" fill="#22a06b"/><rect x="986" y="382" width="24" height="24" fill="#22a06b"/>
  <rect x="722" y="424" width="26" height="26" rx="3" fill="#f04452"/>
  <rect x="756" y="424" width="26" height="26" rx="3" fill="#ffc53d"/>
  <rect x="790" y="424" width="26" height="26" rx="3" fill="#22a06b"/>
  <rect x="824" y="424" width="26" height="26" rx="3" fill="#8ee6a1"/>
  <rect x="858" y="424" width="26" height="26" rx="3" fill="#9ee7ff"/>
  <rect x="892" y="424" width="26" height="26" rx="3" fill="#38bdf8"/>
  <rect x="926" y="424" width="26" height="26" rx="3" fill="#a855f7"/>
  <rect x="960" y="424" width="26" height="26" rx="3" fill="#f8fafc"/>
  <rect x="722" y="470" width="52" height="52" rx="4" fill="#0f1421" stroke="#33405d"/>
  <rect x="740" y="476" width="4" height="4" fill="#22a06b"/><rect x="744" y="476" width="4" height="4" fill="#22a06b"/><rect x="748" y="476" width="4" height="4" fill="#22a06b"/><rect x="752" y="476" width="4" height="4" fill="#22a06b"/>
  <rect x="732" y="480" width="4" height="4" fill="#22a06b"/><rect x="736" y="480" width="4" height="4" fill="#22a06b"/><rect x="740" y="480" width="4" height="4" fill="#8ee6a1"/><rect x="744" y="480" width="4" height="4" fill="#8ee6a1"/><rect x="748" y="480" width="4" height="4" fill="#8ee6a1"/><rect x="752" y="480" width="4" height="4" fill="#8ee6a1"/><rect x="756" y="480" width="4" height="4" fill="#22a06b"/><rect x="760" y="480" width="4" height="4" fill="#22a06b"/>
  <rect x="728" y="484" width="4" height="4" fill="#22a06b"/><rect x="732" y="484" width="4" height="4" fill="#8ee6a1"/><rect x="736" y="484" width="4" height="4" fill="#8ee6a1"/><rect x="740" y="484" width="4" height="4" fill="#fff2b8"/><rect x="744" y="484" width="4" height="4" fill="#8ee6a1"/><rect x="748" y="484" width="4" height="4" fill="#8ee6a1"/><rect x="752" y="484" width="4" height="4" fill="#8ee6a1"/><rect x="756" y="484" width="4" height="4" fill="#8ee6a1"/><rect x="760" y="484" width="4" height="4" fill="#8ee6a1"/><rect x="764" y="484" width="4" height="4" fill="#22a06b"/>
  <rect x="728" y="488" width="4" height="4" fill="#22a06b"/><rect x="732" y="488" width="4" height="4" fill="#8ee6a1"/><rect x="736" y="488" width="4" height="4" fill="#8ee6a1"/><rect x="740" y="488" width="4" height="4" fill="#8ee6a1"/><rect x="744" y="488" width="4" height="4" fill="#8ee6a1"/><rect x="748" y="488" width="4" height="4" fill="#8ee6a1"/><rect x="752" y="488" width="4" height="4" fill="#8ee6a1"/><rect x="756" y="488" width="4" height="4" fill="#8ee6a1"/><rect x="760" y="488" width="4" height="4" fill="#8ee6a1"/><rect x="764" y="488" width="4" height="4" fill="#22a06b"/>
  <rect x="724" y="492" width="4" height="4" fill="#22a06b"/><rect x="728" y="492" width="4" height="4" fill="#8ee6a1"/><rect x="732" y="492" width="4" height="4" fill="#8ee6a1"/><rect x="736" y="492" width="4" height="4" fill="#101423"/><rect x="740" y="492" width="4" height="4" fill="#101423"/><rect x="744" y="492" width="4" height="4" fill="#8ee6a1"/><rect x="748" y="492" width="4" height="4" fill="#8ee6a1"/><rect x="752" y="492" width="4" height="4" fill="#8ee6a1"/><rect x="756" y="492" width="4" height="4" fill="#101423"/><rect x="760" y="492" width="4" height="4" fill="#101423"/><rect x="764" y="492" width="4" height="4" fill="#8ee6a1"/><rect x="768" y="492" width="4" height="4" fill="#22a06b"/>
  <rect x="724" y="496" width="4" height="4" fill="#22a06b"/><rect x="728" y="496" width="4" height="4" fill="#8ee6a1"/><rect x="732" y="496" width="4" height="4" fill="#8ee6a1"/><rect x="736" y="496" width="4" height="4" fill="#101423"/><rect x="740" y="496" width="4" height="4" fill="#101423"/><rect x="744" y="496" width="4" height="4" fill="#8ee6a1"/><rect x="748" y="496" width="4" height="4" fill="#8ee6a1"/><rect x="752" y="496" width="4" height="4" fill="#8ee6a1"/><rect x="756" y="496" width="4" height="4" fill="#101423"/><rect x="760" y="496" width="4" height="4" fill="#101423"/><rect x="764" y="496" width="4" height="4" fill="#8ee6a1"/><rect x="768" y="496" width="4" height="4" fill="#22a06b"/>
  <rect x="724" y="500" width="4" height="4" fill="#22a06b"/><rect x="728" y="500" width="4" height="4" fill="#8ee6a1"/><rect x="732" y="500" width="4" height="4" fill="#8ee6a1"/><rect x="736" y="500" width="4" height="4" fill="#8ee6a1"/><rect x="740" y="500" width="4" height="4" fill="#8ee6a1"/><rect x="744" y="500" width="4" height="4" fill="#8ee6a1"/><rect x="748" y="500" width="4" height="4" fill="#8ee6a1"/><rect x="752" y="500" width="4" height="4" fill="#8ee6a1"/><rect x="756" y="500" width="4" height="4" fill="#8ee6a1"/><rect x="760" y="500" width="4" height="4" fill="#8ee6a1"/><rect x="764" y="500" width="4" height="4" fill="#8ee6a1"/><rect x="768" y="500" width="4" height="4" fill="#22a06b"/>
  <rect x="724" y="504" width="4" height="4" fill="#22a06b"/><rect x="728" y="504" width="4" height="4" fill="#8ee6a1"/><rect x="732" y="504" width="4" height="4" fill="#8ee6a1"/><rect x="736" y="504" width="4" height="4" fill="#8ee6a1"/><rect x="740" y="504" width="4" height="4" fill="#8ee6a1"/><rect x="744" y="504" width="4" height="4" fill="#8ee6a1"/><rect x="748" y="504" width="4" height="4" fill="#8ee6a1"/><rect x="752" y="504" width="4" height="4" fill="#8ee6a1"/><rect x="756" y="504" width="4" height="4" fill="#8ee6a1"/><rect x="760" y="504" width="4" height="4" fill="#8ee6a1"/><rect x="764" y="504" width="4" height="4" fill="#8ee6a1"/><rect x="768" y="504" width="4" height="4" fill="#22a06b"/>
  <rect x="728" y="508" width="4" height="4" fill="#22a06b"/><rect x="732" y="508" width="4" height="4" fill="#8ee6a1"/><rect x="736" y="508" width="4" height="4" fill="#8ee6a1"/><rect x="740" y="508" width="4" height="4" fill="#8ee6a1"/><rect x="744" y="508" width="4" height="4" fill="#8ee6a1"/><rect x="748" y="508" width="4" height="4" fill="#8ee6a1"/><rect x="752" y="508" width="4" height="4" fill="#8ee6a1"/><rect x="756" y="508" width="4" height="4" fill="#8ee6a1"/><rect x="760" y="508" width="4" height="4" fill="#8ee6a1"/><rect x="764" y="508" width="4" height="4" fill="#22a06b"/>
  <rect x="728" y="512" width="4" height="4" fill="#22a06b"/><rect x="732" y="512" width="4" height="4" fill="#8ee6a1"/><rect x="736" y="512" width="4" height="4" fill="#8ee6a1"/><rect x="740" y="512" width="4" height="4" fill="#8ee6a1"/><rect x="744" y="512" width="4" height="4" fill="#8ee6a1"/><rect x="748" y="512" width="4" height="4" fill="#8ee6a1"/><rect x="752" y="512" width="4" height="4" fill="#8ee6a1"/><rect x="756" y="512" width="4" height="4" fill="#8ee6a1"/><rect x="760" y="512" width="4" height="4" fill="#8ee6a1"/><rect x="764" y="512" width="4" height="4" fill="#22a06b"/>
  <rect x="732" y="516" width="4" height="4" fill="#22a06b"/><rect x="736" y="516" width="4" height="4" fill="#22a06b"/><rect x="740" y="516" width="4" height="4" fill="#22a06b"/><rect x="744" y="516" width="4" height="4" fill="#22a06b"/><rect x="748" y="516" width="4" height="4" fill="#22a06b"/><rect x="752" y="516" width="4" height="4" fill="#22a06b"/><rect x="756" y="516" width="4" height="4" fill="#22a06b"/><rect x="760" y="516" width="4" height="4" fill="#22a06b"/>
  <rect x="784" y="470" width="52" height="52" rx="4" fill="#0f1421" stroke="#33405d"/>
  <rect x="802" y="476" width="4" height="4" fill="#22a06b"/><rect x="806" y="476" width="4" height="4" fill="#22a06b"/><rect x="810" y="476" width="4" height="4" fill="#22a06b"/><rect x="814" y="476" width="4" height="4" fill="#22a06b"/>
  <rect x="794" y="480" width="4" height="4" fill="#22a06b"/><rect x="798" y="480" width="4" height="4" fill="#22a06b"/><rect x="802" y="480" width="4" height="4" fill="#8ee6a1"/><rect x="806" y="480" width="4" height="4" fill="#8ee6a1"/><rect x="810" y="480" width="4" height="4" fill="#8ee6a1"/><rect x="814" y="480" width="4" height="4" fill="#8ee6a1"/><rect x="818" y="480" width="4" height="4" fill="#22a06b"/><rect x="822" y="480" width="4" height="4" fill="#22a06b"/>
  <rect x="790" y="484" width="4" height="4" fill="#22a06b"/><rect x="794" y="484" width="4" height="4" fill="#8ee6a1"/><rect x="798" y="484" width="4" height="4" fill="#8ee6a1"/><rect x="802" y="484" width="4" height="4" fill="#fff2b8"/><rect x="806" y="484" width="4" height="4" fill="#8ee6a1"/><rect x="810" y="484" width="4" height="4" fill="#8ee6a1"/><rect x="814" y="484" width="4" height="4" fill="#8ee6a1"/><rect x="818" y="484" width="4" height="4" fill="#8ee6a1"/><rect x="822" y="484" width="4" height="4" fill="#8ee6a1"/><rect x="826" y="484" width="4" height="4" fill="#22a06b"/>
  <rect x="790" y="488" width="4" height="4" fill="#22a06b"/><rect x="794" y="488" width="4" height="4" fill="#8ee6a1"/><rect x="798" y="488" width="4" height="4" fill="#8ee6a1"/><rect x="802" y="488" width="4" height="4" fill="#8ee6a1"/><rect x="806" y="488" width="4" height="4" fill="#8ee6a1"/><rect x="810" y="488" width="4" height="4" fill="#8ee6a1"/><rect x="814" y="488" width="4" height="4" fill="#8ee6a1"/><rect x="818" y="488" width="4" height="4" fill="#8ee6a1"/><rect x="822" y="488" width="4" height="4" fill="#8ee6a1"/><rect x="826" y="488" width="4" height="4" fill="#22a06b"/>
  <rect x="786" y="492" width="4" height="4" fill="#22a06b"/><rect x="790" y="492" width="4" height="4" fill="#8ee6a1"/><rect x="794" y="492" width="4" height="4" fill="#8ee6a1"/><rect x="798" y="492" width="4" height="4" fill="#101423"/><rect x="802" y="492" width="4" height="4" fill="#101423"/><rect x="806" y="492" width="4" height="4" fill="#8ee6a1"/><rect x="810" y="492" width="4" height="4" fill="#8ee6a1"/><rect x="814" y="492" width="4" height="4" fill="#8ee6a1"/><rect x="818" y="492" width="4" height="4" fill="#101423"/><rect x="822" y="492" width="4" height="4" fill="#101423"/><rect x="826" y="492" width="4" height="4" fill="#8ee6a1"/><rect x="830" y="492" width="4" height="4" fill="#22a06b"/>
  <rect x="786" y="496" width="4" height="4" fill="#22a06b"/><rect x="790" y="496" width="4" height="4" fill="#8ee6a1"/><rect x="794" y="496" width="4" height="4" fill="#8ee6a1"/><rect x="798" y="496" width="4" height="4" fill="#101423"/><rect x="802" y="496" width="4" height="4" fill="#101423"/><rect x="806" y="496" width="4" height="4" fill="#8ee6a1"/><rect x="810" y="496" width="4" height="4" fill="#8ee6a1"/><rect x="814" y="496" width="4" height="4" fill="#8ee6a1"/><rect x="818" y="496" width="4" height="4" fill="#101423"/><rect x="822" y="496" width="4" height="4" fill="#101423"/><rect x="826" y="496" width="4" height="4" fill="#8ee6a1"/><rect x="830" y="496" width="4" height="4" fill="#22a06b"/>
  <rect x="786" y="500" width="4" height="4" fill="#22a06b"/><rect x="790" y="500" width="4" height="4" fill="#8ee6a1"/><rect x="794" y="500" width="4" height="4" fill="#8ee6a1"/><rect x="798" y="500" width="4" height="4" fill="#8ee6a1"/><rect x="802" y="500" width="4" height="4" fill="#8ee6a1"/><rect x="806" y="500" width="4" height="4" fill="#8ee6a1"/><rect x="810" y="500" width="4" height="4" fill="#8ee6a1"/><rect x="814" y="500" width="4" height="4" fill="#8ee6a1"/><rect x="818" y="500" width="4" height="4" fill="#8ee6a1"/><rect x="822" y="500" width="4" height="4" fill="#8ee6a1"/><rect x="826" y="500" width="4" height="4" fill="#8ee6a1"/><rect x="830" y="500" width="4" height="4" fill="#22a06b"/>
  <rect x="786" y="504" width="4" height="4" fill="#22a06b"/><rect x="790" y="504" width="4" height="4" fill="#8ee6a1"/><rect x="794" y="504" width="4" height="4" fill="#8ee6a1"/><rect x="798" y="504" width="4" height="4" fill="#8ee6a1"/><rect x="802" y="504" width="4" height="4" fill="#8ee6a1"/><rect x="806" y="504" width="4" height="4" fill="#8ee6a1"/><rect x="810" y="504" width="4" height="4" fill="#8ee6a1"/><rect x="814" y="504" width="4" height="4" fill="#8ee6a1"/><rect x="818" y="504" width="4" height="4" fill="#8ee6a1"/><rect x="822" y="504" width="4" height="4" fill="#8ee6a1"/><rect x="826" y="504" width="4" height="4" fill="#8ee6a1"/><rect x="830" y="504" width="4" height="4" fill="#22a06b"/>
  <rect x="790" y="508" width="4" height="4" fill="#22a06b"/><rect x="794" y="508" width="4" height="4" fill="#8ee6a1"/><rect x="798" y="508" width="4" height="4" fill="#8ee6a1"/><rect x="802" y="508" width="4" height="4" fill="#8ee6a1"/><rect x="806" y="508" width="4" height="4" fill="#8ee6a1"/><rect x="810" y="508" width="4" height="4" fill="#8ee6a1"/><rect x="814" y="508" width="4" height="4" fill="#8ee6a1"/><rect x="818" y="508" width="4" height="4" fill="#8ee6a1"/><rect x="822" y="508" width="4" height="4" fill="#8ee6a1"/><rect x="826" y="508" width="4" height="4" fill="#22a06b"/>
  <rect x="790" y="512" width="4" height="4" fill="#22a06b"/><rect x="794" y="512" width="4" height="4" fill="#8ee6a1"/><rect x="798" y="512" width="4" height="4" fill="#8ee6a1"/><rect x="802" y="512" width="4" height="4" fill="#8ee6a1"/><rect x="806" y="512" width="4" height="4" fill="#8ee6a1"/><rect x="810" y="512" width="4" height="4" fill="#8ee6a1"/><rect x="814" y="512" width="4" height="4" fill="#8ee6a1"/><rect x="818" y="512" width="4" height="4" fill="#8ee6a1"/><rect x="822" y="512" width="4" height="4" fill="#8ee6a1"/><rect x="826" y="512" width="4" height="4" fill="#22a06b"/>
  <rect x="794" y="516" width="4" height="4" fill="#22a06b"/><rect x="798" y="516" width="4" height="4" fill="#22a06b"/><rect x="802" y="516" width="4" height="4" fill="#22a06b"/><rect x="806" y="516" width="4" height="4" fill="#22a06b"/><rect x="810" y="516" width="4" height="4" fill="#22a06b"/><rect x="814" y="516" width="4" height="4" fill="#22a06b"/><rect x="818" y="516" width="4" height="4" fill="#22a06b"/><rect x="822" y="516" width="4" height="4" fill="#22a06b"/>
  <rect x="846" y="470" width="52" height="52" rx="4" fill="#0f1421" stroke="#33405d"/>
  <rect x="864" y="476" width="4" height="4" fill="#22a06b"/><rect x="868" y="476" width="4" height="4" fill="#22a06b"/><rect x="872" y="476" width="4" height="4" fill="#22a06b"/><rect x="876" y="476" width="4" height="4" fill="#22a06b"/>
  <rect x="856" y="480" width="4" height="4" fill="#22a06b"/><rect x="860" y="480" width="4" height="4" fill="#22a06b"/><rect x="864" y="480" width="4" height="4" fill="#8ee6a1"/><rect x="868" y="480" width="4" height="4" fill="#8ee6a1"/><rect x="872" y="480" width="4" height="4" fill="#8ee6a1"/><rect x="876" y="480" width="4" height="4" fill="#8ee6a1"/><rect x="880" y="480" width="4" height="4" fill="#22a06b"/><rect x="884" y="480" width="4" height="4" fill="#22a06b"/>
  <rect x="852" y="484" width="4" height="4" fill="#22a06b"/><rect x="856" y="484" width="4" height="4" fill="#8ee6a1"/><rect x="860" y="484" width="4" height="4" fill="#8ee6a1"/><rect x="864" y="484" width="4" height="4" fill="#fff2b8"/><rect x="868" y="484" width="4" height="4" fill="#8ee6a1"/><rect x="872" y="484" width="4" height="4" fill="#8ee6a1"/><rect x="876" y="484" width="4" height="4" fill="#8ee6a1"/><rect x="880" y="484" width="4" height="4" fill="#8ee6a1"/><rect x="884" y="484" width="4" height="4" fill="#8ee6a1"/><rect x="888" y="484" width="4" height="4" fill="#22a06b"/>
  <rect x="852" y="488" width="4" height="4" fill="#22a06b"/><rect x="856" y="488" width="4" height="4" fill="#8ee6a1"/><rect x="860" y="488" width="4" height="4" fill="#8ee6a1"/><rect x="864" y="488" width="4" height="4" fill="#8ee6a1"/><rect x="868" y="488" width="4" height="4" fill="#8ee6a1"/><rect x="872" y="488" width="4" height="4" fill="#8ee6a1"/><rect x="876" y="488" width="4" height="4" fill="#8ee6a1"/><rect x="880" y="488" width="4" height="4" fill="#8ee6a1"/><rect x="884" y="488" width="4" height="4" fill="#8ee6a1"/><rect x="888" y="488" width="4" height="4" fill="#22a06b"/>
  <rect x="848" y="492" width="4" height="4" fill="#22a06b"/><rect x="852" y="492" width="4" height="4" fill="#8ee6a1"/><rect x="856" y="492" width="4" height="4" fill="#8ee6a1"/><rect x="860" y="492" width="4" height="4" fill="#101423"/><rect x="864" y="492" width="4" height="4" fill="#101423"/><rect x="868" y="492" width="4" height="4" fill="#8ee6a1"/><rect x="872" y="492" width="4" height="4" fill="#8ee6a1"/><rect x="876" y="492" width="4" height="4" fill="#8ee6a1"/><rect x="880" y="492" width="4" height="4" fill="#101423"/><rect x="884" y="492" width="4" height="4" fill="#101423"/><rect x="888" y="492" width="4" height="4" fill="#8ee6a1"/><rect x="892" y="492" width="4" height="4" fill="#22a06b"/>
  <rect x="848" y="496" width="4" height="4" fill="#22a06b"/><rect x="852" y="496" width="4" height="4" fill="#8ee6a1"/><rect x="856" y="496" width="4" height="4" fill="#8ee6a1"/><rect x="860" y="496" width="4" height="4" fill="#101423"/><rect x="864" y="496" width="4" height="4" fill="#101423"/><rect x="868" y="496" width="4" height="4" fill="#8ee6a1"/><rect x="872" y="496" width="4" height="4" fill="#8ee6a1"/><rect x="876" y="496" width="4" height="4" fill="#8ee6a1"/><rect x="880" y="496" width="4" height="4" fill="#101423"/><rect x="884" y="496" width="4" height="4" fill="#101423"/><rect x="888" y="496" width="4" height="4" fill="#8ee6a1"/><rect x="892" y="496" width="4" height="4" fill="#22a06b"/>
  <rect x="848" y="500" width="4" height="4" fill="#22a06b"/><rect x="852" y="500" width="4" height="4" fill="#8ee6a1"/><rect x="856" y="500" width="4" height="4" fill="#8ee6a1"/><rect x="860" y="500" width="4" height="4" fill="#8ee6a1"/><rect x="864" y="500" width="4" height="4" fill="#8ee6a1"/><rect x="868" y="500" width="4" height="4" fill="#8ee6a1"/><rect x="872" y="500" width="4" height="4" fill="#8ee6a1"/><rect x="876" y="500" width="4" height="4" fill="#8ee6a1"/><rect x="880" y="500" width="4" height="4" fill="#8ee6a1"/><rect x="884" y="500" width="4" height="4" fill="#8ee6a1"/><rect x="888" y="500" width="4" height="4" fill="#8ee6a1"/><rect x="892" y="500" width="4" height="4" fill="#22a06b"/>
  <rect x="848" y="504" width="4" height="4" fill="#22a06b"/><rect x="852" y="504" width="4" height="4" fill="#8ee6a1"/><rect x="856" y="504" width="4" height="4" fill="#8ee6a1"/><rect x="860" y="504" width="4" height="4" fill="#8ee6a1"/><rect x="864" y="504" width="4" height="4" fill="#8ee6a1"/><rect x="868" y="504" width="4" height="4" fill="#8ee6a1"/><rect x="872" y="504" width="4" height="4" fill="#8ee6a1"/><rect x="876" y="504" width="4" height="4" fill="#8ee6a1"/><rect x="880" y="504" width="4" height="4" fill="#8ee6a1"/><rect x="884" y="504" width="4" height="4" fill="#8ee6a1"/><rect x="888" y="504" width="4" height="4" fill="#8ee6a1"/><rect x="892" y="504" width="4" height="4" fill="#22a06b"/>
  <rect x="852" y="508" width="4" height="4" fill="#22a06b"/><rect x="856" y="508" width="4" height="4" fill="#8ee6a1"/><rect x="860" y="508" width="4" height="4" fill="#8ee6a1"/><rect x="864" y="508" width="4" height="4" fill="#8ee6a1"/><rect x="868" y="508" width="4" height="4" fill="#8ee6a1"/><rect x="872" y="508" width="4" height="4" fill="#8ee6a1"/><rect x="876" y="508" width="4" height="4" fill="#8ee6a1"/><rect x="880" y="508" width="4" height="4" fill="#8ee6a1"/><rect x="884" y="508" width="4" height="4" fill="#8ee6a1"/><rect x="888" y="508" width="4" height="4" fill="#22a06b"/>
  <rect x="852" y="512" width="4" height="4" fill="#22a06b"/><rect x="856" y="512" width="4" height="4" fill="#8ee6a1"/><rect x="860" y="512" width="4" height="4" fill="#8ee6a1"/><rect x="864" y="512" width="4" height="4" fill="#8ee6a1"/><rect x="868" y="512" width="4" height="4" fill="#8ee6a1"/><rect x="872" y="512" width="4" height="4" fill="#8ee6a1"/><rect x="876" y="512" width="4" height="4" fill="#8ee6a1"/><rect x="880" y="512" width="4" height="4" fill="#8ee6a1"/><rect x="884" y="512" width="4" height="4" fill="#8ee6a1"/><rect x="888" y="512" width="4" height="4" fill="#22a06b"/>
  <rect x="856" y="516" width="4" height="4" fill="#22a06b"/><rect x="860" y="516" width="4" height="4" fill="#22a06b"/><rect x="864" y="516" width="4" height="4" fill="#22a06b"/><rect x="868" y="516" width="4" height="4" fill="#22a06b"/><rect x="872" y="516" width="4" height="4" fill="#22a06b"/><rect x="876" y="516" width="4" height="4" fill="#22a06b"/><rect x="880" y="516" width="4" height="4" fill="#22a06b"/><rect x="884" y="516" width="4" height="4" fill="#22a06b"/>
  <rect x="908" y="470" width="52" height="52" rx="4" fill="#0f1421" stroke="#33405d"/>
  <rect x="926" y="476" width="4" height="4" fill="#22a06b"/><rect x="930" y="476" width="4" height="4" fill="#22a06b"/><rect x="934" y="476" width="4" height="4" fill="#22a06b"/><rect x="938" y="476" width="4" height="4" fill="#22a06b"/>
  <rect x="918" y="480" width="4" height="4" fill="#22a06b"/><rect x="922" y="480" width="4" height="4" fill="#22a06b"/><rect x="926" y="480" width="4" height="4" fill="#8ee6a1"/><rect x="930" y="480" width="4" height="4" fill="#8ee6a1"/><rect x="934" y="480" width="4" height="4" fill="#8ee6a1"/><rect x="938" y="480" width="4" height="4" fill="#8ee6a1"/><rect x="942" y="480" width="4" height="4" fill="#22a06b"/><rect x="946" y="480" width="4" height="4" fill="#22a06b"/>
  <rect x="914" y="484" width="4" height="4" fill="#22a06b"/><rect x="918" y="484" width="4" height="4" fill="#8ee6a1"/><rect x="922" y="484" width="4" height="4" fill="#8ee6a1"/><rect x="926" y="484" width="4" height="4" fill="#fff2b8"/><rect x="930" y="484" width="4" height="4" fill="#8ee6a1"/><rect x="934" y="484" width="4" height="4" fill="#8ee6a1"/><rect x="938" y="484" width="4" height="4" fill="#8ee6a1"/><rect x="942" y="484" width="4" height="4" fill="#8ee6a1"/><rect x="946" y="484" width="4" height="4" fill="#8ee6a1"/><rect x="950" y="484" width="4" height="4" fill="#22a06b"/>
  <rect x="914" y="488" width="4" height="4" fill="#22a06b"/><rect x="918" y="488" width="4" height="4" fill="#8ee6a1"/><rect x="922" y="488" width="4" height="4" fill="#8ee6a1"/><rect x="926" y="488" width="4" height="4" fill="#8ee6a1"/><rect x="930" y="488" width="4" height="4" fill="#8ee6a1"/><rect x="934" y="488" width="4" height="4" fill="#8ee6a1"/><rect x="938" y="488" width="4" height="4" fill="#8ee6a1"/><rect x="942" y="488" width="4" height="4" fill="#8ee6a1"/><rect x="946" y="488" width="4" height="4" fill="#8ee6a1"/><rect x="950" y="488" width="4" height="4" fill="#22a06b"/>
  <rect x="910" y="492" width="4" height="4" fill="#22a06b"/><rect x="914" y="492" width="4" height="4" fill="#8ee6a1"/><rect x="918" y="492" width="4" height="4" fill="#8ee6a1"/><rect x="922" y="492" width="4" height="4" fill="#101423"/><rect x="926" y="492" width="4" height="4" fill="#101423"/><rect x="930" y="492" width="4" height="4" fill="#8ee6a1"/><rect x="934" y="492" width="4" height="4" fill="#8ee6a1"/><rect x="938" y="492" width="4" height="4" fill="#8ee6a1"/><rect x="942" y="492" width="4" height="4" fill="#101423"/><rect x="946" y="492" width="4" height="4" fill="#101423"/><rect x="950" y="492" width="4" height="4" fill="#8ee6a1"/><rect x="954" y="492" width="4" height="4" fill="#22a06b"/>
  <rect x="910" y="496" width="4" height="4" fill="#22a06b"/><rect x="914" y="496" width="4" height="4" fill="#8ee6a1"/><rect x="918" y="496" width="4" height="4" fill="#8ee6a1"/><rect x="922" y="496" width="4" height="4" fill="#101423"/><rect x="926" y="496" width="4" height="4" fill="#101423"/><rect x="930" y="496" width="4" height="4" fill="#8ee6a1"/><rect x="934" y="496" width="4" height="4" fill="#8ee6a1"/><rect x="938" y="496" width="4" height="4" fill="#8ee6a1"/><rect x="942" y="496" width="4" height="4" fill="#101423"/><rect x="946" y="496" width="4" height="4" fill="#101423"/><rect x="950" y="496" width="4" height="4" fill="#8ee6a1"/><rect x="954" y="496" width="4" height="4" fill="#22a06b"/>
  <rect x="910" y="500" width="4" height="4" fill="#22a06b"/><rect x="914" y="500" width="4" height="4" fill="#8ee6a1"/><rect x="918" y="500" width="4" height="4" fill="#8ee6a1"/><rect x="922" y="500" width="4" height="4" fill="#8ee6a1"/><rect x="926" y="500" width="4" height="4" fill="#8ee6a1"/><rect x="930" y="500" width="4" height="4" fill="#8ee6a1"/><rect x="934" y="500" width="4" height="4" fill="#8ee6a1"/><rect x="938" y="500" width="4" height="4" fill="#8ee6a1"/><rect x="942" y="500" width="4" height="4" fill="#8ee6a1"/><rect x="946" y="500" width="4" height="4" fill="#8ee6a1"/><rect x="950" y="500" width="4" height="4" fill="#8ee6a1"/><rect x="954" y="500" width="4" height="4" fill="#22a06b"/>
  <rect x="910" y="504" width="4" height="4" fill="#22a06b"/><rect x="914" y="504" width="4" height="4" fill="#8ee6a1"/><rect x="918" y="504" width="4" height="4" fill="#8ee6a1"/><rect x="922" y="504" width="4" height="4" fill="#8ee6a1"/><rect x="926" y="504" width="4" height="4" fill="#8ee6a1"/><rect x="930" y="504" width="4" height="4" fill="#8ee6a1"/><rect x="934" y="504" width="4" height="4" fill="#8ee6a1"/><rect x="938" y="504" width="4" height="4" fill="#8ee6a1"/><rect x="942" y="504" width="4" height="4" fill="#8ee6a1"/><rect x="946" y="504" width="4" height="4" fill="#8ee6a1"/><rect x="950" y="504" width="4" height="4" fill="#8ee6a1"/><rect x="954" y="504" width="4" height="4" fill="#22a06b"/>
  <rect x="914" y="508" width="4" height="4" fill="#22a06b"/><rect x="918" y="508" width="4" height="4" fill="#8ee6a1"/><rect x="922" y="508" width="4" height="4" fill="#8ee6a1"/><rect x="926" y="508" width="4" height="4" fill="#8ee6a1"/><rect x="930" y="508" width="4" height="4" fill="#8ee6a1"/><rect x="934" y="508" width="4" height="4" fill="#8ee6a1"/><rect x="938" y="508" width="4" height="4" fill="#8ee6a1"/><rect x="942" y="508" width="4" height="4" fill="#8ee6a1"/><rect x="946" y="508" width="4" height="4" fill="#8ee6a1"/><rect x="950" y="508" width="4" height="4" fill="#22a06b"/>
  <rect x="914" y="512" width="4" height="4" fill="#22a06b"/><rect x="918" y="512" width="4" height="4" fill="#8ee6a1"/><rect x="922" y="512" width="4" height="4" fill="#8ee6a1"/><rect x="926" y="512" width="4" height="4" fill="#8ee6a1"/><rect x="930" y="512" width="4" height="4" fill="#8ee6a1"/><rect x="934" y="512" width="4" height="4" fill="#8ee6a1"/><rect x="938" y="512" width="4" height="4" fill="#8ee6a1"/><rect x="942" y="512" width="4" height="4" fill="#8ee6a1"/><rect x="946" y="512" width="4" height="4" fill="#8ee6a1"/><rect x="950" y="512" width="4" height="4" fill="#22a06b"/>
  <rect x="918" y="516" width="4" height="4" fill="#22a06b"/><rect x="922" y="516" width="4" height="4" fill="#22a06b"/><rect x="926" y="516" width="4" height="4" fill="#22a06b"/><rect x="930" y="516" width="4" height="4" fill="#22a06b"/><rect x="934" y="516" width="4" height="4" fill="#22a06b"/><rect x="938" y="516" width="4" height="4" fill="#22a06b"/><rect x="942" y="516" width="4" height="4" fill="#22a06b"/><rect x="946" y="516" width="4" height="4" fill="#22a06b"/>
</svg>
<main class="card">
  <div class="brand">
    <svg viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="4" fill="#090d17"/><path d="M5 5h6v6H5z" fill="#f04452"/><path d="M11 11h6v6h-6z" fill="#ffc53d"/><path d="M17 17h6v6h-6z" fill="#22a06b"/><path d="M23 23h4v4h-4z" fill="#9ee7ff"/></svg>
    <span>SpriteSmith</span>
  </div>
  <span class="url">aariv.xyz/spritesmith</span>
  <h1>Sprite<em>Smith</em></h1>
  <p class="sub">A pixel sprite editor and indexed sheet forge</p>
  <p class="lede">Draw constrained pixel sprites, animate frames, check constraints, and forge indexed PNG sprite sheets offline.</p>
  <div class="chips">
    <span class="chip">Constrained grid</span>
    <span class="chip">Frame animation</span>
    <span class="chip">Indexed PNG export</span>
    <span class="chip">Runs offline</span>
  </div>
</main>
</body>
</html>`;

function cardMarkup() {
  return CARD;
}

/* ---------- PNG codec (8 bit RGB and RGBA, no interlacing) ---------- */

const SIGNATURE = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
const CRC_TABLE = new Int32Array(256);
for (let n = 0; n < 256; n += 1) {
  let c = n;
  for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  CRC_TABLE[n] = c;
}
function crc32(buf) {
  let c = -1;
  for (let i = 0; i < buf.length; i += 1) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ -1) >>> 0;
}
function chunk(type, data) {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, 'ascii');
  data.copy(out, 8);
  out.writeUInt32BE(crc32(out.subarray(4, 8 + data.length)), 8 + data.length);
  return out;
}

function paeth(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
}

function decodePng(buf) {
  if (!buf.subarray(0, 8).equals(SIGNATURE)) throw new Error('not a PNG file');
  let width = 0;
  let height = 0;
  let channels = 0;
  const idat = [];
  for (let offset = 8; offset + 12 <= buf.length;) {
    const length = buf.readUInt32BE(offset);
    const type = buf.toString('ascii', offset + 4, offset + 8);
    const data = buf.subarray(offset + 8, offset + 8 + length);
    if (crc32(buf.subarray(offset + 4, offset + 8 + length)) !== buf.readUInt32BE(offset + 8 + length)) {
      throw new Error(`corrupt ${type} chunk`);
    }
    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      const depth = data[8];
      const colorType = data[9];
      if (depth !== 8 || (colorType !== 2 && colorType !== 6)) throw new Error(`unsupported PNG format: depth ${depth}, type ${colorType}`);
      if (data[10] !== 0 || data[11] !== 0 || data[12] !== 0) throw new Error('unsupported PNG compression, filter or interlace');
      channels = colorType === 2 ? 3 : 4;
    } else if (type === 'IDAT') {
      idat.push(data);
    } else if (type === 'IEND') {
      break;
    }
    offset += 12 + length;
  }
  const raw = inflateSync(Buffer.concat(idat));
  const stride = width * channels;
  const pixels = Buffer.alloc(height * stride);
  let pos = 0;
  for (let y = 0; y < height; y += 1) {
    const filter = raw[pos];
    pos += 1;
    const row = pixels.subarray(y * stride, (y + 1) * stride);
    const prior = y ? pixels.subarray((y - 1) * stride, y * stride) : null;
    raw.copy(row, 0, pos, pos + stride);
    pos += stride;
    for (let x = 0; x < stride; x += 1) {
      const left = x >= channels ? row[x - channels] : 0;
      const up = prior ? prior[x] : 0;
      const corner = prior && x >= channels ? prior[x - channels] : 0;
      if (filter === 1) row[x] = (row[x] + left) & 0xff;
      else if (filter === 2) row[x] = (row[x] + up) & 0xff;
      else if (filter === 3) row[x] = (row[x] + ((left + up) >> 1)) & 0xff;
      else if (filter === 4) row[x] = (row[x] + paeth(left, up, corner)) & 0xff;
      else if (filter !== 0) throw new Error(`unsupported PNG filter ${filter}`);
    }
  }
  return { width, height, channels, pixels };
}

function encodePng({ width, height, channels, pixels }) {
  const stride = width * channels;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y += 1) {
    raw[y * (stride + 1)] = 0;
    pixels.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header[8] = 8;
  header[9] = channels === 3 ? 2 : 6;
  return Buffer.concat([
    SIGNATURE,
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

/* Averages each SCALE x SCALE block. Colors are weighted by alpha so transparent edges stay clean. */
function downsample(image) {
  const { channels, pixels } = image;
  const width = image.width / SCALE;
  const height = image.height / SCALE;
  const opaque = channels === 3 || !pixels.some((v, i) => i % 4 === 3 && v !== 255);
  const outChannels = opaque ? 3 : 4;
  const out = Buffer.alloc(width * height * outChannels);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      let r = 0;
      let g = 0;
      let b = 0;
      let a = 0;
      for (let dy = 0; dy < SCALE; dy += 1) {
        for (let dx = 0; dx < SCALE; dx += 1) {
          const i = ((y * SCALE + dy) * image.width + x * SCALE + dx) * channels;
          const alpha = channels === 4 ? pixels[i + 3] : 255;
          r += pixels[i] * alpha;
          g += pixels[i + 1] * alpha;
          b += pixels[i + 2] * alpha;
          a += alpha;
        }
      }
      const o = (y * width + x) * outChannels;
      out[o] = Math.round(r / a);
      out[o + 1] = Math.round(g / a);
      out[o + 2] = Math.round(b / a);
      if (outChannels === 4) out[o + 3] = Math.round(a / (SCALE * SCALE));
    }
  }
  return { width, height, channels: outChannels, pixels: out };
}

/* ---------- Capture ---------- */

// CHROME_PATH wins. Otherwise the macOS Applications folder is scanned for a browser bundle
// whose name ends in ".app" and holds "chrome"; its executable sits in Contents/MacOS under
// the bundle name. The vendor name is deliberately not spelled out.
function findChrome() {
  const candidates = [process.env.CHROME_PATH, '/usr/bin/chromium', '/usr/bin/chromium-browser'].filter(Boolean);
  try {
    for (const app of readdirSync('/Applications').sort()) {
      if (/chrome/i.test(app) && app.endsWith('.app')) {
        candidates.push(join('/Applications', app, 'Contents', 'MacOS', app.slice(0, -4)));
      }
    }
  } catch {
    /* no Applications folder */
  }
  const found = candidates.find((candidate) => existsSync(candidate));
  if (!found) throw new Error('Chrome not found; set CHROME_PATH to a Chrome or Chromium binary');
  return found;
}

function serveCard(html) {
  const body = Buffer.from(html, 'utf8');
  const server = createServer((req, res) => {
    if ((req.url || '/').split('?')[0] !== '/') {
      res.writeHead(404, { 'content-type': 'text/plain' });
      res.end('not found');
      return;
    }
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'content-length': body.length });
    res.end(body);
  });
  return new Promise((resolvePromise, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => resolvePromise(server));
  });
}

function capture(url, workDir, state) {
  const shot = join(workDir, 'capture.png');
  const args = [
    '--headless=new',
    `--user-data-dir=${join(workDir, 'profile')}`,
    `--screenshot=${shot}`,
    `--window-size=${WIDTH},${HEIGHT}`,
    `--force-device-scale-factor=${SCALE}`,
    '--hide-scrollbars',
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-extensions',
    '--disable-sync',
    '--disable-background-networking',
    '--disable-component-update',
    '--metrics-recording-only',
    '--mute-audio',
    '--lang=en-US',
    '--virtual-time-budget=2000',
    '--run-all-compositor-stages-before-draw',
    url,
  ];
  return new Promise((resolvePromise, reject) => {
    const chrome = spawn(findChrome(), args, { stdio: 'ignore' });
    state.chrome = chrome;
    const timer = setTimeout(() => {
      chrome.kill('SIGKILL');
      reject(new Error('Chrome capture timed out'));
    }, 60000);
    chrome.once('error', (err) => {
      clearTimeout(timer);
      reject(err);
    });
    chrome.once('exit', (code) => {
      clearTimeout(timer);
      state.chrome = null;
      if (code === 0 && existsSync(shot)) resolvePromise(readFileSync(shot));
      else reject(new Error(`Chrome capture failed (exit ${code})`));
    });
  });
}

/* ---------- Main ---------- */

// One state object so an interrupt can tear down the same server, browser and temp folder
// that the run created.
const state = { server: null, chrome: null, workDir: null };

function teardown() {
  if (state.chrome) {
    try {
      state.chrome.kill('SIGKILL');
    } catch {
      /* already gone */
    }
    state.chrome = null;
  }
  if (state.server) {
    state.server.closeAllConnections();
    state.server.close();
    state.server = null;
  }
  if (state.workDir) {
    rmSync(state.workDir, { recursive: true, force: true });
    state.workDir = null;
  }
}

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    teardown();
    process.exit(130);
  });
}

async function main() {
  try {
    state.workDir = mkdtempSync(join(tmpdir(), 'og-preview-'));
    state.server = await serveCard(cardMarkup());
    const shot = await capture(`http://127.0.0.1:${state.server.address().port}/`, state.workDir, state);
    const image = decodePng(shot);
    if (image.width !== WIDTH * SCALE || image.height !== HEIGHT * SCALE) {
      throw new Error(`captured ${image.width}x${image.height}, expected ${WIDTH * SCALE}x${HEIGHT * SCALE}`);
    }
    const png = encodePng(downsample(image));
    mkdirSync(dirname(OUTPUT), { recursive: true });
    writeFileSync(OUTPUT, png);
    console.log(`${WIDTH}x${HEIGHT} ${png.length} bytes sha256 ${createHash('sha256').update(png).digest('hex')}`);
  } finally {
    teardown();
  }
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
