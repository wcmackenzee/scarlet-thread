// Checks a Japanese meaning against three Japanese Bibles. The right word for a Hebrew or Greek one
// should turn up in the verses that use it far more often than chance. This shows that a meaning is
// one a version chose. It does not show that it is the best one, or that it covers every shade of
// the word. The Kougo-yaku and the Bungo-yaku were made from the Hebrew and Greek by scholars. The
// Freedom Bible is a draft that does not say who made it or from what: docs/japanese-meanings.md.

// Old character forms in the Bungo-yaku → the forms used today.
const OLD = '黑黒靈霊觀観視視來来國国爾爾惡悪善善學学聲声聽聴體体與与譽誉寶宝賣売讀読變変邊辺澤沢擇択釋釈驛駅歸帰舊旧樂楽藥薬證証燒焼曉暁勞労榮栄營営螢蛍豐豊禮礼醫医區区歐欧參参慘惨處処據拠擧挙圓円圍囲壓圧專専傳伝轉転團団對対將将獎奨裝装壯壮莊荘狹狭峽峡廣広擴拡鑛鉱齒歯齡齢濟済劑剤齋斎顯顕濕湿縣県縱縦從従總総聰聡竊窃屬属續続眞真愼慎鎭鎮盡尽晝昼畫画氣気淸清靜静淨浄爭争滿満數数樓楼龍竜瀧滝亂乱辭辞戰戦單単彈弾獨独觸触燭燭濁濁戀恋蠻蛮灣湾發発廢廃佛仏拂払假仮價価會会繪絵兒児兩両乘乗剩剰劍剣險険檢検驗験儉倹劒剣勸勧權権歡歓勳勲卽即卷巻巢巣單単嚴厳壽寿奧奥姬姫孃嬢寢寝實実寫写寬寛層層屆届嶽岳帶帯幷併廳庁彌弥徑径經経輕軽莖茎德徳恆恒惠恵愛愛慽憾應応懷懐壞壊拔抜拜拝搖揺謠謡遙遥搜捜敎教斷断晉晋條条櫻桜殘残錢銭踐践淺浅毆殴沒没涉渉渴渇溫温潛潜爲為狀状獵猟獸獣瓣弁產産疊畳癡痴碎砕祕秘祿禄稱称稻稲穗穂穩穏隱隠絲糸綠緑緣縁縣県繼継纖繊罐缶羣群肅粛脫脱說説稅税悅悦閱閲鋭鋭膽胆臟臓臺台舍舎萬万蒸蒸藏蔵蟲虫衞衛覺覚覽覧謁謁譯訳讓譲豫予貳弐賴頼瀨瀬贊賛遞逓遲遅醉酔釀醸錄録鍊錬鐵鉄關関陷陥隨随髓髄雜雑靑青顏顔飮飲館館餠餅騷騒驅駆髮髪鬪闘鷄鶏鹽塩麥麦黃黄默黙鼠鼠龜亀凉涼勵励毀毀槪概歷歴曆暦曾曽僧僧增増憎憎贈贈墮堕隸隷兹茲祖祖神神福福者者都都著著諸諸塚塚海海每毎敏敏侮侮悔悔殼殻穀穀步歩涙涙類類戾戻突突器器臭臭逸逸免免勉勉晚晩社社祈祈祝祝祥祥視視謹謹難難漢漢嘆嘆僞偽叛叛';
const NEW = new Map(); { const c = [...OLD]; for (let i = 0; i + 1 < c.length; i += 2) if (c[i] !== c[i + 1]) NEW.set(c[i], c[i + 1]); }
export const plainText = (text) => [...text.replace(/\{([^|{}]+)\|[^{}]+\}/g, '$1').normalize('NFKC')].map((c) => NEW.get(c) ?? c).join('');

/** The Kougo-yaku with its furigana added, so that しもべ is found where the text has 僕. */
export const withReadings = (text) => `${plainText(text)}\n${plainText(text.replace(/\{[^|{}]+\|([^{}]+)\}/g, '$1'))}`;

/** The versions a meaning is checked against, and how each is made comparable. */
export const WITNESSES = { kougo: withReadings, bungo: plainText, freedom: plainText };

const KANJI = '\\u3400-\\u9fff々';
const LIGHT = /^[者物事人所時方]$/; // too general to show anything beside another word
/**
 * What to look for: for each alternative of a meaning, the parts a verse must hold. Kanji count
 * without their endings, which the versions spell in several ways (起こす, 起す): 種をまく → 種;
 * 油を注ぐ → 油 and 注. A meaning all in kana counts less its last letter, which may change.
 * Notes in （ ）, 〜 and grammatical endings are dropped.
 */
export function stems(gloss) {
  const out = new Map();
  for (const raw of plainText(gloss).replace(/[(（][^)）]*[)）]/g, '').split(/[・、/]/)) {
    const s = raw.replace(/[〜～~「」\s]/g, '').replace(/^[をにのへとが]+/, '');
    let parts = s.match(new RegExp(`[${KANJI}]+`, 'g')) ?? [];
    if (parts.length > 1) parts = parts.filter((x) => !LIGHT.test(x));
    if (!parts.length) {
      const kana = s.replace(/(する|である|になる|となる|な|の|に|と)$/, '') || s;
      parts = kana.length > 1 ? [/^[ぁ-ん]{3,}$/.test(kana) ? kana.slice(0, -1) : kana] : [];
    }
    if (parts.length) out.set(parts.join(' '), parts);
  }
  return [...out.values()];
}
/** The parts of a meaning, as the site shows them. */
export const partsOf = (gloss) => gloss.split('・');
const holds = (text, parts) => parts.every((x) => text.includes(x));

/**
 * `texts`: one or more versions, each a list of verse texts already through plainText().
 * `versesOf`: each source word's verses. `wordsOf`: each verse's source words.
 */
export function witnesses(texts, versesOf, wordsOf) {
  const memo = new Map();
  // Which verses have each character, so that only those with a stem's rarest one need reading.
  const having = texts.map((list) => {
    const at = new Map(); list.forEach((text, v) => { for (const c of new Set(text.split(''))) { const l = at.get(c); if (l) l.push(v); else at.set(c, [v]); } });
    return at;
  });
  const reading = (t, parts) => parts.join('').split('').map((c) => having[t].get(c) ?? []).reduce((a, b) => (b.length < a.length ? b : a));
  /** The verses of one version that hold any of the stems. */
  const holding = (t, list) => {
    const k = `${t} ${list.map((x) => x.join(' ')).join('|')}`;
    if (!memo.has(k)) memo.set(k, new Set(list.flatMap((parts) => reading(t, parts).filter((v) => holds(texts[t][v], parts)))));
    return memo.get(k);
  };
  const often = (hits, of, chance) => of > 0 && hits / of >= 0.15 && surprise(hits, of, chance) >= 1.3;
  /**
   * 'yes': the meaning turns up in the word's verses, often and beyond chance, and is not there on
   * another word's account. 'shared': it turns up, but always beside a word it fits better (silver
   * beside gold), so this proves nothing. 'no': it does not turn up. null: nothing to look for.
   */
  const judge = (list, word, verses) => {
    if (!list.length) return null;
    let best = 'no';
    for (let t = 0; t < texts.length; t++) {
      const found = holding(t, list); const chance = found.size / texts[t].length;
      const hits = verses.filter((v) => found.has(v)); if (!often(hits.length, verses.length, chance)) continue;
      // How well each word's verses match the verses holding this meaning.
      const fit = (n, w, of = versesOf[w].length) => (2 * n) / (of + found.size);
      const count = new Map(); for (const v of hits) for (const w of wordsOf[v]) count.set(w, (count.get(w) ?? 0) + 1);
      const mine = fit(hits.length, word, verses.length);
      const all = (w) => { let n = 0; for (const v of versesOf[w]) if (found.has(v)) n++; return n; };
      const rivals = [...count].filter(([w, n]) => w !== word && n >= hits.length * 0.3).map(([w]) => [w, fit(all(w), w)]).filter(([, f]) => f > mine).sort((a, b) => b[1] - a[1]).slice(0, 3);
      const alone = rivals.every(([w]) => {
        const theirs = new Set(versesOf[w]); const rest = verses.filter((v) => !theirs.has(v));
        return often(rest.filter((v) => found.has(v)).length, rest.length, chance);
      });
      if (alone) return 'yes'; best = 'shared';
    }
    return best;
  };
  const agrees = (gloss, word) => judge(stems(gloss), word, versesOf[word]);
  /**
   * Each part of a meaning by itself. A rarer sense is found in few of a word's verses, so a part
   * that does not agree over all of them is tried on those where no agreeing part turns up.
   */
  agrees.parts = (gloss, word) => {
    const parts = partsOf(gloss); const lists = parts.map(stems); const results = lists.map((list) => judge(list, word, versesOf[word]));
    const sure = lists.filter((_, i) => results[i] === 'yes').flat();
    if (sure.length && sure.length < parts.length) {
      const said = texts.map((_, t) => holding(t, sure)); const rest = versesOf[word].filter((v) => !said.some((s) => s.has(v)));
      results.forEach((r, i) => { if (r === 'no' || r === 'shared') { if (judge(lists[i], word, rest) === 'yes') results[i] = 'yes'; } });
    }
    return results;
  };
  /**
   * Weaker evidence, for parts that do not agree by themselves: which of them (by position) are both
   * found in a verse of the word, and agree for a word it is linked to, in that word's other verses?
   * Neither is enough alone: a linked word shares most of its own meanings with this test, and a
   * single verse holds many words. The site calls such a part supported, never confirmed.
   * `among`: the word's verses to look in, for measuring what fewer of them would show.
   */
  agrees.linked = (gloss, word, linked, results = agrees.parts(gloss, word), among = versesOf[word]) => {
    const own = new Set(versesOf[word]);
    return partsOf(gloss).flatMap((part, i) => {
      const list = stems(part); if (results[i] === 'yes' || !list.length) return [];
      if (!texts.some((_, t) => { const found = holding(t, list); return among.some((v) => found.has(v)); })) return [];
      return linked.some((k) => { const rest = versesOf[k].filter((v) => !own.has(v)); return rest.length >= LEAST && judge(list, k, rest) === 'yes'; }) ? [i] : [];
    });
  };
  return agrees;
}
const LEAST = 5; // a linked word used in fewer verses shows too little
/**
 * Each word's linked words that can support a meaning. `relations`: [word, word, kind]. Only
 * ordinary words count, on both sides: names and grammar words say nothing about a shared meaning.
 */
export function linkedWords(relations, versesOf, ordinary) {
  const linked = versesOf.map(() => []); const add = (a, b) => { if (ordinary(a) && ordinary(b) && versesOf[b].length >= LEAST) linked[a].push(b); };
  for (const [a, b] of relations) { add(a, b); add(b, a); }
  return linked;
}
/** −log10 of the chance of `k` or more hits in `n` tries at rate `p` (a close upper bound). */
function surprise(k, n, p) {
  if (!p || k / n <= p) return 0;
  const q = k / n; const part = (a, b) => (a ? a * Math.log(a / b) : 0);
  return (n * (part(q, p) + part(1 - q, 1 - p))) / Math.LN10;
}
