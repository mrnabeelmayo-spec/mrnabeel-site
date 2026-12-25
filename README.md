# Nabeel Ahmad website

The personal site of Nabeel Ahmad, a WordPress developer looking for remote WordPress roles, at https://mrnabeel.netlify.app. WordPress is the main message on every page; video (Lumaform) is a side project.
Netlify publishes the `site/` folder from this repository on every push to `main`; there is no build step.

- Pages: `site/index.html` (home), `site/wordpress/` (the Work page, "Work" in the menu), `site/ai-agents/` (call agents and chatbots for web agencies, "AI Agents" in the menu; it still asks search engines not to list it and is not in the sitemap), `site/about/`, `site/hire-me/`, `site/contact/`, `site/videos/` (footer only), `site/earnings/` (live, but in neither menu nor footer) and `site/404.html`. Each page is plain HTML with the same header and footer, so a change to the menu or footer goes into every page. Menu: Home, Work, AI Agents, About, Hire Me, Contact, plus the Download CV button.
- The CV is `site/Nabeel-Ahmad-WordPress-Developer-CV.pdf`. The Download CV buttons (header, home, Work, About, Hire Me) all link to `/Nabeel-Ahmad-WordPress-Developer-CV.pdf` and open it in a new tab, so a new CV only needs the file replaced under the same name.
- `site/assets/styles.css` and `site/assets/site.js`: the shared look, the phone menu, the scroll animations, the loop previews that play while on screen, the click-to-play YouTube showreel and the contact form.
- The contact form is a Netlify form named `contact` (form detection must be on in the Netlify project). Messages appear under Forms in the Netlify project.
- `site/earnings/`: the Earnings page. `earnings.js` draws the figures, the weekly chart and the table from `data.json`, so a weekly update is an edit to `data.json` only: add the new week at the end (`week` is that Monday's date, `earnings` in US dollars, `licenses` a count) and set `updated`. The page never names the sites the videos are licensed on.
- `site/ai-agents/`: the call agent and chatbot page. Both demos run in Retell: the call button opens Retell's public talk page, and the chat box (`.chat-demo`) is Retell's embedded widget. Its public key only works on mrnabeel.netlify.app, so add any new domain to the key in Retell under Settings > API Keys > Public Keys.
- `site/media/`: six watermarked Lumaform previews with their posters, the showreel poster and the share image `og.jpg`. The Lumaform catalogue itself lives at https://lumaform-studio.netlify.app.

To add a new top skill later, such as AI automation: add a card numbered 03 to "My top skills" on the home page and to "Top skills" on the About page, add a page for it like `site/wordpress/`, then add that page to the footer of every page and to `site/sitemap.xml`.

Each push to `main` is one Netlify deploy, and the free plan counts deploys, so batch changes into one push.
