// ทดสอบ live: แหล่งอนิเมะต้องไม่มีโฆษณา — anime-th ถูกถอด, anime-dee เล่น m3u8 ตรงใน player เรา
import { chromium } from 'playwright';

const CHROME = '/usr/bin/google-chrome';
const URL = process.argv[2] || 'https://econx-three.vercel.app/';
const browser = await chromium.launch({ headless: true, executablePath: CHROME });
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });

const AD_HOSTS = ['cutt.ly', 'decafeligiblyhad', 'blockadsnot', 'googlesyndication', 'doubleclick',
  'cdend.com', 'googles.video', 'whos.amung', 'histats', 'mc.yandex', 'opnofuzrclmth', 'irqavfrmdmv',
  'popads', 'adsterra', 'monetag', 'propellerads'];
const adHits = [];
const pageErrors = [];
const videoReqs = [];
page.on('pageerror', e => pageErrors.push(e.message));
page.on('request', r => {
  const u = r.url();
  if (AD_HOSTS.some(h => u.includes(h))) adHits.push(u.slice(0, 100));
  if (/\.(m3u8|ts)(\?|$)/.test(u)) videoReqs.push(u.slice(0, 90));
});

await page.goto(URL, { waitUntil: 'domcontentloaded', timeout: 45000 });
await page.waitForTimeout(2000);

// 1) ปุ่มแหล่งอนิเมะ: ต้องเหลือ hit-anime + anime-dee เท่านั้น
const srcs = await page.evaluate(() => [...document.querySelectorAll('#asrc button')].map(b => b.textContent.trim()));
console.log('1) anime sources:', JSON.stringify(srcs));
const hasAth = srcs.some(s => s.includes('anime-th'));

// 2) สลับไป anime-dee → การ์ดโหลด
await page.evaluate(() => { const b = [...document.querySelectorAll('#asrc button')].find(x => x.textContent.includes('anime-dee')); b.click(); });
await page.waitForTimeout(6000);
const nCards = await page.evaluate(() => document.querySelectorAll('#sitebrowse .bcard').length);
console.log('2) anime-dee cards:', nCards);
if (!nCards) { console.log('FAIL: no cards'); await page.screenshot({ path: '/tmp/econx-ads-test.png' }); await browser.close(); process.exit(1); }

// 3) เปิดเรื่องแรก → ลิสต์ EP
await page.evaluate(() => document.querySelector('#sitebrowse .bcard').click());
await page.waitForTimeout(6000);
const eps = await page.evaluate(() => [...document.querySelectorAll('#panel-anime .eps button, .eps button')].map(b => b.textContent.trim()).slice(0, 8));
console.log('3) episodes:', JSON.stringify(eps));
if (!eps.length) { console.log('FAIL: no eps'); await page.screenshot({ path: '/tmp/econx-ads-test.png' }); await browser.close(); process.exit(1); }

// 4) กด EP.1 → ต้องเล่นใน <video> ของเรา (ไม่ใช่ iframe)
await page.evaluate(() => { const b = [...document.querySelectorAll('.eps button')].find(x => /^EP\.?\s*1/i.test(x.textContent.trim()) || x.textContent.trim() === '1'); if (b) b.click(); });
// รอสตรีมเล่นจริง
let played = null;
for (let i = 0; i < 30; i++) {
  await page.waitForTimeout(2000);
  played = await page.evaluate(() => {
    const v = document.getElementById('v');
    const f = document.getElementById('yt');
    return { vw: v && v.videoWidth, t: v ? +v.currentTime.toFixed(1) : -1, ready: v ? v.readyState : -1,
      vShown: v ? getComputedStyle(v).display !== 'none' : false,
      fSrc: f ? (f.getAttribute('src') || '') : '', paused: v ? v.paused : null };
  });
  if (played.vw > 0 && played.t > 2) break;
}
console.log('4) playback:', JSON.stringify(played));
console.log('   video reqs:', videoReqs.length, JSON.stringify(videoReqs.slice(0, 4)));

// 5) โฆษณาหลุดมาไหม?
console.log('5) ad requests:', adHits.length, JSON.stringify(adHits.slice(0, 5)));
console.log('   pageErrors:', pageErrors.length, JSON.stringify(pageErrors.slice(0, 3)));

const pass = !hasAth && nCards > 0 && played && played.vw > 0 && played.t > 2 && played.vShown && !adHits.length && !pageErrors.length;
console.log(pass ? 'PASS ✅' : 'FAIL ❌');
await page.screenshot({ path: '/tmp/econx-ads-test.png' });
await browser.close();
process.exit(pass ? 0 : 1);
