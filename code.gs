/**
 * Googleカレンダー予定の朝通知スクリプト
 * 毎朝7時に当日の予定をSlackとGmailに自動送信
 */

const TIMEZONE = "Asia/Tokyo";

function sendDailyNotification() {
  const events = getTodaysEvents();
  
  if (events.length === 0) {
    console.log('今日の予定はありません');
    return;
  }
  
  const slackMessage = formatEventsForSlack(events);
  const emailMessage = formatEventsForEmail(events);
  
  sendToSlack(slackMessage);
  sendToGmail(emailMessage);
  
  console.log(`通知を送信しました: ${events.length}件の予定`);
}

function getTodaysEvents() {
  const calendarIds = getCalendarIds();
  const { startOfDay, endOfDay } = getTodayBoundaries();
  
  let allEvents = [];
  
  calendarIds.forEach(calendarId => {
    try {
      const calendar = CalendarApp.getCalendarById(calendarId) || CalendarApp.getDefaultCalendar();
      const events = calendar.getEvents(startOfDay, endOfDay);
      
      const filteredEvents = events
        .filter(event => {
          const status = event.getMyStatus();
          return status !== CalendarApp.GuestStatus.NO;
        })
        .map(event => {
          const desc = (event.getDescription && event.getDescription()) || '';
          // Google MeetリンクはAPIから直接取得（あれば最優先）
          const meet = (typeof event.getHangoutLink === 'function') ? (event.getHangoutLink() || '') : '';
          // descからURLを抽出（Meet優先→その他URL）
          const linkArr =
            (meet ? [meet] : (desc.match(/https:\/\/meet\.google\.com\/[^\s<>"']+/) || desc.match(/https:\/\/[^\s<>"']+/)));
          return {
            id: (typeof event.getId === 'function') ? event.getId() : '',
            title: event.getTitle(),
            startTime: event.getStartTime(),
            endTime: event.getEndTime(),
            location: event.getLocation() || '',
            description: desc,
            isAllDay: event.isAllDayEvent(),
            htmlLink: linkArr,
            calendarName: calendar.getName()
          };
        });
      
      allEvents = allEvents.concat(filteredEvents);
    } catch (error) {
      console.log(`カレンダー取得エラー (${calendarId}): ${error.message}`);
    }
  });
  
  // 重複除外（id優先。なければタイトル＋開始＋終了＋場所で判定）
  const seen = new Set();
  allEvents = allEvents.filter(e => {
    const key = e.id ? `id:${e.id}` :
      `ts:${e.title}|${e.startTime.getTime()}|${e.endTime.getTime()}|${e.location}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  return allEvents.sort((a, b) => a.startTime - b.startTime);
}

function getTodayBoundaries() {
  const now = new Date();
  const today = new Date(now.toLocaleDateString('en-CA', { timeZone: TIMEZONE }));
  
  const startOfDay = new Date(today.getTime());
  const endOfDay = new Date(today.getTime() + 24 * 60 * 60 * 1000);
  
  return { startOfDay, endOfDay };
}

function getCalendarIds() {
  const customCalendars = PropertiesService.getScriptProperties().getProperty('CALENDAR_IDS');
  if (customCalendars) {
    try {
      const parsed = JSON.parse(customCalendars);
      return Array.isArray(parsed) ? parsed : [parsed];
    } catch (error) {
      // 文字列として直接設定されている場合（旧形式）
      console.log('カレンダーID設定を配列形式に変換します');
      return [customCalendars];
    }
  }
  // デフォルト：自分のメインカレンダーIDを返す
  return [CalendarApp.getDefaultCalendar().getId()];
}

function formatEventsForSlack(events) {
  const today = new Date();
  const dateStr = new Intl.DateTimeFormat('ja-JP', {
    timeZone: TIMEZONE,
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    weekday: 'long'
  }).format(today);
  
  let message = `📅 *${dateStr}の予定*\n\n`;
  let meetLinks = [];
  
  events.forEach((event, index) => {
    const title = escapeSlackText(event.title);
    let timeStr;
    
    if (event.isAllDay) {
      timeStr = '(終日)';
    } else {
      const startTime = new Intl.DateTimeFormat('ja-JP', {
        timeZone: TIMEZONE,
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
      }).format(event.startTime);
      const endTime = new Intl.DateTimeFormat('ja-JP', {
        timeZone: TIMEZONE,
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
      }).format(event.endTime);
      timeStr = `${startTime} - ${endTime}`;
    }
    
    message += `${index + 1}. *${title}*${event.calendarName ? `  (${escapeSlackText(event.calendarName)})` : ''}\n`;
    message += `　　時間: ${timeStr}\n`;
    
    if (event.location) {
      const location = escapeSlackText(event.location);
      message += `　　場所: ${location}\n`;
    }
    
    if (event.htmlLink && event.htmlLink[0]) {
      meetLinks.push(`${index + 1}. ${event.htmlLink[0]}`);
    }
    
    message += '\n';
  });
  
  if (meetLinks.length > 0) {
    message += '*🔗 会議リンク*\n';
    meetLinks.forEach(link => {
      message += `${link}\n`;
    });
  }
  
  return message;
}

function formatEventsForEmail(events) {
  const today = new Date();
  const dateStr = new Intl.DateTimeFormat('ja-JP', {
    timeZone: TIMEZONE,
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    weekday: 'long'
  }).format(today);
  
  let message = `📅 ${dateStr}の予定\n`;
  message += '='.repeat(40) + '\n\n';
  
  events.forEach((event, index) => {
    let timeStr;
    
    if (event.isAllDay) {
      timeStr = '(終日)';
    } else {
      const startTime = new Intl.DateTimeFormat('ja-JP', {
        timeZone: TIMEZONE,
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
      }).format(event.startTime);
      const endTime = new Intl.DateTimeFormat('ja-JP', {
        timeZone: TIMEZONE,
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
      }).format(event.endTime);
      timeStr = `${startTime} - ${endTime}`;
    }
    
    message += `${index + 1}. ${event.title}${event.calendarName ? `  (${event.calendarName})` : ''}\n`;
    message += `　　時間: ${timeStr}\n`;
    
    if (event.location) {
      message += `　　場所: ${event.location}\n`;
    }
    
    if (event.htmlLink && event.htmlLink[0]) {
      message += `　　リンク: ${event.htmlLink[0]}\n`;
    }
    
    if (event.description && event.description.trim()) {
      const cleanDesc = event.description
        .replace(/https:\/\/[^\s<>"']+/g, '')
        .trim();
      if (cleanDesc) {
        const shortDesc = cleanDesc.length > 150 
          ? cleanDesc.substring(0, 150) + '...' 
          : cleanDesc;
        message += `　　詳細: ${shortDesc}\n`;
      }
    }
    
    message += '\n';
  });
  
  return message;
}

function escapeSlackText(text) {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function sendToSlack(message) {
  const webhookUrl = PropertiesService.getScriptProperties().getProperty('SLACK_WEBHOOK_URL');
  
  if (!webhookUrl) {
    console.log('Slack Webhook URLが設定されていません');
    return;
  }
  
  const payload = {
    text: message,
    username: 'カレンダー通知',
    icon_emoji: ':calendar:'
  };
  
  const options = {
    method: 'POST',
    contentType: 'application/json',
    payload: JSON.stringify(payload)
  };
  
  try {
    const response = UrlFetchApp.fetch(webhookUrl, options);
    if (response.getResponseCode() === 200) {
      console.log('Slack通知を送信しました');
    } else {
      console.log(`Slack送信エラー: ${response.getResponseCode()}`);
    }
  } catch (error) {
    console.log(`Slack送信エラー: ${error.message}`);
  }
}

function sendToGmail(message) {
  const email = PropertiesService.getScriptProperties().getProperty('NOTIFICATION_EMAIL');
  
  if (!email) {
    console.log('通知先メールアドレスが設定されていません');
    return;
  }
  
  const today = new Date();
  const dateStr = new Intl.DateTimeFormat('ja-JP', {
    timeZone: TIMEZONE,
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    weekday: 'long'
  }).format(today);
  const subject = `📅 ${dateStr}の予定通知`;
  
  try {
    MailApp.sendEmail({
      to: email,
      subject: subject,
      body: message
    });
    console.log('Gmail通知を送信しました');
  } catch (error) {
    console.log(`Gmail送信エラー: ${error.message}`);
  }
}

function setupDailyTrigger() {
  const existingTriggers = ScriptApp.getProjectTriggers()
    .filter(trigger => trigger.getHandlerFunction() === 'sendDailyNotification');
  
  existingTriggers.forEach(trigger => {
    try {
      ScriptApp.deleteTrigger(trigger);
      console.log('既存のトリガーを削除しました');
    } catch (error) {
      console.log(`トリガー削除エラー: ${error.message}`);
    }
  });
  
  try {
    ScriptApp.newTrigger('sendDailyNotification')
      .timeBased()
      .everyDays(1)
      .atHour(7)
      .inTimezone(TIMEZONE)
      .create();
      
    console.log('毎朝7時(JST)のトリガーを設定しました');
  } catch (error) {
    console.log(`トリガー作成エラー: ${error.message}`);
  }
}

function setSlackWebhookUrl(url) {
  if (!url || !url.startsWith('https://hooks.slack.com/')) {
    console.log('無効なSlack Webhook URLです');
    return;
  }
  PropertiesService.getScriptProperties().setProperty('SLACK_WEBHOOK_URL', url);
  console.log('Slack Webhook URLを設定しました');
}

function setNotificationEmail(email) {
  if (!email || !email.includes('@')) {
    console.log('無効なメールアドレスです');
    return;
  }
  PropertiesService.getScriptProperties().setProperty('NOTIFICATION_EMAIL', email);
  console.log('通知先メールアドレスを設定しました');
}

function setCalendarIds(calendarIds) {
  if (!Array.isArray(calendarIds)) {
    console.log('カレンダーIDは配列で指定してください');
    return;
  }
  PropertiesService.getScriptProperties().setProperty('CALENDAR_IDS', JSON.stringify(calendarIds));
  console.log(`${calendarIds.length}個のカレンダーを設定しました`);
}

function clearAllProperties() {
  const properties = PropertiesService.getScriptProperties();
  properties.deleteProperty('SLACK_WEBHOOK_URL');
  properties.deleteProperty('NOTIFICATION_EMAIL');
  properties.deleteProperty('CALENDAR_IDS');
  console.log('すべての設定をクリアしました');
}

function showCurrentSettings() {
  const properties = PropertiesService.getScriptProperties();
  const settings = properties.getProperties();
  
  console.log('=== 現在の設定 ===');
  console.log(`Slack Webhook: ${settings.SLACK_WEBHOOK_URL ? '設定済み' : '未設定'}`);
  console.log(`Email: ${settings.NOTIFICATION_EMAIL || '未設定'}`);
  console.log(`カレンダー: ${settings.CALENDAR_IDS ? JSON.parse(settings.CALENDAR_IDS).length + '個' : 'デフォルト'}`);
  
  const triggers = ScriptApp.getProjectTriggers()
    .filter(trigger => trigger.getHandlerFunction() === 'sendDailyNotification');
  console.log(`トリガー: ${triggers.length}個`);
}

function testNotification() {
  console.log('=== テスト通知を実行します ===');
  sendDailyNotification();
}