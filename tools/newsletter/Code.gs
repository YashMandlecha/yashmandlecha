/* Blog newsletter for yashmandlecha.com. Runs as a Google Apps Script; see README.md.
   Sign-ups arrive already encrypted by the visitor's browser. This script never sees a sign-up
   address in plain text; it only stores the encrypted line in a private GitHub repository.
   Addresses are decrypted in the owner's browser (Send.html) and sent from the owner's Gmail.
   Script property needed: GITHUB_TOKEN. Optional: GITHUB_REPO. Never put the token in this file. */
const SITE = 'https://yashmandlecha.com/';
const NAME = 'Yash Mandlecha';
const LIST = 'subscribers.txt', KEYS = 'keys.json', SENT = 'sent.json';
const MAX_LINES = 2500, MAX_PER_HOUR = 30;

/* ---------- Public: anyone can reach these two ---------- */
function doGet(e) {
  if (e && e.parameter && e.parameter.action === 'key') return json_({key: publicKey_()});
  if (!isOwner_()) return ContentService.createTextOutput('Nothing to see here.');
  return HtmlService.createHtmlOutputFromFile('Send').setTitle('Send a blog email')
    .addMetaTag('viewport', 'width=device-width,initial-scale=1');
}

function doPost(e) {
  try {
    const data = JSON.parse(e.postData.contents);
    if (data.website) return json_({ok: true});                       // hidden field: only bots fill it in
    const line = String(data.c || '');
    if (!/^[A-Za-z0-9+\/]{342}==$/.test(line)) return json_({ok: false});
    return json_(locked_(() => {
      const cache = CacheService.getScriptCache(), n = Number(cache.get('signups')) || 0;
      if (n >= MAX_PER_HOUR) return {ok: false};
      cache.put('signups', String(n + 1), 3600);
      const file = read_(LIST), lines = lines_(file);
      if (lines.length >= MAX_LINES) return {ok: false};
      if (lines.indexOf(line) < 0) write_(LIST, lines.concat(line).join('\n') + '\n', file, 'New subscriber');
      return {ok: true};
    }));
  } catch (err) { console.error(err); return json_({ok: false}); }
}

/* ---------- Owner only: called from Send.html ---------- */
function getState() {
  requireOwner_();
  const keys = read_(KEYS);
  return {keys: keys && JSON.parse(keys.text), lines: lines_(read_(LIST)), sent: sent_(), article: latestArticle_(),
    quota: MailApp.getRemainingDailyQuota(), sender: Session.getEffectiveUser().getEmail()};
}

function saveKeys(keys) {
  requireOwner_();
  return locked_(() => {
    if (read_(KEYS)) throw new Error('A key already exists. Replacing it would make the current list unreadable.');
    write_(KEYS, JSON.stringify(keys, null, 1), null, 'Create encryption key');
    return true;
  });
}

function sendTest(mail) {
  requireOwner_();
  send_(Session.getEffectiveUser().getEmail(), mail, '[Test] ');
  return MailApp.getRemainingDailyQuota();
}

/* people: [{id, email}]. Every address is noted as soon as it is sent, so a repeat never sends twice. */
function sendBatch(mail, people) {
  requireOwner_();
  return locked_(() => {
    const props = PropertiesService.getScriptProperties(), all = sent_(), done = all[mail.url] = all[mail.url] || [], failed = [];
    let quota = MailApp.getRemainingDailyQuota();
    for (const p of people) {
      if (done.indexOf(p.id) >= 0) continue;
      if (quota < 1) break;
      try { send_(p.email, mail, ''); } catch (err) { failed.push(p.id); continue; }
      quota--; done.push(p.id);
      props.setProperty('PENDING', JSON.stringify({url: mail.url, ids: done}));
    }
    write_(SENT, JSON.stringify(all, null, 1), read_(SENT), 'Record sent emails');
    props.deleteProperty('PENDING');
    return {done: done, failed: failed, quota: quota};
  });
}

function removeLines(gone) {
  requireOwner_();
  return locked_(() => {
    const file = read_(LIST), keep = lines_(file).filter(l => gone.indexOf(l) < 0);
    write_(LIST, keep.length ? keep.join('\n') + '\n' : '\n', file, 'Remove subscriber');
    return keep;
  });
}

/* ---------- Helpers: names ending in _ cannot be called from a web page ---------- */
function isOwner_() {
  const visitor = Session.getActiveUser().getEmail();
  return !!visitor && visitor === Session.getEffectiveUser().getEmail();
}
function requireOwner_() { if (!isOwner_()) throw new Error('Not allowed.'); }
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function lines_(file) { return file ? file.text.split('\n').filter(String) : []; }
function locked_(work) { const lock = LockService.getScriptLock(); lock.waitLock(20000); try { return work(); } finally { lock.releaseLock(); } }

function publicKey_() {
  const cache = CacheService.getScriptCache(), hit = cache.get('key');
  if (hit) return JSON.parse(hit);
  const file = read_(KEYS);
  if (!file) return null;
  const key = JSON.parse(file.text).publicKey;
  cache.put('key', JSON.stringify(key), 21600);
  return key;
}

function sent_() {
  const file = read_(SENT), all = file ? JSON.parse(file.text) : {};
  const pending = JSON.parse(PropertiesService.getScriptProperties().getProperty('PENDING') || 'null');
  if (pending) all[pending.url] = Array.from(new Set((all[pending.url] || []).concat(pending.ids)));
  return all;
}

function latestArticle_() {
  try {
    const page = UrlFetchApp.fetch(SITE + 'blog.html').getContentText();
    const m = page.match(/<a class="feature" href="([^"]+)">[\s\S]*?<h2>([\s\S]*?)<\/h2>(?:<p[^>]*>([\s\S]*?)<\/p>)?/);
    return m ? {url: SITE + m[1], title: m[2], about: m[3] || ''} : null;
  } catch (err) { return null; }
}

function send_(to, mail, prefix) {
  if (mail.url.indexOf(SITE) !== 0) throw new Error('The link must be on ' + SITE);
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const stop = 'You signed up for new articles at yashmandlecha.com. To stop, reply with "unsubscribe".';
  MailApp.sendEmail({to: to, name: NAME, subject: prefix + mail.subject,
    body: mail.message + '\n\n' + mail.url + '\n\n' + NAME + '\n\n' + stop,
    htmlBody: '<div style="max-width:560px;font:17px/1.6 Georgia,serif;color:#10253a">' +
      mail.message.split(/\n\s*\n/).map(p => '<p>' + esc(p).replace(/\n/g, '<br>') + '</p>').join('') +
      '<p><a href="' + esc(mail.url) + '" style="color:#17598a">Read the article</a></p><p>' + NAME + '</p>' +
      '<p style="font-size:13px;color:#44596b">' + esc(stop) + '</p></div>'});
}

function github_(path, options) {
  const props = PropertiesService.getScriptProperties(), repo = props.getProperty('GITHUB_REPO') || 'YashMandlecha/blog-subscribers';
  return UrlFetchApp.fetch('https://api.github.com/repos/' + repo + '/contents/' + path, Object.assign({muteHttpExceptions: true,
    headers: {Authorization: 'Bearer ' + props.getProperty('GITHUB_TOKEN'), Accept: 'application/vnd.github+json'}}, options));
}
function read_(path) {
  const r = github_(path + '?t=' + Date.now(), {}), code = r.getResponseCode();
  if (code === 404) return null;
  if (code !== 200) throw new Error('GitHub could not be read (' + code + ').');
  const f = JSON.parse(r.getContentText());
  return {sha: f.sha, text: Utilities.newBlob(Utilities.base64Decode(f.content.replace(/\s/g, ''))).getDataAsString()};
}
function write_(path, text, old, message) {
  const body = {message: message, content: Utilities.base64Encode(text, Utilities.Charset.UTF_8)};
  if (old) body.sha = old.sha;
  const code = github_(path, {method: 'put', contentType: 'application/json', payload: JSON.stringify(body)}).getResponseCode();
  if (code !== 200 && code !== 201) throw new Error('GitHub could not be saved (' + code + ').');
}
