// assets/blog.js

const readStoredJson = (key, fallback) => {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
  catch { return fallback; }
};

document.querySelectorAll("[data-reactions]").forEach(section => {
  const key = `blog-claps-${section.dataset.post}`;
  const button = section.querySelector(".clap-btn");
  const countEl = section.querySelector(".clap-count");
  let count = Number(localStorage.getItem(key)) || 0;
  countEl.textContent = count;

  button.addEventListener("click", () => {
    count += 1;
    localStorage.setItem(key, String(count));
    countEl.textContent = count;
    button.setAttribute("aria-pressed", "true");
    button.classList.remove("is-clapped");
    requestAnimationFrame(() => button.classList.add("is-clapped"));
  });
});

document.querySelectorAll("[data-comments]").forEach(section => {
  const key = `blog-comments-${section.dataset.post}`;
  const form = section.querySelector(".comment-form");
  const list = section.querySelector(".comment-list");
  const total = section.querySelector(".comment-total");
  const status = section.querySelector(".form-status");
  const comments = readStoredJson(key, []);

  const renderComment = comment => {
    const item = document.createElement("li");
    const heading = document.createElement("div");
    const name = document.createElement("strong");
    const time = document.createElement("time");
    const message = document.createElement("p");
    name.textContent = comment.name;
    time.dateTime = comment.date;
    time.textContent = new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(new Date(comment.date));
    message.textContent = comment.message;
    heading.append(name, time);
    item.append(heading, message);
    list.appendChild(item);
  };

  comments.forEach(renderComment);
  total.textContent = comments.length;

  form.addEventListener("submit", event => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    const data = new FormData(form);
    const comment = {
      name: String(data.get("name")).trim(),
      message: String(data.get("message")).trim(),
      date: new Date().toISOString()
    };
    comments.push(comment);
    localStorage.setItem(key, JSON.stringify(comments));
    renderComment(comment);
    total.textContent = comments.length;
    form.reset();
    status.textContent = "Saved in this browser only. Other visitors can’t see it yet.";
  });
});

// Sign-ups: the address is encrypted here, before it leaves the page. data-endpoint is the web address
// of the script in tools/newsletter. While it is empty, the form opens an email to Yash instead.
const encryptAddress = async (address, publicKey) => {
  const bytes = Uint8Array.from(atob(publicKey), c => c.charCodeAt(0));
  const key = await crypto.subtle.importKey("spki", bytes, {name: "RSA-OAEP", hash: "SHA-256"}, false, ["encrypt"]);
  const sealed = await crypto.subtle.encrypt({name: "RSA-OAEP"}, key, new TextEncoder().encode(address));
  return btoa(String.fromCharCode(...new Uint8Array(sealed)));
};

document.querySelectorAll("[data-subscribe-form]").forEach(form => {
  const status = form.querySelector(".form-status");
  const button = form.querySelector("button");
  const input = form.elements.email;
  form.addEventListener("submit", async event => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    const address = input.value.trim(), endpoint = form.dataset.endpoint;
    if (!endpoint) {
      const subject = encodeURIComponent("Subscribe me to Yash Mandlecha's Blog");
      const body = encodeURIComponent(`Please subscribe ${address} to new articles.`);
      status.textContent = "Your email app is opening. Send the message to confirm.";
      window.location.href = `mailto:mandlec1@msu.edu?subject=${subject}&body=${body}`;
      return;
    }
    button.disabled = true;
    status.textContent = "One moment…";
    try {
      const {key} = await (await fetch(`${endpoint}?action=key`)).json();
      const c = await encryptAddress(address.toLowerCase(), key);
      const reply = await (await fetch(endpoint, {method: "POST", body: JSON.stringify({c, website: form.elements.website?.value ?? ""})})).json();
      if (!reply.ok) throw new Error();
      form.reset();
      status.textContent = "Thank you. You’re on the list.";
    } catch {
      status.textContent = "That didn’t work. Please try again later.";
    }
    button.disabled = false;
  });
});
