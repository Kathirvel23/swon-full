/**
 * Rewrites named `Text` / `TextInput` imports from react-native to the locale
 * aware wrappers, so Tamil and Hindi glyphs are not drawn in Latin-only faces.
 * Skips the wrapper module itself (would recurse).
 */
module.exports = function localeTextPlugin({ types: t }) {
  return {
    name: 'locale-text',
    visitor: {
      ImportDeclaration(path, state) {
        if (path.node.source.value !== 'react-native') return;
        const filename = String(state.filename || '').replace(/\\/g, '/');
        if (filename.endsWith('/src/components/LocaleText.tsx')) return;
        // Only project sources carry the `@/` tsconfig alias — never rewrite
        // files shipped inside node_modules (expo's own screens import Text
        // and the alias would not resolve there).
        if (filename.includes('/node_modules/')) return;

        const wanted = new Set(['Text', 'TextInput']);
        const taken = [];
        const kept = [];
        for (const spec of path.node.specifiers) {
          if (
            spec.type === 'ImportSpecifier' &&
            spec.imported.type === 'Identifier' &&
            wanted.has(spec.imported.name)
          ) {
            taken.push(spec);
          } else {
            kept.push(spec);
          }
        }
        if (taken.length === 0) return;

        const localImport = t.importDeclaration(
          taken.map((spec) =>
            t.importSpecifier(t.identifier(spec.local.name), t.identifier(spec.imported.name)),
          ),
          t.stringLiteral('@/components/LocaleText'),
        );

        if (kept.length === 0) {
          path.replaceWith(localImport);
        } else {
          path.node.specifiers = kept;
          path.insertAfter(localImport);
        }
      },
    },
  };
};
