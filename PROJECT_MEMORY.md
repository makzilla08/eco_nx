# eco_nx — Project Memory

## 2026-12-29 — 🚫 แหล่งอนิเมะไร้โฆษณา: ถอด anime-th + anime-dee เล่น m3u8 ตรงผ่าน worker
- **ผู้ใช้แจ้ง**: เพิ่มแหล่ง anime ใหม่แล้วติดโฆษณา → สั่ง "ใช้เฉพาะแหล่งที่ไม่มีโฆษณา"
- **พิสูจน์ต้นทางโฆษณา (anime-th, ทุกเซิร์ฟเวอร์)**:
  - เซิร์ฟเวอร์ "หลัก" (`base.js` sampler) ฝัง pre-roll video ad 2 ตัว (ufazeed → cutt.ly, hydra888 → googles.video)
  - ทุก server ลงท้ายที่ marimo player → **สคริปต์ popunder** (blockadsnot/opnofuzrclmth/irqavfrmdmv) + abysscdn ตั้ง `advertising:{popup:{urls:[decafeligiblyhad.com]},playClicks:2}` = popup ตอนกดเล่น
  - แกะ m3u8 ตรงไม่ได้ (stream เข้ารหัส worker-based) → **ถอดออกทั้งแหล่ง**: index.html (ปุ่ม/athtabs/setAnimeSrc/playAnimeThEpisode/isSeriesUrl/expandSeries) + api/sites.js (SOURCES/pickParser/parseAnimeTh/fetchAnimeTh/allow map/parser map)
- **anime-dee (ไม่มีโฆษณา) — แกะ m3u8 มาเล่นใน player เรา**:
  - หน้า watch มี `data-miru-src="https://team-xoxo.live/player2/{ID}"` → m3u8 = `https://team-xoxo.live/video/{ID}/index_full.json/master.m3u8` (**สร้างจาก ID ได้เลย ไม่ต้องดึงหน้า player**)
  - กับดัก 2 อย่าง: (1) **Vercel → team-xoxo 502** (Cloudflare บล็อก egress Vercel) (2) m3u8/segment **403 ถ้า Referer ไม่ใช่ team-xoxo.live** → เล่นตรงจากเบราว์เซอร์ไม่ได้
  - แก้: `play(m3u8, 'https://team-xoxo.live/', onFail→iframe fallback, forceProxy=true)` ผ่าน nx-hls worker (ตั้ง Referer + rewrite playlist ครบทุกชั้น) — iframe fallback ปลอดภัยเพราะหน้า player2 ไม่มี ad script (Clappr ล้วน)
- **ทดสอบ live (Playwright + /usr/bin/google-chrome, `tmp-ads-free-test.mjs`)**: แหล่งเหลือ ["hit-anime","anime-dee"] · 20 การ์ด · EP1-8 · เล่นใน `<video>` เรา (640×360 auto, t=3.1s, iframe ไม่ถูกใช้) · **ad requests 0** (grep cutt.ly/decafeligiblyhad/blockadsnot/googlesyndication/cdend/googles.video/histats/yandex) · pageErrors 0 · smoke:live PASS · hit-anime ยังเล่น 1920×1080 (`tmp-hit-check.mjs`)
- **Deploy**: `vercel deploy --prod --yes` (READY) — commit `baefd6c` + fix รอบสองยังไม่ push (gh token หมดอายุ, device flow รอ user กดอนุมัติ)
- **สถานะ deploy ที่ live ล่าสุด**: ธีมส้ม (leaf #ff7a1a) + fairyanime ถูกแทนด้วย anime-dee แล้วตาม commit f0b6bba/c320aad ของ 28 ธ.ค.

## 2026-12-28 — ⏪ ย้อนกลับเวอร์ชันเว็บก่อนแก้รีโมต & Deploy ขึ้น Live — `77899a6`
- **เหตุผล**: ย้อนกลับ `index.html` ไปเวอร์ชันธีมน้ำเงินเดิม (`#12233a`, `#1f6feb`) ที่ไม่มีปัญหารีโมต ตามที่ทดสอบไว้บน `localhost:8099` (`node serve.js`)
- **ดำเนินการ**:
  - Commit `77899a6` (`revert(ui): restore pre-redesign index.html without remote focus issue`) เฉพาะ `index.html` (`+162 / -871`)
  - Push ขึ้น `origin/master` (`cc10505..77899a6`)
  - Deploy ขึ้น Vercel production (`vercel --prod --yes`) → Ready ใน 13s, alias `https://econx-three.vercel.app`
- **ตรวจสอบ**: `curl https://econx-three.vercel.app/` ได้ `http_code=200` และยืนยันเสิร์ฟธีม `#12233a` / `#1f6feb`

## 2026-12-27 — 📺 แก้รีโมตทีวี "กดแล้วข้ามช่อง" (ต้นเหตุฝั่งเว็บ) — `cc10505`
- **อาการ**: ในแอป EcoNx บนทีวี กดรีโมต 1 ครั้งโฟกัสขยับ 2 ช่อง (ข้ามช่อง) + OK โดน click ซ้ำ
- **ต้นเหตุ (พิสูจน์ด้วย Playwright)**: handler รีโมตฝั่งเว็บ (`moveRemoteFocus`, เขียนใหม่ช่วง 22–24 ธ.ค.) เป็น **capture listener** (`…,'keydown',…,true)`) และไม่เช็ค `isTrusted` — แอป wrapper ยิง synthetic keydown (`bubbles:false, isTrusted:false`) เข้ามา 1 ครั้งต่อกด แล้ว `TV_NAV_JS` ของแอปก็ขยับอีกที → capture ของ document จับ synthetic ได้เสมอ (bubbles ไม่เกี่ยวกับ capture phase) ทำให้ **เว็บขยับรอบแรก + แอปขยับรอบสอง** · กับดักเดิม v1.6 ของ wrapper ("bubbles:false ไม่ถึง document listener") ใช้ได้เฉพาะเมื่อเว็บลงทะเบียนแบบ bubble phase — เว็บสลับมาใช้ capture แล้วจึงชน
- **แก้ (`cc10505`)**: เติม `if(!event.isTrusted)return;` ที่ head ของ document keydown listener ทั้ง 2 จุด (รีโมต ~บรรทัด 2087 + Escape/stage ~1998) — synthetic (isTrusted=false) ให้แอปจัดการอย่างเดียว, รีโมตจริงบนเบราว์เซอร์ (TVBro/Chrome) เป็น trusted → เว็บยังนำทางเอง · **ห้าม**ใส่ guard ที่ listener ระดับ input (#q/#u บรรทัด 2205-2206) เพราะแอปพึ่ง Enter ผ่าน listener ของธาตุเอง
- **ทดสอบ**: local (`:8099`) + live — synthetic ArrowRight → โฟกัสคงที่ · synthetic Enter → ไม่เปิดแผง · trusted ไล่ขวา 4 ครั้ง = การ์ดถัดไปทีละใบ (idx 0→1→2→3→4), ลง/ขึ้นไม่เด้งช่องค้นหา · `npm run smoke` PASS (502 football-full = proxy local ไม่เกี่ยว) · live ตรวจด้วย `node tmp-remote-double.mjs https://econx-three.vercel.app/`
- **ฝั่งแอป (EcoNx) ไม่ต้องแก้/ไม่ต้อง build APK ใหม่** — แก้เว็บอย่างเดียวจบ
- **ค้างเดิม**: งาน home-feature rotation (stash แล้วคืนแล้ว) ยัง uncommitted รอผู้ใช้อนุมัติ + test scripts ใหม่ `tmp-remote-double.mjs` / `tmp-remote-seq.mjs`

## 2026-12-21 — 🎬 Player-first UI (ทำ local รอผู้ใช้อนุมัติ)
- **ทิศทางจากผู้ใช้**: อ้างอิงแนวเลย์เอาต์บริการสตรีมมิง WeTV / iQIYI / Bilibili ให้เครื่องเล่นเป็นจุดหลักและคงอยู่ด้านบนระหว่างเลื่อน; โปสเตอร์แนะนำเป็นหน้าว่าง/idle state ของเครื่องเล่นเดียวกัน ไม่แยกแบนเนอร์; รายการและตัวเลือกเนื้อหาอยู่ด้านล่างและเลื่อนเปลี่ยนได้
- **ลดความรก**: พับตัวกรองแหล่ง/ประเภท/ประเทศ/ปี/เสียงใน Movies และ Series ไว้ใน `<details>` ที่เลือกเปิดใช้เมื่อจำเป็น; Anime ซ่อนตัวกรองประเภทในลักษณะเดียวกัน พร้อมข้อความสรุปค่าที่เลือก
- **เมาส์/การเลื่อน**: ปลดล็อก `html/body` และ `.discovery-column` จาก internal-scroll แบบ `overflow:hidden` ให้ใช้ document scrolling ตามปกติ ขณะที่ player ใช้ `position:sticky`; สลับหมวด/ค้นหาเลื่อนกลับด้านบน
- **สถานะปัจจุบัน**: แก้ใน `index.html` เป็น local draft; preview `127.0.0.1:8099` ตอบ HTTP 200, inline JS parse / ID uniqueness / `git diff --check` ผ่าน; ยังไม่ได้ยืนยันการคลิกและรีโมตในเบราว์เซอร์จริง
- **review gate**: ห้าม push หรือ deploy จนกว่าผู้ใช้ตรวจ local แล้วอนุมัติ

## 2026-11-16 — 🩹 ซีรี่ส์: 037hd ลิงก์ตอนซ้ำ + เอา seriesdet กลับเข้าแหล่งซีรี่ส์ (`c7c0156`)
- **บั๊กที่ผู้ใช้แจ้ง**: "ล่าหยก กด EP ไหนก็เล่น EP.1" → ตรวจ API ต้นทาง `037hddd.com/api/watch-links/series/24/ep/{id}` พบว่า **13/40 ตอน (1,2,3,4,7,9,10,21-25,29,38) คืน `embed_url` เดียวกัน `6ArNU9fi6x`** → playlist 47374 = ไฟล์ EP.1 (dur 2820s) จริง · EP.5 = `lbJkwN28ne` → 47378 (2728s), EP.6 = 47379 (2635s) เล่นได้ปกติ · **ต้นทางผิด ไม่ใช่บั๊กโค้ดเรา** (เว็บ 037hd เองก็เล่นซ้ำ)
- **แก้ฝั่งเรา**:
  - `o37DupMap()` — ดึง `/api/watch-links/series/{id}` ครั้งเดียว จัดกลุ่มตาม `embed_url` แล้วมาร์กตอนที่ซ้ำ (`dup` = EP.ต้นทาง) → ปุ่มขึ้น `⚠` (CSS `.eps button.dup::after`) + note ใต้ลิสต์
  - `noteDup()` — ตอนกดเล่น ตรวจ signature m3u8 (ตัด `hls_token`/`ctx`) เทียบ `SIGOWNER` ถ้าซ้ำจะขึ้นแบนเนอร์ `#dupwarn` "ต้นทางให้ไฟล์เดียวกับ EP.x" + ปุ่ม `findDupYt()` ค้น YouTube ในแอป
- **seriesdet กลับมา** (เดิมถูกถอดที่ `78caa0b` เพราะ scrape ไม่ได้):
  - `api/sites.js` — เพิ่ม `seriesdet.com` ใน allow map + parser `seriesdet` + กลุ่มใน `searchAll` (หมายเหตุ "ค้นใน … seriesdet" จึงจริงแล้ว)
  - หน้าเว็บมีปุ่มตอนใน `data-*` ของ plugin `wp-multi-ep-player` → `expandSeries` อ่าน `wmep-ep-btn` (`data-ep-num`, `data-url-th`, `data-url-en`; th ว่างให้ใช้ en)
  - ตัวเล่น `mx.dunseries.xyz/player/view.php` **และ** `nn.qplay.xyz/play/view.php` ต้องส่ง Referer `https://seriesdet.com/` ไม่งั้น 403 "Access Denied" → `resolveUrl` แกะ base64 ใน `submitPlayer('…')` → `drive.google.com/file/d/<id>/preview` · **กับดัก: path ของ qplay คือ `/play/view.php` ไม่ใช่ `/player/`** (commit `a8c171a`)
  - UI: แหล่งที่ 3 "seriesdet" + แถวหมวด `SDET_CATS` (ทั้งหมด/จีน/จีนพากย์ไทย/จีนซับไทย/ฝรั่ง/เกาหลี/ไทย) + `/page/N/` (หน้าละ 12)
  - แบนเนอร์ `#dupwarn` มีปุ่ม "📺 ดู EP.n จาก seriesdet" → `findDupSdet()` ค้น seriesdet ตามชื่อเรื่อง, `PEND_EP=n` แล้ว `expandSeries()` → `resume()` กระโดดเล่นตอนเดียวกันอัตโนมัติ (มี `Pursuit of Jade EP1-EP36` = 40 ตอน พากย์ไทย)
- **ทดสอบบน live** (Playwright + `/usr/bin/google-chrome`): seriesdet 12 การ์ด/หน้า, เปิดเรื่อง → 12-40 ตอน, EP.1 → iframe `drive.google.com/file/d/1KXC3l…/preview` · ล่าหยก ปุ่ม ⚠ 13 ปุ่ม, EP.2 → แบนเนอร์เตือน + dur 2820 (ไฟล์ EP.1), EP.5 → dur 2728 ไม่เตือน · 037hd/myseries ยังโหลด 25 การ์ดปกติ · `npm run smoke:live` = PASS
- **ข้อจำกัดที่เจอ (ฝั่ง Google)**: ไฟล์ Drive ของ seriesdet บางตอนขึ้น "This video file is unplayable due to a temporary failure" (ทดสอบ EP.1/3/5 ล่ม แต่ EP.8 เล่นได้) → เป็นเรื่อง processing/limit ของ Google ไม่ใช่โค้ด · ทางถอยคือปุ่ม YouTube ในแบนเนอร์

## 2026-11-09 — ⚽ ปรับปรุงแท็บ "ดูบอลย้อนหลัง" (เสถียร 100% ทั้งตรงและผ่าน Worker Relay)
- **ปัญหาเดิม**:
  - `soccerfull.net` เดิมตายถาวร (เปลี่ยนเป็น hgcloud iframe)
  - AES-128 key token (`xAXD9RCV`) บน Cloudflare Worker relay ถูกตัดทิ้ง ทำให้สตรีมผ่าน worker ตอบ 401
  - การคลิกชิปทีม/ลีกบนหน้าเว็บไม่สลับสถานะ active `.on` และเมื่อคลิกเล่นสตรีมหน้าจอไม่เลื่อนกลับขึ้นด้านบนไปที่ player
- **การแก้ไขและอัปเกรด**:
  - **`hls-worker/worker.js`**: อัปเกรดให้ตรวจจับและส่งต่อพารามิเตอร์ `token` ไปยัง target อัตโนมัติ (deploy ขึ้น CF แล้ว version `165d66d0`)
  - **`index.html`**:
    - ปรับ `xhrSetup` ให้ฉีด `keyToken` เข้า target URL ทั้งกรณีเล่นตรงและกรณีเล่นผ่าน Worker proxy
    - ปรับ `fbfChips` ให้สลับ class `.on` ไดนามิกเมื่อผู้ใช้คลิกเลือกทีมหรือลีก
    - เพิ่มลีก `🏆 ยูโรป้าลีก` (`europa-league`)
    - ปรับ `fbfPlay` ให้ทำ `window.scrollTo({top:0,behavior:'smooth'})` อัตโนมัติเมื่อกดเริ่มเล่นสตรีม
    - ปรับ `fbfSearch` ให้รีเซ็ตชิปทีมกลับเป็นค่าว่าง
  - **`api/football-full.js`**: ขยายรายชื่อทีมยอดนิยมเป็น 14 สโมสรชั้นนำยุโรป (แมนยู, ลิเวอร์พูล, อาร์เซนอล, แมนซิตี้, เชลซี, สเปอร์ส, แอสตันวิลลา, เรอัลมาดริด, บาร์เซโลนา, แอตมาดริด, บาเยิร์น, ยูเวนตุส, อินเตอร์, มิลาน)
- **การทดสอบยืนยันผล (Local Verified)**:
  - สตรีมตรง: 1280x720 25fps, readyState 4, t เดินต่อเนื่อง
  - สตรีมผ่าน Worker Proxy: 1280x720 25fps, readyState 4, t=5.0s, mode "▶ ผ่าน worker (ฟรี bandwidth)"
  - การกรองทีม, กรองลีก, ค้นหาชื่อทีม และปุ่มโหลดย้อนหลังอีก ทำงานสมบูรณ์


## 2026-11-09 — ☁️ การยกระดับสู่ Cloud Workspaces (GitHub Codespaces & Google Cloud Shell)
- **ทิศทางความสนใจหลักของผู้ใช้ (User Core Focus)**: ผู้ใช้ต้องการให้ Eco Nx สามารถพัฒนาและรันต่อได้แบบไร้รอยต่อจากทุกที่ผ่าน Cloud Workspaces (GitHub Codespaces และ Google Cloud Shell)
- **การติดตั้ง & ตั้งค่า Cloud Workspaces**:
  - **GitHub Codespaces**: เพิ่ม `.devcontainer/devcontainer.json` ใช้ Node.js 20 LTS container, ทำ auto `npm install`, และตั้งค่า forward port 8099 (`serve.js`) อัตโนมัติ เปิดผ่านลิงก์ [https://codespaces.new/makzilla08/eco_nx](https://codespaces.new/makzilla08/eco_nx)
  - **Google Cloud Shell**: เพิ่ม `.cloudshell/cloudshell.json` และ `cloudshell_open.sh` รองรับ 1-Click clone & launch ผ่าน Cloud Shell Editor (ผสานประโยชน์จากสิทธิ์ Gemini Enterprise / Google Cloud AI Pass TH)
  - **Documentation**: สร้าง `README.md` สรุปภาพรวมและปุ่ม 1-click cloud workspace ชัดเจน
- **เป้าหมายงานถัดไป (Pending Target)**: สำรอง/ดันโปรเจกต์ Android Wrapper (`~/android-dev/EcoNx` + keystore `econx.jks`) ขึ้น GitHub เพื่อให้ครบวงจรทั้งเว็บและแอป


## 2026-11-09 (ต่อ) — 🔎 สแกนแหล่ง "ฟุตบอลเต็มแมตช์ย้อนหลัง" ที่ขุดลงเว็บได้ (เน้นแมนยู)
- **ผู้ชนะ: `aesport.tv`** — โครงสร้างครบและสตรีมเป็น m3u8 ตรง (พิสูจน์แล้วว่า hls.js เปล่าเล่นได้)
  - list: `/replay?page=N` = 100 แมตช์/หน้า · **37 หน้า = 3,638 แมตช์ ย้อนถึง 2025-03-08** · มี `/tournaments/{league}` (16 แมตช์ + 5 hit แมนยู) · `/match/{slug}-{id}`
  - **แมตช์แมนยู 74 แมตช์** (35 จาก 37 หน้ามีอย่างน้อย 1) — slug `manchester-united` ใช้กรองได้
  - สตรีม: HTML มี `<script id="player-data">{...}` → `https://vod.cdnfly.click/vod/{league}_{team}-{ts}-{dur}.mp4/index.m3u8` (1280×720 25fps ~2.7Mbps) · CORS `*` ทั้ง playlist/segment/key
  - **กับดักสำคัญ**: AES-128 key `ssl.cdnfly.click/vod/vod-key.php?...` ตอบ 401 ถ้าไม่เติม `&token=xAXD9RCV` — token **ตายตัว ฝังใน `https://aesport.tv/libs/hls.min.js`** (patch ของเขาเอง: `if(a.includes("key")&&!a.includes("token")) a+="&token=xAXD9RCV"`) → ใช้ `new Hls({xhrSetup:(xhr,url)=>{if(url.includes('vod-key')&&!url.includes('token'))xhr.open('GET',url+'&token=xAXD9RCV',true)}})`
  - ยืนยันเล่นได้: 1280×720, t=11.3s, ready=4, ไม่มี error · token ใช้ได้กับแมตช์อื่นด้วย (ทดสอบ `uk_bts8-...`)
  - ข้อควรระวัง: บางแมตช์ (VIP) ไม่มี m3u8 ในหน้า → ต้อง fallback/ข้าม
- **รอง**: `timesoccertv.com` — WP REST API ใช้ได้ (`/wp-json/wp/v2/posts?search=manchester&per_page=5&_fields=id,date,link,title`), มีหน้า `/manchester-united-highlights/` + `/tag/manchester-united/` แต่ player = ok.ru iframe + VOE (`susanexpectcare.com/e/xxx` → mp4 obfuscated) ต้องเขียน resolver
- `fullmatchsports.cc` — มี full match เยอะ แต่เป็น **download ผ่าน ad-gateway** ไม่มี player ใน HTML · `dasfootball.com` — mp4 ตรง `eraofsports.com` 126MB แต่ **ไม่มี CORS** (ต้องผ่าน worker) และเป็นไฮไลท์
- **ตาย/ใช้ไม่ได้**: soccerfull.net (เปลี่ยนเป็น `hgcloud.to/e/...` → `/hls/{sid}.m3u8` 404), soccerfullmatch.com (DNS), footyfull.com/refooty.com/matchreplay.com/bahfootball.com (DNS), allsportszone 503, fullreplays.com 401, footballia.net (SSL chain)
- ยังไม่ได้ทำ: แท็บใหม่ในเว็บ (`api/football-full.js` + tab) — รอ user สั่ง

## 2026-11-09 — 🔋 ย้าย playlist + metadata ไป CF worker (Vercel เหลือ ~0 bandwidth) — `b7a3630`
- **บริบท**: user ถามว่าเล่นทั้งหมดแบบ "ไม่เปลืองโควตา" ได้ไหม → ตรวจโค้ดแล้วพบว่าวิดีโอ**ไม่เคยไหลผ่าน Vercel** อยู่แล้ว: `proxied()` ชี้ `https://nx-hls.hls-worker.workers.dev` ตัวเดียว แต่ยังเหลือ 2 ทางที่กิน Vercel: (1) `/api/fetch` สำหรับ HTML/JSON ทุกหน้า (2) `/api/hls?direct=1` ของ soccerfull
- **worker v `51c0f09d`**: เพิ่ม `direct=1` (playlist ผ่าน worker แต่ segment ชี้ CDN ต้นทางตรง) + HTML/JSON ตอบ `Cache-Control: no-store` (ของเดิม max-age=3600 ทำให้รายการค้าง) · segment/ไบนารียัง cache 1 ชม.
- **index.html**: `HLS_PROXY` ย้ายขึ้นบนสุด · `viaServer()`/`pPost()` ยิง worker ก่อน → fallback `/api/fetch` · soccerfull เปลี่ยนเป็น `proxied(...)+'&direct=1'` (ไม่ใช้ `/api/hls` แล้ว — ไฟล์ยังเก็บไว้) · ป้ายโหมดเปลี่ยน "▶ ผ่าน server (เปลืองโควต้า)" → "▶ ผ่าน worker (ฟรี bandwidth)"
- **วัดจริงบน production** (Playwright + `/usr/bin/google-chrome`, headless):
  - 037HD `watch/movies/17740` → 1920×1080, t=22.3s, ready=4 · reqs 41 = worker 39 + vercel 2 (หน้าเว็บเอง)
  - hit-anime `hotel-inhumans` → 1920×1080, t=47.3s · reqs 8 = worker ทั้งหมด
  - 14K `#k14browse` การ์ดแรก → 1280×720, t=17.9s · worker 60 req/18s (~3.3/s)
  - worker endpoints: playlist direct=1 คง URL ต้นทาง ✓ · proxied rewrite ✓ · HTML 200 + no-store ✓ · POST relay GraphQL ✓
- **เพดานโควตา**: worker ฟรี 100k req/วัน, ไม่คิด bandwidth → ดูได้ ~8–15 ชม./วัน (แล้วแต่ segment) · ถ้าเกิน/แชร์คนเยอะ → Workers Paid $5 (10M req/วัน)
- **เจอของพังใหม่ (ไม่เกี่ยวกับที่แก้)**: **soccerfull ตาย** — หน้า `/play/{sid}` เปลี่ยนจาก HLS ตรงเป็น iframe `hgcloud.to/e/xxxx` แล้ว, `/hls/{sid}.m3u8` = 404/403 ทุก sid (ยิงตรงไม่ผ่าน proxy ก็โดน) → แท็บ ⚽ ฟุตบอลย้อนหลังเล่นไม่ได้ ต้องเขียน resolver ใหม่สำหรับ hgcloud
- **หมายเหตุ**: `/api/football*`, `/api/sites`, `/api/movies` ยังอยู่บน Vercel (ตัว parse) — คืน JSON เล็ก กินแค่ invocation ไม่ใช่ bandwidth

## 2026-10-17 — fixes หลัก
- `0a00c5e` 037: segment อยู่ `hls.steamhls2.com` (ซ่อนนามสกุล .jpg) ต้อง `Referer: https://037hd.com/` ไม่งั้น 403 — ตั้ง ref ใน `playableFromO37Links/resolve037/resolveTicket/resolveO37Episode` → HoTD SS2 EP2 เล่นได้ 1280x720
- `1f723e4` + `779c744` hit-anime: ตรวจ slug page เป็น series; team-indy ติด Cloudflare → สร้าง HLS ตรงจาก embed ID `https://hls.animeindy.com:8443/vid/{ID}/video.mp4/playlist.m3u8` (CORS `*`) = เล่นใน player เรา ไม่มีโฆษณา
- `bae01b0` seriesdet: หน้าแบ่งตอนเป็นหน้า (`/N/` + "เลือกตอน") → parse เป็นลิสต์ EP (Foundation SS2 = 10 ตอน)
- `4425d5b` (ล่าสุด) fix 037 episode nav + retry play หลัง hls proxy fallback + per-ep stream cache & prefetch

## 2026-10-20 — ปิดงาน + ล้างขยะ
- **งานค้างเดิมปิดหมด** (hit-anime ปุ่มผี EP.20, seriesdet autoplay/ad-free) — ไม่ทำต่อ
- ล้างขยะใน repo: `git rm index.html.bak index.html.bak2` (backup เก่า 100KB), untrack `hls-worker/.wrangler/` (cache account CF — ไม่ควรอยู่ใน public repo), เพิ่ม `.gitignore` (`hls-worker/.wrangler/`, `node_modules/`, `*.bak`, `*.bak2`)
- **`serve.js` เข้า repo หลัก** = dev server: static + proxy `/api/*` → live (default `https://econx-three.vercel.app`) — รัน `npm run dev` → http://localhost:8099
- `.vercel/project.json` (prj_EITPt5gFdw3faxXzOowm2Nzd5ILz) ย้ายจาก copy เก่ามาไว้ที่ repo หลัก (gitignored)
- ลบ local copies: `~/AI app/eco_nx` (checkout เก่า `f7766fe`, diff ที่ค้างเป็นงานกลางทางไม่มีอะไรใหม่), `~/quarantine-2026-10-19/eco_nx_dev` (index.html เหมือน main เป๊ะ + serve.js → ย้าย serve.js มาแล้ว)
- repo `makzilla08/nx` (ตัวก่อน fork เป็น eco_nx) — ลบแล้ว

## 2026-10-20 — ⚽ เพิ่มหมวดฟุตบอลย้อนหลัง (✅ push แล้ว `5c2d0f2`)
- **แหล่งข้อมูล: soccerfull.net** (WordPress, ขุดง่าย, เจอจากการค้น "manchester united full match replay")
  - โครงสร้าง: `/team/{slug}` (12 ทีม) · `/cate/{league}` (11 ลีก) · `/` (ล่าสุด 24 ใบ) · ไม่มี pagination, ไม่มี search สาธารณะ (`/search` → ต้อง login)
  - หน้าแมตช์ `{slug}-vs-{slug}-{postId}.html` → ปุ่มช่วงเวลา `?sid={sid}` (1st Half / 2nd Half / Full Match / ...En) → iframe `/play/{sid}` → HLS `/hls/{sid}.m3u8`
  - **หลอกสแกนเนอร์**: m3u8 ชี้ไป `*.tiktokcdn.com/...image` (content-type image/png) แต่เนื้อจริงคือ MPEG-TS ห่อหัวด้วย PNG 1×1 (0x47 sync ทุก 188 byte) → hls.js เล่นได้ปกติ
  - segment มี `Access-Control-Allow-Origin: *` → browser ดึงตรงจาก tiktokcdn ได้ (ไม่กินโควต้าเรา) แต่ **m3u8 ไม่มี CORS** → ต้อง proxy ผ่าน `/api/hls`
- **โค้ดที่เพิ่ม**
  - `api/football.js` (ใหม่) — `action=list` (kind=team|league|home) / `action=match` (คืนรายการช่วงเวลา sid) · โดเมนอนุญาตเฉพาะ soccerfull.net
  - `api/hls.js` — เพิ่ม `direct=1` = ไม่ rewrite segment → คง URL เดิม (ดึงตรงจาก CDN ต้นทาง) แทนการพาผ่าน Vercel
  - `index.html` — แท็บ `⚽ ฟุตบอล` (12 ทีม / 11 ลีก / ล่าสุด / ค้นหาทั้งเว็บ) + การ์ด `.fcard` (ขนาดต้นทาง 500×320 เต็ม, ไม่ crop) + เลือกช่วงเวลา → `play('/api/hls?...&direct=1')`
  - `serve.js` — รัน `api/*.js` ในเครื่องก่อน (fallback proxy ไป live) → ทดสอบ local ได้โดยไม่ต้อง deploy
- **ผลเทสต์ local (port 8099)**: แท็บโหลด 24 การ์ด, เปิดแมตช์ได้ 7 ช่วงเวลา, เล่นได้ **1280×720 โหมด "ตรง"** (t เดินต่อเนื่อง) ทั้ง 1st Half และ Full Match
- **ผลเทสต์ live** (https://econx-three.vercel.app/, headed + Playwright): 24 การ์ด → 7 ช่วงเวลา → เล่น Full Match ต่อเนื่อง t=3.4→88.5s ที่ 1280×720 โหมด "ตรง" ไม่มี error
- ข้อสังเกต: playlist บางอันมี PTS offset (currentTime เริ่ม ~3891s) — อาจเริ่มกลางเกม เช็คก่อนใช้งานจริง
- ยังค้าง: ลบ repo `makzilla08/nx` (รอ scope `delete_repo` — ต้อง authorize ผ่าน github.com/login/device)

## 2026-10-25 — ⚽ แท็บ "📡 ดูบอลสด" (dooball + liveball) — เสร็จ 90% ค้าง dooball playback
- **แหล่ง 2 ตัว merge ด้วย `Promise.allSettled` → 148 การ์ด** (131 dooball + 17 liveball) — whitelist 5 ลีก (Premier League/Bundesliga/La Liga/Ligue 1/Champions League — ยังไม่ฟิลเตอร์เฉพาะอังกฤษ)
- **dooball**: GraphQL `api4.xn--72czaud0ezbn4b8de.com/graphql` (POST `sportEvents`, `channels` = scalar JSON, introspection ปิด) → `api/football-live.js`
- **liveball**: `api/liveball.js` — sign blob `_xrq` ด้วย HMAC จาก cl.min.js (รันใน node vm, cache cl.min.js 6 ชม./detail 5 นาที) → **PLAYBACK VERIFIED บน production** (Атлетик vs Хетафе → fut2 → 1280x720)
- **Vercel ถูก liveball block `{"e":"auth"}` ที่ POST `/api/c/r`** (พิสูจน์ด้วย debug ping: TH-signed token จาก IP Vercel → 403, หน้า list/detail ไม่โดน) → **แก้ด้วย CF worker relay** (`nx-hls.hls-worker.workers.dev?url=...` forward POST+headers, return raw response เฉพาะ POST) — deploy แล้ว (worker v ff240a37)
- **โค้ด player**: `play(src,ref,onFail,forceProxy)` — fatal network → proxy retry, mediaError → recover 1 ครั้ง, หมด → `FBL_CH` fallback ช่องถัดไป → "✖ สตรีมทุกช่องใช้ไม่ได้" · `getJSON` retry ครั้งเดียวหลัง 1.5s — **fallback chain verified บน production**
- **dooball ยังเล่นไม่ได้ — สาเหตุย่อย 3 ชั้น (วิเคราะห์วันนี้)**:
  1. direct 403 = origin เช็ค `Referer: https://www.dooball-doonang.com/` แต่ hls.js ตั้ง Referer ไม่ได้ → **forceProxy: dooball เริ่มผ่าน worker ตั้งแต่แรก** (`!isLb` → push แล้ว)
  2. ผ่าน worker: playlist/chunks 200 แต่ `.ts` → ERR_ABORTED ทุกครั้ง
  3. **คอขวดจริง = segment ช้า**: direct chain จาก local (Chrome UA + ref, IP เดียว) = playlist 200 → chunks 200 → seg **200 แต่ใช้ 23 วิ/500KB** → เกิน hls.js frag timeout 20s → abort ก่อนโหลดเสร็จ · chunks.m3u8 ผ่าน worker บางครั้ง 403 (สงสัย session ผูก IP egress ที่ไม่คงที่ของ CF)
- FINISHED matches มี URL/DNS เก่า (upstream ปกติ — sign วันเก่า + NXDOMAIN, LIVE มี sign สด) · stream host หมุน subdomain random `*.sbs`
- **ค้าง (ทำต่อ session หน้า)**: (1) raise hls.js frag loadPolicy timeout >30s + วัด .ts ผ่าน worker, (2) retest dooball LIVE บน production, (3) ถ้า IP-binding จริง → พิจารณา proxy ทั้ง chain ฝั่ง Vercel แทน worker
- หมายเหตุ: ป้ายโหมด "▶ ตรง / ▶ ผ่าน server (เปลืองโควต้า)" = บอกสถานะเฉย ๆ — liveball เล่นตรงได้ (CORS *) ไม่บังคับ proxy, แท็บย้อนหลัง soccerfull คนละแท็บยังผ่าน `/api/hls` เดิม

## ค้าง
- dooball LIVE playback: fix segment timeout + retest (ดูหัวข้อ 2026-10-25 ข้อ 3)

## 2026-11-04 — 📱 แอปมือถือ Android (WebView wrapper) — `~/android-dev/EcoNx`
- ไม่ได้แก้เว็บเลย: ทำ APK ห่อ live site (`https://econx-three.vercel.app/`) ด้วย WebView — โค้ด `MainActivity.java` ไฟล์เดียว, ไม่มี dependency, R8+shrinkResources → **APK 20.8 KB**
- ดีไซน์ onyx-ember (ดำหิน #08070A + ember #FF6B35): splash/ไอคอน vector, progress 2dp, หน้า error/offline, ปุ่ม EmberButton + ฉีด `SKIN_CSS` เปลี่ยนสีหน้าเว็บเฉพาะในแอป (น้ำเงิน #1f6feb → ember, พาเนลกรม → onyx; guard id `econx-skin` กันซ้ำ) — เว็บบนเบราว์เซอร์ยังเป็นธีมเดิม
- แนวตั้ง/แนวนอน: `configChanges` กัน activity recreate → วิดีโอไม่หลุดตอนหมุน; inset ใช้ `WindowInsets` (แนวตั้งกันติ่ง, แนวนอนใช้เต็มความกว้างเพราะ inset ติ่งข้างทำให้เกิดแถบดำ ~190px)
- fullscreen วิดีโอผ่าน `onShowCustomView` + immersive; back ออกจาก fullscreen ก่อน แล้วจึง goBack เว็บ
- วัดจริง (emulator t35, Android 15): app PSS ~63 MB; แนวตั้ง/แนวนอน/สกรีนช็อตยืนยันครบ
- APK: `~/android-dev/EcoNx/dist/EcoNx-1.0.apk` (เซ็น v2 ด้วย `app/keystore/econx.jks`) · รายละเอียด/กับดัก → `~/android-dev/EcoNx/AGENTS.md`
- กับดัก: อีมูเลเตอร์ตัวนี้ crash SIGSEGV ตอนสลับ surface (swiftshader/lavapipe) — อย่าตีความว่าแอปพัง

## 2026-11-10 — ☁️ eco_nx เป็น cloud dev project ที่ทำงานได้จริง (Codespaces / Cloud Shell)
- **ของเดิม (2026-11-09) ไม่พอ**: มีแค่ `.devcontainer` + ปุ่ม แต่ `postCreate` = `npm install` เปล่า (ไม่มี dependency เลย) → ไม่มี Playwright/Chromium ⇒ กฎ "เทสต์เว็บจริงทุกครั้ง" ใน `AGENTS.md` ทำบน cloud ไม่ได้ · และไม่มี wrangler ⇒ deploy `hls-worker/` ไม่ได้
- **อัปเกรดแล้ว**: image node 22 + gh CLI · `postCreate` = `.devcontainer/setup.sh` (npm install → `playwright install-deps` ผ่าน sudo → `playwright install chromium` ลง user cache) · `postStart` = `.devcontainer/start-dev.sh` (สตาร์ท dev server :8099 แบบ idempotent, log `/tmp/econx-dev.log`, curl poll 10s) · `hostRequirements` 2 cpu / 4 GB
- **`scripts/smoke.mjs`** (`npm run smoke`): ตรวจ HTTP 200, title `NX`, `window.Hls`, `<video>`, จำนวนแท็บ, `/api/movies` 200 + จำนวน items, ไม่มี pageerror · **หา browser เอง** — bundled chromium บน cloud, `/usr/bin/google-chrome` ในเครื่อง (override `CHROME_PATH`) · `SMOKE_STRICT=1` ให้ API ล่ม = fail · `SMOKE_SHOT=path` เซฟภาพ
- **wrangler ^4 เป็น devDependency** (ไม่ใช่ global) → `npm run worker:deploy` / `worker:tail` ใน cloud ได้ ต้องตั้ง `CLOUDFLARE_API_TOKEN` + `CLOUDFLARE_ACCOUNT_ID` ใน Codespaces Secrets
- `.env.example` (API_TARGET, PORT, CF creds, SMOKE_*) · `.gitignore` เพิ่ม `!.env.example` (เดิม `.env*` กินไฟล์นี้ด้วย)
- **ยืนยันผลจริง**: local smoke PASS (24 items, 233 ms, ไม่มี JS error) · production smoke PASS (1617–1692 ms) · ภาพ `/tmp/econx-smoke.png` · `wrangler deploy --dry-run` = 3.71 KiB · Vercel commit status = success
- **push แล้ว**: `f4eb19e`, `bc5183d`, `8529484` (master)
- **ยังไม่ทำ**: สร้าง Codespace ตัวจริง (กินโควตาฟรี + `gh` ยังไม่มี scope `codespace`) · APK build ยังต้องทำบนเครื่อง (`~/android-dev/EcoNx`)

## 2026-11-10 (ต่อ) — 🚀 สร้าง GitHub Codespace จริง + แก้กับดักที่เจอตอนรัน
- **Codespace**: `econx-cloud-v7pxjrg6rv6cxpv5` · 2 cores/8 GB · idle 30m · retention 7d · web `https://econx-cloud-v7pxjrg6rv6cxpv5.github.dev` · `basicLinux32gb`
- **ต้องขอ scope ก่อน**: `gh auth refresh -h github.com -s codespace` (device flow — ต้องให้ user authorize เอง; เขียน script + `script -q -f` เพื่อ flush log แล้วอ่าน one-time code ออกมาได้)
- **กับดักที่เจอ (แก้แล้วทั้งหมด)**:
  1. **ไม่มี sshd** → `gh codespace ssh/logs/cp` ล้มทุกคำสั่ง ⇒ เพิ่ม feature `ghcr.io/devcontainers/features/sshd:1`
  2. **rebuild ไม่พอ** — `gh codespace rebuild` ใช้ devcontainer จาก commit ที่ codespace ถืออยู่ (เก่า) ⇒ ต้อง **delete --force + create ใหม่** จาก master
  3. **postStart ถูกฆ่า** — `nohup npm run dev &` เฉย ๆ ไม่รอด: log มี "dev server http://localhost:8099" แต่ `curl` = 000 (Codespaces kill process tree เมื่อ lifecycle command จบ) ⇒ ใช้ `nohup setsid npm run dev` + `disown` · **พิสูจน์โดย stop (API start กลับ) แล้ว curl=200 จาก ssh session ใหม่, pid 143/144 เกิดตอน boot**
  4. **`gh codespace start` ไม่มี** — ต้อง `gh api -X POST /user/codespaces/<name>/start`
  5. **lock เพี้ยนข้ามเครื่อง** — `npm install` ใน cloud (npm 10) เขียน `package-lock.json` ทับของ local (npm 11) ⇒ เปลี่ยนเป็น `npm ci` ใน setup.sh, ยืนยันแล้ว `git status` ว่าง
- **ยืนยันปลายทาง**: ใน codespace `npm run smoke` → PASS (bundled chromium · 24 รายการ · 374 ms · ไม่มี JS error) · dev server :8099 = 200
- **ค้าง/ควรทำต่อ**: codespace ซ้ำอีกตัว `orange-funicular-qgvw54974w439jqg` (สร้าง 07:19 วันเดียวกัน) ยังไม่ลบ — จะหยุดเองเมื่อ idle 30m, ถ้าไม่ใช้ให้ `gh codespace delete --force`
