/**
 * Every e-card in the Secret Space. Add a new entry here, drop its photos into
 * public/photos/<id>/, run `npm run build`, commit. Newest first on the shelf, by date.
 */
export interface Photo {
  /** Path under public/. A `.enc` file is decrypted in the browser, see crypto.ts */
  src: string;
  caption: string;
}

export interface ECard {
  /** Used in the URL: #/card/<id> */
  id: string;
  from: string;
  to: string;
  subject: string;
  /** ISO date, shown in the inbox */
  date: string;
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
  /** Wrapping paper and ribbon colours for the gift on the shelf */
  wrap?: { paper: string; ribbon: string };
}

export const cards: ECard[] = [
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
