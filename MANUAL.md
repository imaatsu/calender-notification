# Googleカレンダー予定通知スクリプト 操作マニュアル

## 概要

このスクリプトは、Googleカレンダーの当日予定を毎朝7時（日本時間）に自動取得し、SlackとGmailに通知を送信するGoogle Apps Scriptです。

## 主な機能

### ✅ 基本機能
- **毎朝7時自動実行**: 日本時間（JST）で毎朝7時に自動実行
- **複数チャンネル通知**: SlackとGmailに同時送信
- **当日予定の取得**: Asia/Tokyoタイムゾーンで正確な日境界を設定

### ✅ 高度な機能
- **終日予定対応**: 終日予定は「(終日)」と表示
- **複数カレンダー対応**: 複数のGoogleカレンダーから予定を統合取得
- **重複予定除外**: 同じ予定が複数カレンダーに表示されても重複除去
- **参加ステータス考慮**: 「辞退」した予定は自動除外
- **Google Meetリンク抽出**: 会議リンクを自動抽出・整理表示
- **安全な設定管理**: 機密情報はScript Propertiesで管理

## 初回セットアップ手順

### Step 1: Google Apps Scriptプロジェクト作成

1. [Google Apps Script](https://script.google.com/) にアクセス
2. 「新しいプロジェクト」をクリック
3. プロジェクト名を「カレンダー通知」等に変更
4. `Code.gs`ファイルの内容を全て削除
5. GitHubの`code.gs`内容をコピー&ペースト
6. 「保存」をクリック

### Step 2: 権限の許可

初回実行時に以下の権限許可が必要です：

1. **テスト実行**
   ```javascript
   testNotification();
   ```
   を実行

2. **権限確認画面で「許可を確認」をクリック**

3. **必要な権限**
   - ✅ Googleカレンダーの表示と編集
   - ✅ 外部サービスへの接続（Slack）
   - ✅ Gmailでのメール送信

### Step 3: Slack Webhook URL設定

#### 3-1. Slack側でWebhook URL取得
1. [Slack App](https://api.slack.com/apps) にアクセス
2. 「Create New App」→「From scratch」
3. アプリ名とワークスペースを選択
4. 「Incoming Webhooks」を有効化
5. 「Add New Webhook to Workspace」でチャンネル選択
6. 生成されたWebhook URLをコピー

#### 3-2. Google Apps Scriptで設定
```javascript
setSlackWebhookUrl('https://hooks.slack.com/services/YOUR/WEBHOOK/URL');
```

### Step 4: Gmail通知先設定

```javascript
setNotificationEmail('your-email@example.com');
```

### Step 5: トリガー設定（自動実行）

```javascript
setupDailyTrigger();
```

実行後、「毎朝7時(JST)のトリガーを設定しました」と表示されれば成功です。

## 任意設定

### 複数カレンダー設定

デフォルトはメインカレンダーのみですが、複数カレンダーの予定を統合可能：

```javascript
setCalendarIds([
  'primary',  // メインカレンダー
  'calendar1@gmail.com',
  'calendar2@company.com'
]);
```

## 日常操作

### 設定確認
```javascript
showCurrentSettings();
```

**出力例:**
```
=== 現在の設定 ===
Slack Webhook: 設定済み
Email: user@example.com
カレンダー: 3個
トリガー: 1個
```

### テスト実行
```javascript
testNotification();
```

### 設定リセット
```javascript
clearAllProperties();
```

## 通知フォーマット詳細

### Slack通知の特徴
```
📅 *2024年8月22日木曜日の予定*

1. *定例会議*  (メインカレンダー)
　　時間: 09:00 - 10:00
　　場所: 会議室A

2. *プロジェクト打ち合わせ*  (仕事カレンダー)
　　時間: 14:00 - 15:00

*🔗 会議リンク*
1. https://meet.google.com/abc-defg-hij
2. https://meet.google.com/xyz-uvwx-rst
```

**特徴:**
- マークダウン形式でタイトルを強調
- 会議リンクは下部にまとめて表示
- 複数カレンダー使用時はカレンダー名を表示
- Slack特殊文字はエスケープ処理

### Gmail通知の特徴
```
📅 2024年8月22日木曜日の予定
========================================

1. 定例会議  (メインカレンダー)
　　時間: 09:00 - 10:00
　　場所: 会議室A
　　リンク: https://meet.google.com/abc-defg-hij

2. プロジェクト打ち合わせ  (仕事カレンダー)
　　時間: 14:00 - 15:00
　　詳細: 新機能の仕様について議論...
```

**特徴:**
- プレーンテキスト形式
- 各予定に直接リンクを表示
- 150文字以内で詳細を要約表示

## トラブルシューティング

### ❌ 通知が送信されない

**確認項目:**
1. **設定確認**
   ```javascript
   showCurrentSettings();
   ```

2. **Webhook URL確認**
   - SlackのWebhook URLが正しいか
   - `https://hooks.slack.com/services/`で始まるか

3. **メールアドレス確認**
   - `@`マークが含まれているか
   - タイプミスがないか

4. **トリガー確認**
   - `showCurrentSettings()`で「トリガー: 1個」と表示されるか

### ❌ 権限エラー

**解決方法:**
1. Google Apps Scriptの「実行」ボタンで再実行
2. 権限確認画面で「許可」をクリック
3. Googleアカウントでログインし直す

### ❌ カレンダーが取得できない

**確認項目:**
1. **カレンダーIDの確認**
   ```javascript
   // メインカレンダーに戻す
   clearAllProperties();
   ```

2. **カレンダー共有設定**
   - カレンダーの共有設定で閲覧権限があるか
   - 会社カレンダーの場合、アクセス権限があるか

### ❌ 重複した予定が表示される

**原因と解決:**
- 同じ予定が複数カレンダーに存在
- スクリプトが自動で重複除去するため通常は発生しない
- 発生する場合は最新版に更新

### ❌ 終日予定の時間がおかしい

**仕様:**
- 終日予定は「(終日)」と表示される
- 時間の表示がある場合は、終日予定として設定されていない可能性

## メンテナンス

### 定期確認事項

**月1回:**
- `showCurrentSettings()`で設定確認
- `testNotification()`でテスト実行

**必要に応じて:**
- Slack Webhook URLの更新（Slackアプリ再作成時）
- 通知先メールアドレスの変更
- カレンダー追加・削除

### バックアップ

**設定のバックアップ:**
```javascript
// 現在の設定を確認してメモ
showCurrentSettings();
```

**スクリプトのバックアップ:**
- Google Apps Scriptの「版」機能で自動保存
- 必要に応じて手動でコードをコピー保存

## 高度なカスタマイズ

### 実行時間の変更

**注意:** コード修正が必要

`setupDailyTrigger()`関数内の`atHour(7)`を変更：
```javascript
.atHour(9)  // 9時に変更
```

### 通知フォーマットのカスタマイズ

**Slack通知のカスタマイズ:**
`formatEventsForSlack()`関数を修正

**Gmail通知のカスタマイズ:**
`formatEventsForEmail()`関数を修正

### 除外条件の追加

特定のキーワードを含む予定を除外したい場合、`getTodaysEvents()`関数の`.filter()`部分を修正

## サポート

### よくある質問
- **Q: 祝日も通知されますか？**
  - A: カレンダーに登録されている予定は全て通知されます

- **Q: 複数のSlackチャンネルに送信できますか？**
  - A: 現在は1つのWebhook URLのみ対応。複数送信にはコード修正が必要

- **Q: 予定がない日も通知されますか？**
  - A: 予定がない場合は通知されません

### 問題報告
GitHubのIssuesで報告してください：
https://github.com/imaatsu/calender-notification/issues