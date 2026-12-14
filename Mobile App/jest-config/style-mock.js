/**
 * Jest stub for stylesheet imports.
 *
 * `src/constants/theme.ts` starts with `import '@/global.css'` (a Metro/RN-Web
 * concern). Jest has no CSS transform, so any test that reaches the theme file —
 * which is very nearly any component test — would fail to parse it. Mapping
 * `*.css` here keeps that import a no-op instead of installing a transformer.
 */
module.exports = {};
