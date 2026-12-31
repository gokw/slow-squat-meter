/*
 * native.js — アプリ（殻）の機能を呼ぶ唯一の窓口。
 * 本体（index.html）はこのファイルの Native だけを使う。
 * 殻を Capacitor から別のもの（自作Kotlinなど）に替えるときは、このファイルだけ書き換える。
 *
 * Native.isApp            アプリとして動いているか
 * Native.vibrate(ms)      振動（ブラウザでもAndroidのChromeなら効く）
 * Native.ensurePermission() 通知の許可を求める。true/false
 * Native.schedule(list)   通知を予約 [{id, at: Date, title, body}]
 * Native.cancel(ids)      予約を取り消す
 * Native.exactAlarm()     時刻どおりに鳴らせるか（'granted' | 'denied' | 'na'）
 * Native.openExactAlarmSetting() 時刻どおりに鳴らす設定画面を開く
 * Native.onLaunch(cb)     ショートカットからの起動を知らせる。cb('choi')
 *                         アプリ：アイコン長押し（ssm://choi）／ブラウザ：manifest の shortcuts（?choi=1）
 */
(function () {
  const C = window.Capacitor;
  const isApp = !!(C && C.isNativePlatform && C.isNativePlatform());
  let LN = null;
  if (isApp) {
    try { LN = (C.Plugins && C.Plugins.LocalNotifications) || C.registerPlugin('LocalNotifications'); } catch (e) { LN = null; }
  }
  const has = name => !!(LN && typeof LN[name] === 'function');
  let APP = null;
  if (isApp) {
    try { APP = (C.Plugins && C.Plugins.App) || C.registerPlugin('App'); } catch (e) { APP = null; }
  }
  const actionOf = url => /choi/.test(String(url || '')) ? 'choi' : null;

  window.Native = {
    isApp,
    canNotify: isApp && !!LN,
    vibrate(ms) { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} },
    async ensurePermission() {
      if (!LN) return false;
      try {
        let p = await LN.checkPermissions();
        if (p.display !== 'granted') p = await LN.requestPermissions();
        return p.display === 'granted';
      } catch (e) { return false; }
    },
    async schedule(list) {
      if (!LN || !list.length) return;
      try {
        await LN.schedule({ notifications: list.map(n => ({
          id: n.id, title: n.title, body: n.body,
          schedule: { at: n.at, allowWhileIdle: true }
        })) });
      } catch (e) {}
    },
    async cancel(ids) {
      if (!LN || !ids.length) return;
      try { await LN.cancel({ notifications: ids.map(id => ({ id })) }); } catch (e) {}
    },
    async exactAlarm() {
      if (!has('checkExactNotificationSetting')) return 'na';
      try { const r = await LN.checkExactNotificationSetting(); return r.exact_alarm === 'granted' ? 'granted' : 'denied'; } catch (e) { return 'na'; }
    },
    async openExactAlarmSetting() {
      if (has('changeExactNotificationSetting')) { try { await LN.changeExactNotificationSetting(); } catch (e) {} }
    },
    onLaunch(cb) {
      // 起動時の分は1回だけ（再読み込みで繰り返さない）
      const once = a => { if (!a) return; try { if (sessionStorage.getItem('ssm_launch')) return; sessionStorage.setItem('ssm_launch', '1'); } catch (e) {} cb(a); };
      if (APP) {
        try { APP.getLaunchUrl().then(r => once(actionOf(r && r.url))).catch(() => {}); } catch (e) {}
        try { APP.addListener('appUrlOpen', e => { const a = actionOf(e && e.url); if (a) cb(a); }); } catch (e) {}
      } else if (/[?&]choi=1/.test(location.search)) {
        try { history.replaceState(null, '', location.pathname + location.hash); } catch (e) {}
        cb('choi');
      }
    }
  };
})();
