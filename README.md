# Googleカレンダー予定通知スクリプト

Googleカレンダーの当日予定を毎朝7時にSlackとGmailに自動送信するGoogle Apps Scriptです。

## 機能

- 毎朝7時(JST)に当日の予定を自動取得
- SlackとGmailに同時通知
- 終日予定、複数カレンダー対応
- 重複予定の自動除外
- Google Meetリンクの抽出・表示
- 参加辞退した予定は除外

## セットアップ

### 1. Google Apps Scriptプロジェクトを作成

1. [Google Apps Script](https://script.google.com/)にアクセス
2. 新しいプロジェクトを作成
3. `code.gs`の内容をコピー&ペースト

### 2. 必要な設定

#### Slack Webhook URL設定
```javascript
setSlackWebhookUrl('https://hooks.slack.com/services/YOUR/WEBHOOK/URL');
```

#### 通知先メールアドレス設定
```javascript
setNotificationEmail('your-email@example.com');
```

#### 複数カレンダー設定（任意）
```javascript
setCalendarIds(['calendar1@gmail.com', 'calendar2@gmail.com']);
```

#### 毎朝7時の自動実行トリガー設定
```javascript
setupDailyTrigger();
```

### 3. 権限の許可

初回実行時に以下の権限を許可してください：
- Googleカレンダーの読み取り
- Gmailの送信
- 外部サービス（Slack）への接続

## 使用方法

### テスト実行
```javascript
testNotification();
```

### 現在の設定確認
```javascript
showCurrentSettings();
```

### 設定のクリア
```javascript
clearAllProperties();
```

## 通知フォーマット

### Slack
- マークダウン形式
- 会議リンクを別セクションにまとめて表示
- カレンダー名表示（複数カレンダー使用時）

### Gmail
- プレーンテキスト形式
- 日本語日時表記
- 整理された行フォーマット

## 注意事項

- Script Propertiesで機密情報を管理
- タイムゾーンはAsia/Tokyo固定
- 参加ステータスが「辞退」の予定は除外
- 重複予定はイベントIDまたは時刻+タイトルで除外

## トラブルシューティング

### よくある問題

1. **通知が送信されない**
   - Webhook URLとメールアドレスが正しく設定されているか確認
   - トリガーが設定されているか確認（`showCurrentSettings()`）

2. **権限エラー**
   - Google Apps Scriptの実行時権限を再度許可

3. **カレンダーが取得できない**
   - カレンダーIDが正しいか確認
   - カレンダーへのアクセス権限があるか確認

## ライセンス

MIT License