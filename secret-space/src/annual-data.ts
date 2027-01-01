export type CardRarity = 'common' | 'uncommon' | 'rare';
export type CardType = 'attack' | 'skill' | 'power';
export interface MonthCard {
  month: number;
  name: string;
  caption: string;
  art: string;
  type: CardType;
  rarity: CardRarity;
  colorless?: boolean;
  description: string;
}

/** Rarity changes the banner and portrait border; the Fool's class frame stays yellow. */
export const annual: { year: number; bossHp: number; months: MonthCard[] } = {
  year: 2026,
  bossHp: 12,
  months: [
    { name: '快速射击', art: 'quick_shot', type: 'attack', rarity: 'common', description: '发射一支<em>箭矢</em>，<br>造成 <b>10</b> 点伤害。', caption: '故事从这里开始' },
    { name: '啾 坚定', art: 'cho_firm', type: 'skill', rarity: 'common', description: '获得<em>格挡</em>。<br>如果拥有<em>箭矢</em>，<br>再额外获得一次<em>格挡</em>。', caption: '把平凡过成趣事' },
    { name: '绽放射击', art: 'blossom_shot', type: 'attack', rarity: 'uncommon', description: '<em>发射</em>一支箭矢。<br>获得等同于伤害量的<br><em>拉伸</em>。', caption: '春天如约而至' },
    { name: '万事无忧', art: 'all_is_well', type: 'power', rarity: 'uncommon', description: '每当你生成一张<br><em>悲伤</em>时，<br>获得<em>格挡</em>。', caption: '慢一点，也没关系' },
    { name: '叽 长鞭', art: 'ki_whip', type: 'attack', rarity: 'common', description: '造成伤害。<br>下回合获得<em>能量</em>。', caption: '去看没见过的风景' },
    { name: '喜悦之拳', art: 'punch_of_joy', type: 'attack', rarity: 'uncommon', description: '造成伤害。<br>将手牌中的<em>悲伤</em><br><em>变化</em>为<em>喜悦</em>。', caption: '收集发光的日子' },
    { name: '重复射击', art: 'repeat_shot', type: 'attack', rarity: 'rare', description: '<em>发射</em>一支<em>箭矢</em>，<br>造成伤害 <b>X</b> 次。', caption: '盛夏的热烈回响' },
    { name: '取箭神技', art: 'epic_retrieval', type: 'attack', rarity: 'uncommon', description: '造成伤害。<br>如果这张牌让箭矢<em>松脱</em>，<br>获得<em>能量</em>。', caption: '把散落的回忆拾起' },
    { name: '苦闷', art: 'anguish', type: 'attack', rarity: 'uncommon', description: '造成伤害。<br>每生成过一张<em>悲伤</em>，<br>伤害就会增加。', caption: '也拥抱不完美的日子' },
    { name: '大树将倾', art: 'timber', type: 'attack', rarity: 'uncommon', description: '造成伤害。<br>击杀时，<br>对<em>所有敌人</em>造成伤害。', caption: '在变化里继续向前' },
    { name: '神话形态', art: 'mythic_form', type: 'power', rarity: 'rare', description: '在你的回合开始时，<br>将一张随机<em>塔罗牌</em><br>加入你的手牌。', caption: '平凡生活，自有魔法' },
    { name: '愚者', art: 'the_fool', type: 'skill', rarity: 'common', colorless: true, description: '打出你手牌中的<br>随机卡牌。', caption: '走过一年，仍然出发' },
  ].map((card, index) => ({ ...card, month: index + 1 })) as MonthCard[],
};

/** A sealed shelf gift; keep the battle itself a surprise until unboxing. */
export const annualGift = {
  id: `annual-${annual.year}`,
  from: 'Charlie',
  subject: '跨年礼物',
  date: `${annual.year}-12-31`,
  wrap: { paper: '#35645b', ribbon: '#f3d27a' },
};
