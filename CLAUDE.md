# スロースクワットメーター — 開発メモ（Claude Code 用）

「食べたいに勝つ」。声でカウントするスロースクワットと、「食べたい！」の衝動に勝った記録をつける個人用アプリ。
利用者はオーナー本人（Android）。返答は日本語、簡潔に。iPhone 対応は考えない。

## 構成

```
docs/                 本体（Web）。GitHub Pages（main /docs）で https://gokw.github.io/slow-squat-meter/
  index.html          画面・処理すべて（1ファイル、1画面）
  native.js           アプリ機能（通知・振動）を呼ぶ唯一の窓口
  sw.js               Service Worker（ブラウザ版のみ登録。更新時は CACHE の番号を上げる）
  voice/*.mp3         音声（Piper で生成）
  privacy.html        プライバシーポリシー（Play に登録済みのURL）
app/                  Android の殻（Capacitor 8）。server.url で Pages を読み込むだけ
  native-res/         Android の res に足すファイル（アイコン長押しのショートカット）。apk.yml でコピー
.github/workflows/apk.yml   app/ か workflow の変更で APK と AAB をビルド → Releases（apk-N）
tools/voice/generate.sh     音声の作り直し
play/                 Play 掲載用の画像（フィーチャーグラフィック）
PLAY.md               Google Play テスト（内部・クローズド）の手順・入力内容・掲載文・リリースノート
```

## 守ること（設計方針）

- **見た目と処理は docs/ だけで完結させる。** push → 再読み込みで反映。APK の入れ直しはアプリ機能を増やすときだけ。
- **Capacitor にはいつでも乗り換えられるように。** Capacitor を触るのは `docs/native.js` だけ。index.html から `window.Capacitor` を直接呼ばない。
  新しいアプリ機能は native.js に関数を足し、ブラウザでは何もしない（または代替動作）ようにする。
- 画面はホーム・記録（#log）・設定（#settings）の3つを index.html の中で切り替える（hash で、戻るボタン対応）。右上の ≡ メニューから記録・設定・CSV・プライバシー／クレジット。
- ホームのメインエリアはモード（idle / urgeLv / squat / more / wait / ask / praise / ate / choiReady）で切り替える。グラフ（7/14/30/90日、`settings.range`）はホームに残す。
- 記録は端末内の localStorage（`sq_events`, `sq_settings`, 10分待ち中は `sq_pending`）。外部送信しない（プライバシーポリシーと Play のデータセーフティの前提）。
- 外部へ送信する機能を足すなら、privacy.html と Play のデータセーフティも直す。

## スクワットの仕様

- 1回 = 下ろす6秒（Down, 5..1）→ 下で止め2秒（Hold）→ 上げる6秒（Up, 5..1）→ 上で止め2秒（ピッ。5回目後 Halfway、残り3回 Three more、残り1回 Last one）。秒数は設定で変更可。
- 開始前に5秒カウントダウン（Five..One）。1セット10回、最後の回は上で止めない。
- セット後「One more set?」→ インターバル（既定15秒、設定で変更可）待つ。行く → 5秒カウントダウンで次セット。終わる／無回答 → Great work today! と「おつかれさまでした！」。
- 音声は Web Audio で開始時に1セット分を予約再生（秒刻みが正確）。`buildSet()` が秒ごとの台本。
- 記録は1回の実施ごとに `{k:'s', sets, plan, done, ok}`。

## ちょいスク

- 回数を決めずに始め、「ここで終わる」まで続く（テンポ・声・5秒カウントダウンは通常と同じ、毎回上で止めてピッ、「もう1セット？」なし）。音声は20回分ずつ予約し、残り60秒で次を足す（`extendChoi`）。
- 記録は `{k:'s', c:1, sets:0, plan:0, done}`。今日の回数・連続・グラフに含める。
- 起動：ホームのボタン／アイコン長押し（アプリ：`app/native-res/xml/shortcuts.xml` の `ssm://choi` を `@capacitor/app` で受ける）／ブラウザのホーム画面アイコン長押し（manifest の shortcuts、`?choi=1`）。窓口は `Native.onLaunch`。
- 声がすぐ出せない（自動再生の制限）ときは「スタート」ボタンを出す（choiReady）。

## 何か食べたい、、、（旧「食べたい！」）

強さ（弱い/普通/強い）→ スクワットで対抗 or 10分待つ（native で終了通知 id 900）→「まだ食べたい？」→ 勝ち（称賛）/ 食べた。`{k:'u', lv, m, r}`。

## 通知（アプリ版のみ）

- 目標未達の日だけ指定時刻にリマインド。7日先まで一回ずつ予約（id 100–106）、開くたび・記録のたびに予約し直す。
- 時刻どおりに鳴らすには「アラームとリマインダー」の許可が必要（設定欄にボタンあり）。

## ビルドと署名

- Secrets: `ANDROID_KEYSTORE_B64`, `ANDROID_KEYSTORE_PASS`（キーのエイリアス `ssm`）。鍵はリポジトリに入れない。
- APK は `--signing-type apksigner`（v2署名）。jarsigner の v1 署名だけだと端末で「パッケージが無効」になる。
- AAB は gradle bundleRelease → jarsigner SHA256 で署名（Play のアップロード鍵）。
- versionCode = workflow の run_number。
- Actions の状態は `curl https://api.github.com/repos/gokw/slow-squat-meter/actions/runs` で確認できる（公開リポジトリ）。

## 音声のライセンス

- 使ってよいのは Piper の **LibriTTS（CC BY 4.0、一から学習）**。クレジットを画面下と掲載文に表示している。
- **lessac は元データが研究目的限定。配布物に使わない。** 現在の docs/voice は LibriTTS 話者 0（候補A）。

## 残タスク

1. （済）声を LibriTTS 話者 0 に差し替え。
2. （済）Google Play 内部テスト：公開し、自分の端末で Play 版を確認済み。
3. クローズドテストへ移行（手順とリリースノートは PLAY.md 6章）→ 12人・14日 → 製品版へのアクセスを申請。
4. 実機で 6-2-6-2 のテンポ・声・振動・通知を確認して調整。
5. 一般公開は個人アカウントの「12人・14日のクローズドテスト」条件を満たしてから。
