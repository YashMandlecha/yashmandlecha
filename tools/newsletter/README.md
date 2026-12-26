# Blog emails, claps and comments

Visitors sign up on the blog. Their browser encrypts the address, and a Google script saves the encrypted line in a
**private** GitHub repository. To send, Yash opens a private page, types a passphrase and presses Send. Mail leaves from Yash's Gmail.
The same script counts claps and receives comments.

## Set up once (about 10 minutes)
1. **Repository:** a private GitHub repository named `blog-subscribers`, with a README so it is not empty.
2. **GitHub token:** GitHub > Settings > Developer settings > Fine-grained tokens > Generate.
   Repository access: only `blog-subscribers`. Permissions: Contents, read and write. Copy the token.
3. **Script:** sign in to the Gmail account that should send the mail, open https://script.google.com and create a project.
   - Replace `Code.gs` with the file here. Add an HTML file named `Send` and paste in `Send.html`.
   - Project Settings > Script properties: add `GITHUB_TOKEN` with the token. Paste it only there, never in a file or chat.
4. **Deploy:** Deploy > New deployment > Web app. Execute as: **Me**. Who has access: **Anyone**. Approve the permissions.
   Copy the web address ending in `/exec`. It is public and only accepts sign-ups.
5. **Your sending page:** Deploy > Test deployments. Bookmark the address ending in `/dev`. Only the script's owner can open it.
   Open it and choose a passphrase. Keep it in a password manager: **without it the list cannot be read.**
6. **Website:** put the `/exec` address in `ENDPOINT` at the top of the claps section in `assets/blog.js`, raise the `?v=` number, then publish.
7. Sign up with your own address and press "Send me a test".

## Send an email
Publish the article first and make it the first `<a class="feature">` in `blog.html`. Open the `/dev` page; the subject, link and
message are filled in from it. Send a test, then press Send and confirm.
- A personal Gmail account can send to about 100 people a day this way. If more are waiting, open the page the next day and press Send again. Nobody gets the same article twice.
- When someone replies "unsubscribe", press Remove beside their address.

## Claps and comments
- Claps: one total per article, kept in the script property `CLAPS`. A visitor can add up to 20 per page visit.
- Private comments are only emailed to Yash. Reply to the email to answer the writer.
- Public comments can be checked for abuse by OpenAI's free moderation service: add the script property `OPENAI_API_KEY`. Respectful comments, including disagreement, then appear at once. Possible abuse, links, contact details, and everything while the check fails wait for Yash. It does not recognise spam without links. Only the name and comment are sent. `DOUBT` in `Code.gs` sets how strict it is; remove the property to switch it off.
- Every public comment is emailed too. Waiting ones are kept in `comments.json` in the private repository. Open the `/dev` page and press Approve or Delete; no passphrase needed. The writer's email address is never stored there.
- A new article works by itself if its file is `blog-NAME.html` and its `article-community` section has `data-post="NAME"`.

## Good to know
- Removed addresses stay in the repository's history, encrypted.
- Anyone can type someone else's address into the form; there is no confirmation email. The form takes at most 30 sign-ups an hour.
- After changing `Code.gs` or `Send.html`: Deploy > Manage deployments > Edit > New version. The `/exec` address stays the same.
- The token expires. When sign-ups stop working, make a new one and replace `GITHUB_TOKEN`.
