/** Fill in the user's letter here when they supply it. No placeholder prose is presented as their writing. */
export const annualLetter: { title: string; salutation: string; paragraphs: string[]; signature: string } = {
  title: '给你的一封信',
  salutation: '',
  paragraphs: [],
  signature: '',
};

const escape = (text: string) => text.replace(/[&<>"']/g, value => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[value]!);

export function letterPaper(): string {
  return `<article class="annual-letter-paper" tabindex="0" aria-label="信纸"><div class="letter-paper-inner">
    <span class="letter-paper-mark" aria-hidden="true">✧</span>
    <h2>${escape(annualLetter.title)}</h2>
    ${annualLetter.salutation ? `<p class="letter-salutation">${escape(annualLetter.salutation)}</p>` : ''}
    <div class="letter-paragraphs">${annualLetter.paragraphs.map(paragraph => `<p>${escape(paragraph)}</p>`).join('')}</div>
    ${annualLetter.signature ? `<p class="letter-signature">${escape(annualLetter.signature)}</p>` : ''}
  </div></article>`;
}

export const envelope = `<span class="envelope-back"></span><span class="envelope-flap"></span><span class="envelope-pocket"></span><span class="envelope-seal" aria-hidden="true">♡</span>`;
