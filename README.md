# Frontend Security Lab

A local Chrome workshop on Cross-Site Scripting (XSS). React and TypeScript power the UI, Tailwind CSS styles it, and Express serves the app and API from one loopback origin. The lab uses a fictional account and stores its session and theme in memory.

The red cards simulate vulnerable scenarios using fixed application controls. Comment input never runs as code. The cookie visibility check, authenticated HTTP requests, DOMPurify sanitization, and browser-enforced Content Security Policy (CSP) are live. This is teaching software for loopback use only. Keep it off shared networks and public hosting.

## Setup in VS Code

1. Install Node.js 22.12 or later, npm, and Chrome.
2. Open the `frontend-security-lab` folder in VS Code and open its integrated terminal.
3. Install the locked dependencies and start the app.

   ```powershell
   npm ci
   npm start
   ```

4. Open <http://127.0.0.1:3000> in Chrome. Use this exact origin throughout the session. Click **Sign in as Avery**. There is no password.
5. Press Ctrl+C in the terminal to stop the server. Restarting removes the in-memory sessions.

To work on frontend and backend separately, run `npm run frontend` in one terminal and wait for the first build. This watches and rebuilds the frontend into `dist/`. Run `npm run backend` in a second terminal to start Express. Refresh Chrome after frontend edits and restart Express after backend edits. Run `npm run build` to type-check and compile once.

If VS Code reports that `JSX.IntrinsicElements` is missing, run `npm ci --include=dev` from `frontend-security-lab` to install the React type declarations. If the warning stays visible after installation, run **TypeScript: Restart TS Server** from the Command Palette with `src/main.tsx` open.

## Demo 1 · Session cookie accessibility

1. Select **Cookie accessibility**. Open Chrome DevTools with F12.
2. Under **Application → Storage → Cookies**, select the lab origin. Compare the **HttpOnly** column for `demo_visible`, `demo_hidden`, and `lab_session`. Keep the Value column off the projector.
3. In the red card, click **Simulate execution and check**. The lab checks cookie names through `document.cookie`. The red card reports that the readable marker is visible, and the green card reports that the HttpOnly marker is unavailable to page JavaScript. The app displays visibility only.
4. Leave the default comment or enter `<strong>Hello</strong>`, then click **Preview comment**. The green card shows the angle brackets as text. Point to the React snippet and compare it with the simulation explanation.
5. In VS Code, show the three cookie settings in `server.js`. Then show `checkCookies` and the protected comment expression in `src/main.tsx`.

If the site puts untrusted content into an executable browser context, script can run with the page's origin. HttpOnly limits direct cookie access. Session cookies may still accompany same-origin requests, and the application still needs to prevent XSS. The two comparison cookies are inert markers. Express authenticates only with the separate HttpOnly session cookie. [MDN on Set-Cookie](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Set-Cookie)

### Five-minute presenter script

| Time | What to say and show |
| --- | --- |
| 0:00–1:00 | Sign in and introduce the trust boundary between the comment field and the page. |
| 1:00–2:00 | Inspect the three HttpOnly flags in Application. Explain which cookie authenticates the user. |
| 2:00–3:00 | Run the simulation and compare the two on-screen visibility results. |
| 3:00–4:00 | Preview the formatting example and show React's text expression in VS Code. |
| 4:00–5:00 | Explain the difference between script access to a cookie and the browser attaching that cookie to a request. |

## Demo 3 · Unauthorized actions

1. Select **Unauthorized actions** and click **Reset demo**. Both theme indicators should show **Light**.
2. In DevTools, select **Network**, turn on **Preserve log**, select **Fetch/XHR**, and filter for `profile/theme`.
3. Click **Simulate theme change** once. This button represents the request a same-origin script could initiate. It sends a real authenticated `PATCH` to Express. The before indicator stays **Light**, the current theme becomes **Dark**, and Activity shows **HTTP 200**.
4. Open the request. In **Headers**, show the URL, method, and status. In **Payload**, show the Dark preference. In **Response**, show the updated mock profile. The **Cookies** tab shows that the browser attached `lab_session`. Keep the value off the projector.
5. Reset again. Enter `<strong>Hello</strong> <u>class</u>` and click **Preview comment**. Plain-text mode displays the markup literally. Enable **Allow sanitized formatting**. The first word is bold and the underline markup is removed. The theme stays Light and no theme request is made by either preview.
6. Click **Run CSP check**. The frame retains its original text. Switch Network to **All** and clear the filter to inspect `/csp-check` and its **Content-Security-Policy** response header. The Console shows the browser refusing the fixture's fixed inline script.
7. Click **Save Dark theme** in the profile and confirm the successful request. The legitimate control and the simulation use the same endpoint. Show the route and the session lookup in `server.js`.

An authenticated API can identify the session but cannot infer user intent from the session alone. HttpOnly still allows the browser to attach the cookie. The app uses React text rendering for comments, an allowlist sanitizer for optional rich formatting, and a CSP that allows same-origin script files while blocking inline scripts. The CSP adds a layer of protection around the rendering controls. [OWASP XSS prevention](https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html) · [MDN CSP guide](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CSP)

### Five-minute presenter script

| Time | What to say and show |
| --- | --- |
| 0:00–1:00 | Reset to Light and open Network. Remind the audience the session cookie is HttpOnly. |
| 1:00–2:00 | Click the simulation. Show the before and current values, then the PATCH payload and 200 response. |
| 2:00–3:00 | Compare text rendering with allowlisted rich formatting. Confirm the preview leaves the theme alone. |
| 3:00–4:00 | Run the CSP check. Show the response header and the Console refusal. |
| 4:00–5:00 | Save a theme through the profile UI and point out the shared endpoint in VS Code. |

## Common audience questions

- **Can JavaScript read an HttpOnly cookie?** Page JavaScript cannot read it through `document.cookie`. DevTools can inspect it because DevTools runs outside the page's JavaScript context.
- **Why did the theme change if the session cookie was HttpOnly?** The browser attached the session cookie. Express recognized the session and accepted a valid preference.
- **Why keep both text rendering and sanitization?** Text rendering is the default for comments. Sanitization is useful when a product requirement calls for a small set of formatting tags.
- **What does the CSP check prove?** Chrome blocked the fixed inline script on that document under the active response policy. The main UI still runs its external script from the same origin.
- **What happens on reset?** The server restores Light for the current session. The UI resets its comparison, sample comment, and activity list.

## Project structure

| Path | Purpose |
| --- | --- |
| `server.js` | Express routes, mock authentication, in-memory state, CSP |
| `src/main.tsx` | Sign-in, demo views, previews, and activity |
| `src/styles.css` | Tailwind theme and component styles |
| `xss.html` | Fixed CSP fixture served at `/csp-check` |
| `index.html`, `vite.config.mjs` | Frontend entry and build setup |
| `package-lock.json` | Locked dependencies for `npm ci` |
