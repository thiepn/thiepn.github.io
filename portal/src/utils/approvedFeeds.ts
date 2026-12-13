export const CURATED_FEEDS: Record<
  'en' | 'de' | 'ko',
  Record<'top' | 'tech' | 'science', Array<{ name: string; url: string }>>
> = {
  en: {
    top: [
      { name: 'BBC World', url: 'https://feeds.bbci.co.uk/news/world/rss.xml' },
      { name: 'NPR News', url: 'https://feeds.npr.org/1001/rss.xml' },
    ],
    tech: [
      { name: 'Ars Technica', url: 'https://feeds.arstechnica.com/arstechnica/index' },
      { name: 'Hacker News', url: 'https://hnrss.org/frontpage' },
    ],
    science: [
      { name: 'ScienceDaily', url: 'https://www.sciencedaily.com/rss/top/science.xml' },
      { name: 'BBC Science', url: 'https://feeds.bbci.co.uk/news/science_and_environment/rss.xml' },
    ],
  },
  de: {
    top: [
      { name: 'tagesschau.de', url: 'https://www.tagesschau.de/infoservices/alle-meldungen-100~rss2.xml' },
      { name: 'DW Deutsch', url: 'https://rss.dw.com/xml/rss-de-all' },
    ],
    tech: [
      { name: 'heise online', url: 'https://www.heise.de/rss/heise-atom.xml' },
      { name: 'Golem.de', url: 'https://rss.golem.de/rss.php?feed=RSS2.0' },
    ],
    science: [
      { name: 'tagesschau Wissen', url: 'https://www.tagesschau.de/wissen/index~rss2.xml' },
      { name: 'DW Wissenschaft', url: 'https://rss.dw.com/xml/rss-de-wissenschaft' },
    ],
  },
  ko: {
    top: [
      { name: '연합뉴스', url: 'https://www.yna.co.kr/rss/news.xml' },
      { name: 'SBS 뉴스', url: 'https://news.sbs.co.kr/news/SectionRssFeed.do?sectionId=01&plink=RSSREADER' },
    ],
    tech: [
      { name: '연합뉴스 IT', url: 'https://www.yna.co.kr/rss/it.xml' },
      { name: 'ZDNet Korea', url: 'https://feeds.feedburner.com/zdkorea' },
    ],
    science: [
      { name: '사이언스타임즈', url: 'https://www.sciencetimes.co.kr/feed/' },
      { name: '연합뉴스 과학', url: 'https://www.yna.co.kr/rss/culture.xml' },
    ],
  },
};

const approved = new Set(Object.values(CURATED_FEEDS).flatMap(region =>
  Object.values(region).flat().map(feed => new URL(feed.url).href)
));
export function approvedFeed(url: URL) {
  return approved.has(url.href);
}
