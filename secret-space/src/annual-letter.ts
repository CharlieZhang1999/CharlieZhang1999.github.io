import { annualAsset } from './annual-assets';

/** The user's supplied annual-summary text, preserved verbatim. */
export const annualLetter: { title: string; salutation: string; paragraphs: string[]; signature: string } = {
  title: '2026年度总结',
  salutation: '',
  paragraphs: [
    '祝贺你已经和zbs走过了390天，',
    '你们在今年走过了美国的4个州',
    '你们已经在塔里战斗了215.4个小时',
    '你今年买了5个微型帐篷',
    '你今年买了4个冰激凌',
    '准备好和zbs解锁新的关卡了吗',
  ],
  signature: '',
};

const escape = (text: string) => text.replace(/[&<>"']/g, value => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[value]!);

export function letterPaper(): string {
  return `<article class="annual-letter-paper" tabindex="0" aria-label="信纸"><div class="letter-paper-inner">
    <span class="letter-paper-mark" aria-hidden="true">✧</span>
    <header class="letter-title-frame"><h2>${escape(annualLetter.title)}</h2></header>
    ${annualLetter.salutation ? `<p class="letter-salutation">${escape(annualLetter.salutation)}</p>` : ''}
    <div class="letter-paragraphs">${annualLetter.paragraphs.map(paragraph => `<p>${escape(paragraph)}</p>`).join('')}</div>
    ${annualLetter.signature ? `<p class="letter-signature">${escape(annualLetter.signature)}</p>` : ''}
    <button class="letter-exit" aria-label="Dear-DJOGEM，关闭页面"><img src="${annualAsset('join-friend-button')}" alt=""><span>Dear-DJOGEM</span></button>
  </div></article>`;
}

export const envelope = `<span class="envelope-back"></span><span class="envelope-flap"></span><span class="envelope-pocket"></span><span class="envelope-seal" aria-hidden="true">♡</span>`;
