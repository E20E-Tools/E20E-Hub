# Shared footer for E20E.Tools

All participating sites serve the portal’s published English text and HTTPS links through a same-origin Vercel rewrite. Edit both languages under **Settings → Site identity → Footer and external links** on www.e20e.tools. An empty English translation hides the credits. Requests that fail leave the local credit and MIT links visible.

## Site creation

The E20E launch page builder calls `installStatic(out)` after writing its HTML and Vercel config. For another generator, call the installer from its scaffold step, before deployment. Run with Node and the Hub's TypeScript dependency installed.

- Static launch sites use `node scripts/family-footer/install.cjs static ../my-site`. For a custom location put `<!--e20e-credits-->` in the layout. For a light site and multiple pages, call `installStatic(root, "dist", ["index.html", "summary.html"], false)`.
- React and Next.js templates include `{/* e20e-credits */}` at the bottom of the root layout and use `node scripts/family-footer/install.cjs react ../my-app src/components src/main.tsx`. Keep full-screen embedded views free of site chrome.
- The same installer can run repeatedly. Keep the generated files with the application. The portal owns the text and links, so editing them requires no rebuild. A repository created outside these generators needs the integration once.

Run `node --test scripts/family-footer/install.test.cjs` to check both paths.
