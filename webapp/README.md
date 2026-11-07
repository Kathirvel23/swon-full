# SWON — standalone landing page

A single static page. No backend, no build step, no framework.

    index.html                 the whole page (inline CSS, ~20 lines of JS)
    assets/logo.png            official SWON lockup (from the mobile app)
    assets/logo-light.png      white wordmark for the navy footer
    assets/icon.png            app icon (favicon + social)
    assets/event.webp          hero photograph
    assets/crew.webp           "hire a crew" panel
    assets/worker.webp         "find work" panel
    downloads/swon-android.apk the Android build

## Run locally

    php -S 127.0.0.1:8090 -t .

Then open http://127.0.0.1:8090 — or just double-click index.html; it works from the
filesystem too, except the APK download, which needs a server or a real deploy.

## Deploy

Upload the folder as-is. Any static host works (Apache, Nginx, Netlify, GitHub Pages).
If the host does not serve `.apk` as a download, add:

    <FilesMatch "\.apk$">
        ForceType application/vnd.android.package-archive
        Header set Content-Disposition "attachment"
    </FilesMatch>

## Content rules used

Every fact on the page comes from the product itself:

- 12 work categories are the live categories in the database
- 3 languages are the shipped locales (en / hi / ta)
- 2 cities are the markets the marketplace covers
- 35 screens is the real count of screens in the mobile app
- the features listed are the shipped screens (KYC, applications, attendance,
  earnings, hiring, ratings)

No invented statistics, testimonials, customer logos or prices. Job rows in the phone
mockups use category names and day rates from the real listings.

## Theme

Tokens copied from `Mobile App/src/constants/theme.ts`:
navy `#0F1E3D`, deep navy `#0A162D`, mint `#14B8A6`, mint ink `#0F766E`,
mint tint `#E8FBF5`, canvas `#F3F6F9`, ink `#101828`, muted `#667085`,
border `#E4E7EC`. Display face Quicksand, body Manrope. Shadows use the app's
soft recipe: navy at 9%, radius 10, offset 3/4.

Mint is a fill only — text in the mint family uses `#0F766E`, and button labels on mint
are navy, because white on mint measures 2.49:1.
