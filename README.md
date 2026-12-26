# PitotPing

Website for PitotPing, an acoustic pitot tube blockage checker

- `site/` is the finished website, served as it is
- `site/config.js` holds the contact email and team details
- `src/` holds the animation code and CAD model

After changing anything in `src/`, rebuild `site/app.js` and commit it:

```bash
npm install
npm run build
```

Vercel serves `site/` directly, using the settings in `vercel.json`
