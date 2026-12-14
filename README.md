# Nova Advisory Partners — React + Vite

This is the Nova Advisory Partners landing page converted into a React application powered by Vite.

## Requirements

- Node.js 18 or newer
- npm

## Run locally

1. Extract the project ZIP.
2. Open a terminal in the project folder.
3. Install dependencies:

   ```bash
   npm install
   ```

4. Start the development server:

   ```bash
   npm run dev
   ```

5. Open the local URL printed by Vite (usually `http://localhost:5173`).

## Production build

```bash
npm run build
npm run preview
```

The production-ready files are generated in `dist/`.

## Project structure

```text
nova-advisory-react-vite/
├── index.html
├── package.json
├── vite.config.js
├── README.md
├── public/
│   └── assets/
│       ├── hero-meeting.jpg
│       ├── sustainability-tea-estate.jpg
│       ├── about-team.jpg
│       └── leaf-detail.jpg
└── src/
    ├── App.jsx
    ├── main.jsx
    ├── siteInteractions.js
    └── styles.css
```

- `App.jsx` contains the page's React-rendered JSX markup.
- `styles.css` contains the original responsive styling.
- `siteInteractions.js` initializes the navigation, FAQ accordion, scrollspy, contact-form validation, and optional GSAP animations.
- `public/assets/` contains the four images extracted from the original HTML file.

## Notes

- The contact form validates the fields and opens the visitor's default email application addressed to `hello@novaadvisory.lk`. It does not submit to a server or database.
- Manrope is loaded from Google Fonts, and GSAP is loaded from cdnjs for the optional entrance and scroll animations. An internet connection is needed for these external resources.
