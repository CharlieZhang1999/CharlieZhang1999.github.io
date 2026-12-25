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
    to: 'My love',
    subject: 'Merry Christmas 2026',
    date: '2026-12-25',
    snippet: 'A tree with our year hanging on it.',
    title: 'Merry Christmas',
    letter: [
      'My love,',
      'Every light on this tree is a little moment with you.',
      'Thank you for making this year so warm.',
      'Here is to all the winters still to come.',
      'Yours, Charlie',
    ],
    photos: [
      { src: 'photos/christmas-2026/01.jpg.enc', caption: 'December 2026' },
      { src: 'photos/christmas-2026/02.jpg.enc', caption: 'September 2026' },
      { src: 'photos/christmas-2026/03.jpg.enc', caption: 'October 2026' },
      { src: 'photos/christmas-2026/04.jpg.enc', caption: 'December 2026' },
      { src: 'photos/christmas-2026/05.jpg.enc', caption: 'December 2026' },
      { src: 'photos/christmas-2026/06.jpg.enc', caption: 'August 2026' },
      { src: 'photos/christmas-2026/07.jpg.enc', caption: 'September 2026' },
    ],
    music: true,
    wrap: { paper: '#b4203c', ribbon: '#f3d27a' },
  },
];
