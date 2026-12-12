/**
 * Notion の Calendar DB を calendar.json に書き出して GitHub に push する
 *
 * 置き方: 書き出しスクリプト（notion_to_json.gs）と同じプロジェクトに、このファイルを足すだけ。
 *   既存の queryDataSourceAll / extractValue / saveJsonFile / pushToGitHub をそのまま使う。
 * 使い方: syncAll（毎朝のトリガーで動いている関数）の最後に exportAllCalendar(); を1行足す。
 * 動作確認: testFetchCalendar … 先頭5件をログに出す（書き込みなし）
 *
 * 出力: [{ name, start, end, category:[...], parent }]
 *   parent はツアー（親）の名前。会場ごとの日程（子）にだけ入る
 */
const CALENDAR_DS = '2a99a5e1-8032-80db-a227-000bf3067cd9';

function buildCalendarList_() {
  const pages = queryDataSourceAll(CALENDAR_DS);
  const nameById = {};
  pages.forEach(function (p) {
    nameById[p.id.replace(/-/g, '')] = (extractValue(p.properties['名前']) || '').trim();
  });
  const out = pages.map(function (p) {
    const pr = p.properties;
    const d = pr['期間'] && pr['期間'].date;
    const parentRel = (pr['親アイテム'] && pr['親アイテム'].relation) || [];
    const parent = parentRel.length ? nameById[parentRel[0].id.replace(/-/g, '')] || null : null;
    return {
      name: nameById[p.id.replace(/-/g, '')],
      start: d ? String(d.start).slice(0, 10) : null,
      end: d && d.end ? String(d.end).slice(0, 10) : null,
      category: ((pr['Category'] && pr['Category'].multi_select) || []).map(function (o) { return o.name; }),
      parent: parent,
    };
  }).filter(function (e) { return e.name && e.start; });
  out.sort(function (a, b) { return a.start < b.start ? -1 : a.start > b.start ? 1 : 0; });
  return out;
}

function exportAllCalendar() {
  const list = buildCalendarList_();
  const json = JSON.stringify(list, null, 2);
  saveJsonFile('calendar.json', json);
  pushToGitHub('calendar.json', json, 'calendar.json を自動更新');
  Logger.log('Calendar件数: ' + list.length);
}

function testFetchCalendar() {
  const list = buildCalendarList_();
  Logger.log('Calendar件数: ' + list.length);
  Logger.log(JSON.stringify(list.slice(0, 5), null, 2));
}
