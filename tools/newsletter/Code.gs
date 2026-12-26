/* Blog sign-ups, emails, claps and comments for yashmandlecha.com. Runs as a Google Apps Script; see README.md.
   Sign-ups arrive already encrypted by the visitor's browser. This script never sees a sign-up
   address in plain text; it only stores the encrypted line in a private GitHub repository.
   Addresses are decrypted in the owner's browser (Send.html) and sent from the owner's Gmail.
   Script property needed: GITHUB_TOKEN. Optional: OPENAI_API_KEY (checks comments), GITHUB_REPO.
   Never put a token or key in this file. */
const SITE = 'https://yashmandlecha.com/';
const NAME = 'Yash Mandlecha';
const LIST = 'subscribers.txt', KEYS = 'keys.json', SENT = 'sent.json', COMMENTS = 'comments.json';
const MAX_LINES = 2500, MAX_PER_HOUR = 30, MAX_COMMENTS_PER_HOUR = 6, MAX_CLAPS_PER_HOUR = 500, MAX_COMMENTS = 1000;
const DOUBT = 0.3;   // comments scoring above this for any kind of abuse (0 to 1) wait for the owner

/* ---------- Public: anyone can reach these two ---------- */
function doGet(e) {
  if (e && e.parameter && e.parameter.action === 'key') return json_({key: publicKey_()});
  if (e && e.parameter && e.parameter.action === 'post') {
    const post = String(e.parameter.post || '');
    if (!isPost_(post)) return json_({ok: false});
    return json_({ok: true, claps: claps_()[post] || 0, comments: publicComments_().filter(c => c.post === post).map(c => ({name: c.name, date: c.date, message: c.message}))});
  }
  if (!isOwner_()) return ContentService.createTextOutput('Nothing to see here.');
  return HtmlService.createHtmlOutputFromFile('Send').setTitle('Send a blog email')
    .addMetaTag('viewport', 'width=device-width,initial-scale=1');
}

function doPost(e) {
  try {
    const data = JSON.parse(e.postData.contents);
    if (data.website) return json_({ok: true});                       // hidden field: only bots fill it in
    if (data.type === 'clap') return json_(addClaps_(data));
    if (data.type === 'comment') return json_(addComment_(data));
    const line = String(data.c || '');
    if (!/^[A-Za-z0-9+\/]{342}==$/.test(line)) return json_({ok: false});
    return json_(locked_(() => {
      if (!allow_('signups', 1, MAX_PER_HOUR)) return {ok: false};
      const file = read_(LIST), lines = lines_(file);
      if (lines.length >= MAX_LINES) return {ok: false};
      if (lines.indexOf(line) < 0) write_(LIST, lines.concat(line).join('\n') + '\n', file, 'New subscriber');
      return {ok: true};
    }));
  } catch (err) { console.error(err); return json_({ok: false}); }
}

function addClaps_(data) {
  const post = String(data.post || ''), n = Math.floor(Number(data.n));
  if (!(n >= 1 && n <= 20) || !isPost_(post)) return {ok: false};
  return locked_(() => {
    if (!allow_('claps', n, MAX_CLAPS_PER_HOUR)) return {ok: false};
    const all = claps_(); all[post] = (all[post] || 0) + n;
    PropertiesService.getScriptProperties().setProperty('CLAPS', JSON.stringify(all));
    return {ok: true, claps: all[post]};
  });
}

/* A private comment is only emailed. A public one is checked by check_: it is shown at once, or waits in comments.json
   until the owner approves it. The writer's email address goes into the email to the owner and nowhere else. */
function addComment_(data) {
  const one = s => String(s || '').replace(/[\x00-\x1f\x7f]+/g, ' ').trim();
  const post = String(data.post || ''), name = one(data.name), email = one(data.email), open = data.visible === true;
  const message = String(data.message || '').replace(/\r/g, '').trim();
  if (!isPost_(post) || !name || name.length > 80 || !message || message.length > 1500 ||
    email.length > 254 || !/^[^\s@,;<>"]+@[^\s@,;<>"]+\.[^\s@,;<>"]+$/.test(email)) return {ok: false};
  if (!locked_(() => allow_('comments', 1, MAX_COMMENTS_PER_HOUR))) return {ok: false};
  const verdict = open ? check_(name, message) : null, shown = !!verdict && verdict.publish;   // slow, so not while locked
  return locked_(() => {
    if (open) {
      const file = read_(COMMENTS), all = file ? JSON.parse(file.text) : [];
      if (all.length >= MAX_COMMENTS) return {ok: false};
      all.push({id: Utilities.getUuid(), post: post, name: name, date: new Date().toISOString(), message: message, shown: shown});
      write_(COMMENTS, JSON.stringify(all, null, 1), file, 'New comment');
      if (shown) CacheService.getScriptCache().remove('comments');
    }
    try {
      MailApp.sendEmail({to: Session.getEffectiveUser().getEmail(), replyTo: email, name: 'Blog comments',
        subject: (!open ? 'Private comment' : shown ? 'New comment' : 'Comment to approve') + ' from ' + name,
        body: message + '\n\n' + name + ', ' + email + '\n' + SITE + 'blog-' + post + '\n\n' +
          (!open ? 'This comment is private. Reply to this email to answer.' :
            shown ? 'It is on the page now. To remove it, open your sending page and press Delete.' :
            'To show it on the page, open your sending page and press Approve.\nWhy it is waiting: ' + verdict.reason)});
    } catch (err) { console.error(err); if (!open) return {ok: false}; }
    return {ok: true, shown: shown};
  });
}

/* Decides whether a public comment can be shown at once. OpenAI's free moderation service looks for abuse, not opinions,
   so respectful disagreement passes. It can only publish or hold: links, contact details, any sign of abuse, an error or a
   missing OPENAI_API_KEY hold the comment for the owner. Only the name and the comment are sent. */
function check_(name, message) {
  const hold = reason => ({publish: false, reason: reason}), text = name + '\n' + message;
  const key = PropertiesService.getScriptProperties().getProperty('OPENAI_API_KEY');
  if (!key) return hold('automatic checking is off.');
  if (/https?:|www\.|\b[a-z0-9-]+\.(com|net|org|io|ru|cn|info|biz|xyz|top|shop|site|online|link|me|co)\b/i.test(text)) return hold('it contains a link.');
  if (/\S@\S|(\d[\s().-]*){8,}/.test(text)) return hold('it contains an email address or a long number.');
  if (/mandlecha/i.test(name)) return hold('it uses your name.');
  try {
    const r = UrlFetchApp.fetch('https://api.openai.com/v1/moderations', {method: 'post', contentType: 'application/json', muteHttpExceptions: true,
      headers: {Authorization: 'Bearer ' + key}, payload: JSON.stringify({model: 'omni-moderation-latest', input: text})});
    if (r.getResponseCode() !== 200) { console.error(r.getContentText()); return hold('the automatic check failed (' + r.getResponseCode() + ').'); }
    const result = JSON.parse(r.getContentText()).results[0], scores = result.category_scores;
    const top = Object.keys(scores).sort((a, b) => scores[b] - scores[a])[0];
    if (result.flagged === false && scores[top] < DOUBT) return {publish: true, reason: ''};
    return hold('possible ' + top.replace(/[\/-]/g, ' ') + '.');
  } catch (err) { console.error(err); return hold('the automatic check failed.'); }
}

/* ---------- Owner only: called from Send.html ---------- */
function getState() {
  requireOwner_();
  const keys = read_(KEYS);
  return {keys: keys && JSON.parse(keys.text), lines: lines_(read_(LIST)), sent: sent_(), comments: comments_(), article: latestArticle_(),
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

function setComment(id, show) {
  requireOwner_();
  return locked_(() => {
    const file = read_(COMMENTS), all = (file ? JSON.parse(file.text) : []).filter(c => show || c.id !== id);
    all.forEach(c => { if (c.id === id) c.shown = true; });
    write_(COMMENTS, JSON.stringify(all, null, 1), file, show ? 'Approve comment' : 'Delete comment');
    CacheService.getScriptCache().remove('comments');
    return all;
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

function allow_(what, n, max) {
  const cache = CacheService.getScriptCache(), key = what + new Date().toISOString().slice(0, 13), used = Number(cache.get(key)) || 0;
  if (used + n > max) return false;
  cache.put(key, String(used + n), 3600);
  return true;
}
/* An article called "x" lives at blog-x.html; anything else is refused. */
function isPost_(post) {
  if (!/^[a-z0-9-]{1,60}$/.test(post)) return false;
  const cache = CacheService.getScriptCache(), hit = cache.get('post-' + post);
  if (hit) return hit === 'yes';
  const ok = UrlFetchApp.fetch(SITE + 'blog-' + post + '.html', {muteHttpExceptions: true}).getResponseCode() === 200;
  cache.put('post-' + post, ok ? 'yes' : 'no', ok ? 21600 : 300);
  return ok;
}
function claps_() { return JSON.parse(PropertiesService.getScriptProperties().getProperty('CLAPS') || '{}'); }
function comments_() { const file = read_(COMMENTS); return file ? JSON.parse(file.text) : []; }
function publicComments_() {
  const cache = CacheService.getScriptCache(), hit = cache.get('comments');
  if (hit) return JSON.parse(hit);
  const shown = comments_().filter(c => c.shown), text = JSON.stringify(shown);
  if (text.length < 30000) cache.put('comments', text, 21600);
  return shown;
}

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
