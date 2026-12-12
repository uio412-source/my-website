import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import react from '@vitejs/plugin-react';
import {defineConfig, type Plugin} from 'vite';
import {readCardDetails} from './scripts/card-details.mjs';
import {buildCardFiles} from './scripts/card-list.mjs';
import {attachTerms, readCardTerms} from './scripts/card-terms.mjs';
import {attachRuleTerms} from './scripts/rule-terms.mjs';
import {applyVerifiedCardRules, readVerifiedCardRules} from './scripts/verified-card-rules.mjs';
import {buildIssuanceBadgeFile, ISSUANCE_BADGE_FILE} from './scripts/issuance-badges.mjs';

// GitHub Pages는 /my-website/paymorevent/, 공개용 복제본(Cloudflare Pages)은 SITE_BASE=/paymorevent/로 빌드합니다(tools/site_dist.py).
const base = process.env.SITE_BASE || '/my-website/paymorevent/';

// Serves (dev) and emits (build) card-list.json and card-search.json, derived
// from data/catalog-snapshot.json. See scripts/card-list.mjs.
function cardListFiles(): Plugin {
  const readJSON = (path: string) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
  const build = () => {
    const snapshot = readJSON('./data/catalog-snapshot.json');
    const cards = applyVerifiedCardRules(snapshot.cards, readVerifiedCardRules(), {summary: true});
    // 카드 목록·검색만 앱이 읽습니다. catalog-snapshot.json은 빌드·검증용이라 dist에 내보내지 않습니다(12.5MB 절감).
    // 계산기 정확도: 정리본의 건당 한도·가맹점 목록·발급 대상을 계산 규칙에 붙입니다(scripts/rule-terms.mjs).
    return buildCardFiles({...snapshot, cards: attachRuleTerms(attachTerms(cards, readCardTerms()).cards).cards}, readJSON('./data/card-images.json'));
  };
  const initial = build();
  return {
    name: 'mr-cards-card-list',
    config: () => ({define: {__CARD_DATA_VERSION__: JSON.stringify(initial.version)}}),
    configureServer(server) {
      // 비교창과 상세 페이지가 개발 서버에서도 배포와 같은 상품설명서를 읽도록 한다.
      let details: Map<string, unknown> | undefined;
      server.middlewares.use((request, response, next) => {
        const path = (request.url ?? '').split('?')[0];
        const file = path.startsWith(base) ? path.slice(base.length) : path.replace(/^\//, '');
        const detail = /^card-data\/([a-zA-Z0-9._-]+)\.json$/.exec(file);
        if (detail) {
          details ??= new Map(readCardDetails().cards.map(card => [card.id, card]));
          const card = details.get(detail[1]);
          response.setHeader('Content-Type', 'application/json; charset=utf-8');
          response.statusCode = card ? 200 : 404;
          response.end(JSON.stringify(card ?? null));
          return;
        }
        if (!Object.hasOwn(initial.files, file)) return next();
        // Rebuilt per request so snapshot edits show up without restarting the dev server.
        response.setHeader('Content-Type', 'application/json; charset=utf-8');
        response.end(build().files[file as keyof typeof initial.files]);
      });
    },
    generateBundle() {
      for (const [fileName, source] of Object.entries(initial.files)) this.emitFile({type: 'asset', fileName, source});
    },
  };
}

// 카드별 '발급 지원금 최대 N원' 배지 — 발급 이벤트를 카드 ID로 줄여 둔 파일(scripts/issuance-badges.mjs).
// 목록·카드 상세가 이 파일 하나만 받습니다. 파일이 깨져도 빌드는 계속합니다.
function issuanceBadgeFile(): Plugin {
  let source = '{"updatedAt":"","cards":{}}';
  try { source = buildIssuanceBadgeFile(); } catch { /* 배지 없이 빌드 */ }
  return {
    name: 'mr-cards-issuance-badges',
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        const path = (request.url ?? '').split('?')[0];
        const file = path.startsWith(base) ? path.slice(base.length) : path.replace(/^\//, '');
        if (file !== ISSUANCE_BADGE_FILE) return next();
        response.setHeader('Content-Type', 'application/json; charset=utf-8');
        try { response.end(buildIssuanceBadgeFile()); } catch { response.end(source); }
      });
    },
    generateBundle() {
      this.emitFile({type: 'asset', fileName: ISSUANCE_BADGE_FILE, source});
    },
  };
}

export default defineConfig({
  base,
  plugins: [react(), cardListFiles(), issuanceBadgeFile()],
  resolve: {
    alias: [
      {find: '@', replacement: fileURLToPath(new URL('.', import.meta.url))},
      {find: /^lucide-react$/, replacement: fileURLToPath(new URL('./lib/icons.ts', import.meta.url))},
    ],
  },
});
