/* Google Analytics, on the public site only. Reports show country, city, pages and
   referrers, not names. No cookies are set for visitors in the EEA, UK or Switzerland. */
if (/(^|\.)yashmandlecha\.com$/.test(location.hostname)) {
  const id = 'G-NRBYRV9L8V';
  window.dataLayer = window.dataLayer || [];
  window.gtag = function () { dataLayer.push(arguments); };
  const denied = {ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied'};
  gtag('consent', 'default', {...denied, analytics_storage: 'granted'});
  gtag('consent', 'default', {...denied, analytics_storage: 'denied', region: ['AT','BE','BG','HR','CY','CZ','DK','EE','FI','FR','DE','GR','HU','IE','IT','LV','LT','LU','MT','NL','PL','PT','RO','SK','SI','ES','SE','IS','LI','NO','GB','CH']});
  gtag('js', new Date());
  gtag('config', id, {allow_google_signals: false});
  const s = document.createElement('script');
  s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
  document.head.append(s);
}
