# Nabeel Ahmad website

The personal site of Nabeel Ahmad, WordPress developer and motion designer, at https://mrnabeel.netlify.app.
Netlify publishes the `site/` folder from this repository on every push to `main`; there is no build step.

- Pages: `site/index.html` (home), `site/websites/`, `site/lumaform/`, `site/services/`, `site/about/`, `site/contact/`, and `site/404.html`. Each page is plain HTML with the same header and footer, so a change to the menu or footer goes into every page.
- `site/assets/styles.css` and `site/assets/site.js`: the shared look, the phone menu, the loop previews that play while on screen, the click-to-play YouTube showreel and the contact form.
- The contact form is a Netlify form named `contact` (form detection must be on in the Netlify project). Messages appear under Forms in the Netlify project.
- `site/media/`: six watermarked Lumaform previews with their posters, the showreel poster and the share image `og.jpg`. The Lumaform catalogue itself lives at https://lumaform-studio.netlify.app.

Each push to `main` is one Netlify deploy, and the free plan counts deploys, so batch changes into one push.
