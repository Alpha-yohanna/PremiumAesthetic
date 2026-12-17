<<<<<<< HEAD
# PremiumAesthetic
PremiumAesthetic is a modern beauty and skincare e-commerce platform featuring premium aesthetic products, secure online payments, customer accounts, and an intuitive shopping experience.
=======
# Premium Skin Aesthetics & Laser Clinic — Website

Frontend-only marketing site built with React 19, Vite, Tailwind CSS v4, Framer Motion and React Router.
Bookings and enquiries go through WhatsApp (no backend).

## Run locally

```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # production build → dist/
npm run preview   # serve the production build
npm run lint
```

## Where to change things

| What                                 | File |
| ------------------------------------ | ---- |
| Services, prices, categories         | `src/data/services.js` |
| Featured treatments, concerns, gallery, homepage pricing picks | `src/data/content.js` |
| WhatsApp number, socials, navigation | `src/config/site.js` |
| WhatsApp message templates           | `src/lib/whatsapp.js` |
| Editorial images                     | `src/config/images.js` + `public/images/` |
| Logo & hero video                    | drop files in `src/assets/brand/` (see README there) |
| Colours, fonts, design tokens        | `src/index.css` (`@theme`) |

Each service is defined once with a `categories` array, so a treatment listed under several
menus (e.g. Routine Acne Facial → Featured, Acne, Facials) is never duplicated.

## Deployment note

Routes use the browser History API (`/treatments`, `/laser`, …). Configure the host to serve
`index.html` for unknown paths (Netlify `_redirects`: `/* /index.html 200`; Vercel does this for Vite automatically).
>>>>>>> 07622cd (Initialise PremiumSkinAesthetic Project)
