import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {applyVerifiedCardRules, readVerifiedCardRules} from './verified-card-rules.mjs';
import {attachTerms, dataSource, readCardTerms, readGuideArchive} from './card-terms.mjs';

// 배포와 개발 서버가 비교창·상세 페이지에 같은 카드 데이터와 상품설명서를 제공한다.
export function readCardDetails(rules = readVerifiedCardRules()) {
  const raw = JSON.parse(gunzipSync(readFileSync(new URL('../data/cards.json.gz', import.meta.url))));
  const {cards, stats} = attachTerms(applyVerifiedCardRules(raw, rules), readCardTerms());
  const archive = readGuideArchive();
  return {cards: cards.map(card => ({...card, dataSource: dataSource(card, archive)})), stats};
}
