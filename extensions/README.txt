Manalog. 拡張機能 (.manalogext) v2 作成ガイド
=============================================

1. ファイル拡張子
   `.manalogext` （UTF-8 の JSON 形式）

2. 構造仕様
   - id          : (必須) 一意のID
   - name        : (必須) 表示名
   - version     : バージョン
   - author      : 作者名
   - description : 機能説明
   - mountPoint  : "dashboard-side" | "dashboard-main" | "extensions-panel"
   - styles      : 専用CSS文字列
   - html        : 初期HTML文字列
   - script      : "function(api) { ... }"

3. 強化された api オブジェクト
   - api.container                 : マウント先DOM要素
   - api.getData()                 : 学習データのコピーを取得
   - api.getStats()                : { totalMinutes, todayMinutes, weekMinutes, totalLogs }
   - api.toast(msg)                : トースト通知表示
   - api.on(event, fn)             : "logSaved" / "heartWeatherSaved" / "timerTick" / "tabChanged"
   - api.ui.progressBar(pct, col)  : ガラス調プログレスバーHTML生成
   - api.actions.navigate(tab)     : タブ移動
   - api.actions.addLog(entry)     : 学習ログをプログラムから追加
   - api.storage.get() / set(val)  : 拡張機能専用の永続ストレージ