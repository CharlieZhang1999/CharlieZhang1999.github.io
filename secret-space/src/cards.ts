/**
 * Every e-card in the Secret Space. Add a new entry here, drop its photos into
 * public/photos/<id>/, run `npm run build`, commit. Newest first on the shelf, by date.
 */
export interface Photo {
  /** Path under public/. A `.enc` file is decrypted in the browser, see crypto.ts */
  src: string;
  caption: string;
}

/** What every gift on the shelf has, whatever is inside it. */
export interface Gift {
  /** Used in the URL: #/card/<id> */
  id: string;
  from: string;
  subject: string;
  /** ISO date, shown in the inbox */
  date: string;
  /** Wrapping paper and ribbon colours for the gift on the shelf */
  wrap?: { paper: string; ribbon: string };
}

export interface ECard extends Gift {
  kind?: 'tree';
  to: string;
  /** One line shown after the subject in the inbox */
  snippet: string;
  /** Title over the letter, e.g. "Merry Christmas" */
  title: string;
  /** The letter, one paragraph per entry */
  letter: string[];
  /** BCP 47 language of the letter, e.g. 'zh'; picks the handwriting font */
  lang?: string;
  photos: Photo[];
  /** Play the music box when the envelope opens */
  music?: boolean;
}

/** A year in review played as a card battle: twelve month cards, each one plays that month's vlog. */
export interface Recap extends Gift {
  kind: 'recap';
  year: number;
  /** January to December */
  months: Month[];
  /** Shown once all twelve have been watched */
  ending: string;
}

export interface Month {
  /** Name on the card */
  name: string;
  /** One line under the name */
  line: string;
  /** Video under public/, e.g. 'videos/recap-2026/01.mp4.enc'. Leave out to show a placeholder. */
  video?: string;
}

export type AnyCard = ECard | Recap;

export const cards: AnyCard[] = [
  {
    kind: 'recap',
    id: 'recap-2026',
    from: 'Charlie',
    subject: '拾光十二夜',
    date: '2026-12-31',
    wrap: { paper: '#1f5a63', ribbon: '#f2a65a' },
    year: 2026,
    ending: '这一年，每一天都亮起来了。',
    // To add a vlog: encrypt it (see README), then put its path here as `video`.
    months: [
      { name: '初雪点灯', line: '第一盏灯，照见新的一年。' },
      { name: '窄巷灯火', line: '热闹都挂在屋檐下面。' },
      { name: '借一阵风', line: '线放长一点，再长一点。' },
      { name: '雨落成诗', line: '伞不大，刚好够用。' },
      { name: '青梅信笺', line: '酸的那颗也要留着。' },
      { name: '第一声蝉', line: '夏天是突然开始的。' },
      { name: '海盐汽水', line: '气泡比浪花先到。' },
      { name: '流星折返', line: '错过的那颗，又回来了。' },
      { name: '桂花邮差', line: '香味比信早到三天。' },
      { name: '南瓜夜行', line: '跟着会笑的灯走。' },
      { name: '落叶存档', line: '每一片都写着日期。' },
      { name: '全部记得', line: '最后一张，把一年合上。' },
    ],
  },
  {
    id: 'christmas-2026',
    from: 'Charlie',
    to: '小鼻妞',
    subject: 'Merry Christmas 2026',
    date: '2026-12-25',
    snippet: '一棵挂满了我们这一年的赛博圣诞树。',
    title: 'Merry Christmas',
    lang: 'zh',
    letter: [
      '圣诞快乐！又是一年圣诞了，这次圣诞没能在你身边，所以我抬来了一棵赛博圣诞树！',
      '这一年过得好快，收集照片的时候看到那些好看的和我觉得好看的照片，我的老脸就泛起微笑。nola的酸奶酒，可乐馆里的抽象照，老吒现场，南卡的十字架前，sf的海边，我都想添加重放。',
      '明年我们争取用27年的合照和胶片把整棵圣诞树铺满吧，嘿嘿',
      '鼻嘎嘣 aka ccy',
    ],
    photos: [
      { src: 'photos/christmas-2026/01.jpg.enc', caption: '' },
      { src: 'photos/christmas-2026/02.jpg.enc', caption: '' },
      { src: 'photos/christmas-2026/03.jpg.enc', caption: '' },
      { src: 'photos/christmas-2026/04.jpg.enc', caption: '' },
      { src: 'photos/christmas-2026/05.jpg.enc', caption: '' },
      { src: 'photos/christmas-2026/06.jpg.enc', caption: '' },
      { src: 'photos/christmas-2026/07.jpg.enc', caption: '' },
    ],
    music: true,
    wrap: { paper: '#b4203c', ribbon: '#f3d27a' },
  },
];
