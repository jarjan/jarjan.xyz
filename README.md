# [jarjan.xyz](https://jarjan.xyz)

> Personal website of Zharzhan Kulmyrza

## Archive

Previous versions of the site live in [`src/archive/<year>/`](src/archive) and are served from `/<year>/`:

- [/2018/](https://jarjan.xyz/2018/) – Vue CLI single page, from the `old-2018` branch
- [/2019/](https://jarjan.xyz/2019/) – Jekyll, fork of github/personal-website, from the `old-2019` branch
- [/2025/](https://jarjan.xyz/2025/) – Eleventy, from the `old-2025` branch

Each year is self-contained and frozen: its own layouts (`_layouts/`), CSS, fonts and images (`static/`, copied to `/<year>/`). Everything is self-hosted so the pages work with the site's CSP. Archived pages are `noindex` and left out of the sitemap and the link check.

To archive the current design before a redesign, copy it into `src/archive/<year>/`, point layouts at `../archive/<year>/_layouts/…`, make root-relative links and assets start with `/<year>/`, and give its posts their own tag so they stay out of `collections.blog`.
