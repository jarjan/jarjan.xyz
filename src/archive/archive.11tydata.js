// Archived versions of the site: src/archive/<year>/ is served from /<year>/
// Each year is self-contained (layouts, CSS, fonts, images), frozen as it was.
export default {
  // Pages are noindex, so keep them out of the sitemap too
  sitemap: { ignore: true },
  permalink: ({ page }) => {
    const path = page.filePathStem.replace(/^\/archive/, "");
    if (page.outputFileExtension !== "html") return `${path}.${page.outputFileExtension}`;
    return path.endsWith("/index") ? `${path}.html` : `${path}/index.html`;
  },
};
