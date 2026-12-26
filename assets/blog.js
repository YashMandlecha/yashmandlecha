// Claps, comments and sign-ups. All of them go to the Google script in tools/newsletter.
const ENDPOINT = "https://script.google.com/macros/s/AKfycbzqsYxcRBa1R0sdIpo-AqZ9P9MGawv5Aq_XczUrZxhFCSYA_tgiFkKuh2EeWCstDI5jHw/exec";
const send = async data => {
  const reply = await (await fetch(ENDPOINT, {method: "POST", body: JSON.stringify(data)})).json();
  if (!reply.ok) throw new Error();
  return reply;
};

const community = document.querySelector(".article-community");
if (community) {
  const post = community.dataset.post;
  const clap = community.querySelector(".clap-btn"), clapCount = community.querySelector(".clap-count");
  const form = community.querySelector(".comment-form"), list = community.querySelector(".comment-list");
  const status = form.querySelector(".form-status"), submit = form.querySelector("[type=submit]");
  let claps = 0, unsent = 0, given = 0, timer;

  const showClaps = () => { clapCount.textContent = claps + unsent; };
  const sendClaps = async () => {
    const n = unsent;
    if (!n) return;
    claps += n; unsent = 0;
    try { claps = Math.max(claps, (await send({type: "clap", post, n})).claps); }
    catch { claps -= n; given -= n; }
    showClaps();
  };
  clap.addEventListener("click", () => {
    if (given >= 20) return;
    given += 1; unsent += 1;
    showClaps();
    clap.setAttribute("aria-pressed", "true");
    clap.classList.remove("is-clapped");
    requestAnimationFrame(() => clap.classList.add("is-clapped"));
    clearTimeout(timer);
    timer = setTimeout(sendClaps, 900);
  });
  // Someone who claps and leaves at once still counts
  addEventListener("pagehide", () => {
    if (unsent) { navigator.sendBeacon(ENDPOINT, JSON.stringify({type: "clap", post, n: unsent})); claps += unsent; unsent = 0; }
  });

  const renderComment = comment => {
    const item = document.createElement("li"), heading = document.createElement("div");
    const name = document.createElement("strong"), time = document.createElement("time"), message = document.createElement("p");
    name.textContent = comment.name;
    time.dateTime = comment.date;
    time.textContent = new Intl.DateTimeFormat(undefined, {dateStyle: "medium"}).format(new Date(comment.date));
    message.textContent = comment.message;
    heading.append(name, time);
    item.append(heading, message);
    return item;
  };
  const loadPost = () => fetch(`${ENDPOINT}?action=post&post=${encodeURIComponent(post)}`).then(r => r.json()).then(data => {
    if (!data.ok) return;
    claps = Math.max(claps, data.claps);
    showClaps();
    list.replaceChildren(...data.comments.map(renderComment));
    community.querySelector(".comment-total").textContent = data.comments.length;
  }).catch(() => {});
  loadPost();

  form.addEventListener("submit", async event => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    const data = new FormData(form), visible = data.get("visible") === "yes";
    submit.disabled = true;
    status.textContent = "One moment…";
    try {
      const reply = await send({type: "comment", post, visible, name: data.get("name"), email: data.get("email"), message: data.get("message"), website: data.get("website")});
      form.reset();
      if (reply.shown) await loadPost();
      status.textContent = reply.shown ? "Thank you. Your comment is on the page." : visible ? "Thank you. Your comment will appear after a short review." : "Thank you. Your comment was sent privately.";
    } catch {
      status.textContent = "That didn’t work. Please try again later.";
    }
    submit.disabled = false;
  });
}

// Sign-ups: the address is encrypted here, before it leaves the page.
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
    const address = input.value.trim();
    button.disabled = true;
    status.textContent = "One moment…";
    try {
      const {key} = await (await fetch(`${ENDPOINT}?action=key`)).json();
      const c = await encryptAddress(address.toLowerCase(), key);
      await send({c, website: form.elements.website?.value ?? ""});
      form.reset();
      status.textContent = "Thank you. You’re on the list.";
    } catch {
      status.textContent = "That didn’t work. Please try again later.";
    }
    button.disabled = false;
  });
});
