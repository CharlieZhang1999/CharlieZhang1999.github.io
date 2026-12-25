/**
 * Every e-card in the Secret Space. Add a new entry here, drop its photos into
 * public/photos/<id>/, run `npm run build`, commit. Newest first in the inbox is by date.
 */
export interface Photo {
  /** Path under public/, e.g. "photos/christmas-2025/01.jpg" */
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
  starred?: boolean;
}

export const cards: ECard[] = [
  {
    id: 'christmas-2025',
    from: 'Charlie',
    to: 'My love',
    subject: 'Merry Christmas 2025',
    date: '2025-12-25',
    snippet: 'A tree with our year on it. Press the seal to open.',
    title: 'Merry Christmas',
    letter: [
      'My love,',
      'Every light on this tree is a little moment with you.',
      'Thank you for making this year so warm.',
      'Here is to all the winters still to come.',
      'Yours, Charlie',
    ],
    photos: [
      { src: 'photos/christmas-2025/01.svg', caption: 'Photo 1' },
      { src: 'photos/christmas-2025/02.svg', caption: 'Photo 2' },
      { src: 'photos/christmas-2025/03.svg', caption: 'Photo 3' },
      { src: 'photos/christmas-2025/04.svg', caption: 'Photo 4' },
      { src: 'photos/christmas-2025/05.svg', caption: 'Photo 5' },
      { src: 'photos/christmas-2025/06.svg', caption: 'Photo 6' },
    ],
    music: true,
    starred: true,
  },
];
