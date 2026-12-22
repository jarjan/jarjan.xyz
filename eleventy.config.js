import pluginRss from "@11ty/eleventy-plugin-rss";
import pluginLightningCSS from "@11tyrocks/eleventy-plugin-lightningcss";
import pluginSitemap from "@quasibit/eleventy-plugin-sitemap";
import pluginTimeToRead from "eleventy-plugin-time-to-read";
import { readdirSync } from "node:fs";
import htmlmin from "html-minifier-terser";
import pluginToc from "./_config/toc.js";

export default function (eleventyConfig) {
  eleventyConfig.addPassthroughCopy({ "src/static": "./" });

  // Archived versions, see src/archive/archive.11tydata.js
  for (const year of readdirSync("src/archive", { withFileTypes: true })) {
    if (!year.isDirectory()) continue;
    eleventyConfig.addPassthroughCopy({ [`src/archive/${year.name}/static`]: `archive/${year.name}` });
  }
  eleventyConfig.ignores.add("src/archive/*/static/**");
  eleventyConfig.ignores.add("src/archive/*/_layouts/**");

  eleventyConfig.addFilter("isoDate", (date) => date.toISOString().slice(0, 10));
  eleventyConfig.addFilter("lastUpdated", (posts) =>
    new Date(Math.max(...posts.map((post) => post.data.updated || post.date))),
  );
  eleventyConfig.addFilter("shortDate", (date, lang) =>
    lang === "kk" ? date.toLocaleDateString("kk-KZ") : date.toISOString().slice(0, 10),
  );
  eleventyConfig.addFilter("monthYear", (date, lang) =>
    date.toLocaleDateString(lang === "kk" ? "kk-KZ" : "en-GB", { month: "long", year: "numeric" }),
  );

  eleventyConfig.addTransform("htmlmin", function (content) {
    if (!(this.page.outputPath || "").endsWith(".html")) return content;
    return htmlmin.minify(content, {
      useShortDoctype: true,
      removeComments: true,
      collapseWhitespace: true,
      minifyCSS: true,
      minifyJS: true,
    });
  });

  eleventyConfig.addPlugin(pluginToc);
  eleventyConfig.addPlugin(pluginTimeToRead);
  eleventyConfig.addPlugin(pluginRss);
  eleventyConfig.addPlugin(pluginLightningCSS);
  eleventyConfig.addPlugin(pluginSitemap, {
    lastModifiedProperty: "updated",
    sitemap: { hostname: "https://jarjan.xyz" },
  });

  return {
    dir: {
      input: "./src",
    },
  };
}
