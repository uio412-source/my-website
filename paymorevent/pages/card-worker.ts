import {buildIndex} from '../lib/payment';
import {normalizeBrands} from '../lib/network-brand';
import type {Card} from '../lib/catalog-types';

self.onmessage = async ({data: url}) => {
  try {
    const start = performance.now();
    const response = await fetch(url, {signal: AbortSignal.timeout(45000)});
    if (!response.ok || !response.body) throw Error();
    const size = response.headers.get('content-encoding') ? 0 : Number(response.headers.get('content-length'));
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let received = 0,
      text = '',
      previous = 0;
    while (true) {
      const {value, done} = await reader.read();
      if (done) break;
      text += decoder.decode(value, {stream: true});
      received += value.length;
      const progress = size ? Math.min(99, Math.floor((received * 100) / size)) : 0;
      if (progress > previous) {
        postMessage({progress});
        previous = progress;
      }
    }
    const loaded = performance.now();
    const cards: Card[] = JSON.parse(text + decoder.decode()).cards;
    if (!Array.isArray(cards) || !cards.length) throw Error();
    for (const c of cards) c.brands = normalizeBrands(c.brands);
    const parsed = performance.now();
    postMessage({progress: 100});
    const index = buildIndex(cards);
    postMessage({cards, index, load: loaded - start, parse: parsed - loaded, indexTime: performance.now() - parsed});
  } catch {
    postMessage({failed: true});
  }
};
