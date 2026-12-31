// Newest first; the first one shows on the home page. url is optional.
export default [
  {
    date: new Date("2027-01-01"),
    url: '/blog/2026/',
    text: {
      en: "entering 2027",
      kk: "жаңа 2027 жылды бастадық",
    },
  },
  {
    date: new Date("2026-12-13"),
    url: 'https://github.com/jarjan/sundaycoding/tree/master/adventodcode/2026',
    text: {
      en: "trying to solve all Advent of Code 2026 puzzles",
      kk: "Advent of Code 2026 сұрақтарын шығаруға тырысып жатырм",
    },
  },
  {
    date: new Date("2026-11-16"),
    url: null,
    text: {
      en: "surviving flu season :(",
      kk: "тұмауратып :(",
    },
  },
  {
    date: new Date("2026-10-04"),
    url: "https://www.linkedin.com/posts/zharzhan_8-years-at-delivery-hero-ugcPost-7511742501612081153-g3sc/",
    text: {
      en: "celebrating 8 years at Delivery Hero",
      kk: "Delivery Hero-дағы 8 жылдығымды тойлап жатырмын",
    },
  },
  {
    date: new Date("2026-09-28"),
    url: null,
    text: {
      en: "focusing on my family",
      kk: "отбасыма көңіл бөліп жүрмін",
    },
  },
].sort((a, b) => b.date - a.date);
