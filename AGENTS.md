# Repository Guidelines

## Project Structure

`server.js` contains the Express app, mock authentication, in-memory profile state, and Content Security Policy. `src/main.tsx` contains the React and TypeScript frontend. `src/styles.css` defines Tailwind styles. `xss.html` is the fixed fixture served at `/csp-check`. Update the presenter instructions in `README.md` when changing screens, controls, or expected results.

## Build and Development

Use Node.js 22.12 or later. Run `npm ci` to install locked dependencies and `npm start` to type-check, build, and serve the lab at `http://127.0.0.1:3000`. For separate processes, run `npm run frontend` to watch and rebuild `dist/`, then `npm run backend` to start Express. Run `npm run build` for a standalone compile and type check.

## Coding Style

Use two-space indentation, descriptive camelCase identifiers, and semicolons. Use ECMAScript modules on the server and keep component props and API data typed in TypeScript. Use React text rendering by default. Keep the rich text sanitizer limited to the allowed formatting tags.

## Verification

Follow both walkthroughs in Chrome. Verify cookie visibility by name, the theme request and response in Network, the protected comment previews, and the CSP refusal in Console. Confirm that **Reset demo** restores Light and that the profile control can still save a legitimate change.

## Pull Requests

Use short, imperative commit subjects. Describe what changed and which browser and build checks you ran. Link the relevant issue and include screenshots for visible changes when appropriate. Use mock data and keep the server on loopback.
