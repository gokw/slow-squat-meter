// 更新を出したら CACHE の番号を上げる（ネット優先なので上げ忘れても次回の読み込みで反映される）
const CACHE = 'ssm-v2';
const FILES = ["./", "index.html", "native.js", "manifest.json", "icon-192.png", "icon-512.png", "voice/awesome.mp3", "voice/down.mp3", "voice/eight.mp3", "voice/five.mp3", "voice/four.mp3", "voice/goodjob.mp3", "voice/great_job.mp3", "voice/great_work_today.mp3", "voice/halfway.mp3", "voice/hold.mp3", "voice/last_one.mp3", "voice/nice_work.mp3", "voice/nine.mp3", "voice/one.mp3", "voice/one_more_set.mp3", "voice/proud.mp3", "voice/seven.mp3", "voice/six.mp3", "voice/strong_choice.mp3", "voice/ten.mp3", "voice/three.mp3", "voice/three_more.mp3", "voice/two.mp3", "voice/up.mp3", "voice/well_done.mp3", "voice/you_did_it.mp3", "voice/you_won.mp3"];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { const c = r.clone(); caches.open(CACHE).then(x => x.put(e.request, c)); return r; }).catch(() => caches.match(e.request)));
});
