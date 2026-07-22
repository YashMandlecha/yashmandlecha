document.addEventListener('DOMContentLoaded',()=>{
  const icons={
    email:`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5h18v14H3V5Zm1.8 1.8L12 12l7.2-5.2H4.8ZM19.2 17V9.1L12 14.3 4.8 9.1V17h14.4Z"/></svg>`,
    github:`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 .7a12 12 0 0 0-3.8 23.4c.6.1.8-.3.8-.6v-2.3c-3.3.7-4-1.4-4-1.4-.5-1.4-1.3-1.8-1.3-1.8-1.1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1.1 1.8 2.8 1.3 3.5 1 .1-.8.4-1.3.8-1.6-2.7-.3-5.5-1.3-5.5-5.9 0-1.3.5-2.4 1.2-3.2-.1-.3-.5-1.5.1-3.2 0 0 1-.3 3.3 1.2a11.3 11.3 0 0 1 6 0c2.3-1.5 3.3-1.2 3.3-1.2.6 1.7.2 2.9.1 3.2.8.8 1.2 1.9 1.2 3.2 0 4.6-2.8 5.6-5.5 5.9.4.4.8 1.1.8 2.2v3.3c0 .3.2.7.8.6A12 12 0 0 0 12 .7Z"/></svg>`,
    linkedin:`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.6 2.8A2.6 2.6 0 1 1 4.6 8a2.6 2.6 0 0 1 0-5.2ZM2.4 9.8h4.4V22H2.4V9.8Zm7.1 0h4.2v1.7h.1c.6-1.1 2-2.3 4.2-2.3 4.5 0 5.3 2.9 5.3 6.8v6h-4.4v-5.3c0-1.3 0-3-1.9-3s-2.1 1.4-2.1 2.9V22H9.5V9.8Z"/></svg>`,
    instagram:`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7.3 2h9.4A5.3 5.3 0 0 1 22 7.3v9.4a5.3 5.3 0 0 1-5.3 5.3H7.3A5.3 5.3 0 0 1 2 16.7V7.3A5.3 5.3 0 0 1 7.3 2Zm-.2 2A3.1 3.1 0 0 0 4 7.1v9.8A3.1 3.1 0 0 0 7.1 20h9.8a3.1 3.1 0 0 0 3.1-3.1V7.1A3.1 3.1 0 0 0 16.9 4H7.1Zm10.1 1.5a1.3 1.3 0 1 1 0 2.6 1.3 1.3 0 0 1 0-2.6ZM12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10Zm0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z"/></svg>`
  };
  window.siteIcons=icons;
  const h=document.querySelector('[data-header]');
  if(h)h.innerHTML=`<header class="site-header"><div class="wrap nav"><a class="brand" href="index.html">Yash Mandlecha</a><button class="menu-btn" aria-label="Open menu" aria-expanded="false"><span></span><span></span></button><nav class="nav-links"><a href="research.html" data-nav>Research</a><a href="cv.html" data-nav>CV</a><a href="blog.html" data-nav>Blog</a><a href="art.html" data-nav>Art</a><a class="nav-cta icon-link" href="mailto:mandlec1@msu.edu">${icons.email}<span>Let’s talk</span></a></nav></div></header>`;
  const f=document.querySelector('[data-footer]');
  if(f)f.innerHTML=`<footer class="footer footer--compact"><div class="wrap"><div class="footer-links"><a class="icon-link" href="mailto:mandlec1@msu.edu">${icons.email}<span>Email</span></a><a class="icon-link" href="https://github.com/YashMandlecha" target="_blank" rel="noopener">${icons.github}<span>GitHub</span></a><a class="icon-link" href="https://linkedin.com/in/yashmandlecha" target="_blank" rel="noopener">${icons.linkedin}<span>LinkedIn</span></a><a href="art.html">Art →</a></div><div class="footer-bottom"><span>© <span data-year></span> Yash Mandlecha</span></div></div></footer>`;
  const s=document.createElement('script');s.src='assets/script.js?v=10';document.body.appendChild(s)
});
