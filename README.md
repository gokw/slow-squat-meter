# スロースクワットメーター

**食べたいに勝つ。** スロースクワットと「食べたい！」の衝動を記録して、やりきったら声で称賛するアプリ。

- スクワット：「Down → Ten〜Six（下ろす）→ Up → Five〜One（上げる）」を音声でカウント。Down/Upで振動
- 食べたい！：強さを選び、スクワットか10分待つで対抗。勝ったら「You won!」
- 1日の目標回数と今週の勝率をメーター表示。記録はCSVで書き出し
- Androidアプリ版：目標に届いていない日だけ、決まった時刻にリマインド通知。10分待ちの終了も通知

## 構成

```
docs/   本体（Web）。GitHub Pages で公開。見た目も処理もすべてここ
  native.js   アプリ機能（通知・振動）を呼ぶ唯一の窓口。殻を替えるときはここだけ直す
app/    Android用の殻（Capacitor）。起動すると Pages の URL を表示するだけ
.github/workflows/apk.yml   app/ を変えたときに APK をビルドして Releases に置く
```

## 更新のしかた

| 変えるもの | 反映 |
|---|---|
| `docs/` の中身（見た目・処理・通知の文面や時刻） | push → アプリを開き直すだけ |
| `app/`（アプリの機能そのもの） | push → Actions が APK を作る → 入れ直し |

## 初回セットアップ

1. Settings → Pages → Source を「Deploy from a branch」、`main` / `/docs` にする
2. Settings → Secrets and variables → Actions に `ANDROID_KEYSTORE_B64` と `ANDROID_KEYSTORE_PASS` を登録
3. Actions → Android APK → Run workflow
4. スマホで https://github.com/gokw/slow-squat-meter/releases/latest/download/slow-squat-meter.apk を開いてインストール
5. アプリの設定で通知を許可。「時刻どおりに鳴らす設定を開く」で「アラームとリマインダー」を許可。電池の最適化は「制限なし」に

署名鍵（release.jks）とパスワードは必ず別の場所にも保管すること。失くすと上書き更新できない。

## メモ

- 音声：Piper TTS（en_US lessac medium）で生成。個人利用の範囲で使用
- 記録は端末内（WebViewのlocalStorage）。機種変更の前にCSVで書き出す
- アプリはPagesのURLを読み込むため、オフラインでは開けない
