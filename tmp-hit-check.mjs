// sanity: hit-anime (แหล่งเดิม) ยังเล่นได้หลังถอด anime-th
import { chromium } from 'playwright';
const browser = await chromium.launch({ headless: true, executablePath: '/usr/bin/google-chrome' });
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
await page.goto('https://econx-three.vercel.app/', { waitUntil: 'domcontentloaded', timeout: 45000 });
await page.waitForTimeout(2500);
// แท็บอนิเมะ = default (hit-anime) อยู่แล้ว → เปิดการ์ดแรก
await page.evaluate(() => document.querySelector('#sitebrowse .bcard').click());
await page.waitForTimeout(6000);
const eps = await page.evaluate(() => document.querySelectorAll('.eps button').length);
console.log('hit cards→eps:', eps);
if (!eps) { console.log('FAIL no eps'); await browser.close(); process.exit(1); }
await page.evaluate(() => document.querySelector('.eps button').click());
let r = null;
for (let i = 0; i < 25; i++) {
  await page.waitForTimeout(2000);
  r = await page.evaluate(() => { const v = document.getElementById('v'); return { vw: v.videoWidth, t: +v.currentTime.toFixed(1), paused: v.paused }; });
  if (r.vw > 0 && r.t > 2) break;
}
console.log('hit playback:', JSON.stringify(r));
await page.screenshot({ path: '/tmp/econx-hit-check.png' });
const pass = r && r.vw > 0 && r.t > 2;
console.log(pass ? 'HIT PASS ✅' : 'HIT FAIL ❌');
await browser.close();
process.exit(pass ? 0 : 1);
