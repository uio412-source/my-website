// 사진(카드 앱 캡처) → 텍스트. tesseract.js를 필요할 때만 CDN에서 불러온다(초기 번들 영향 없음).
// 인식 결과는 사용자가 화면에서 고칠 수 있게 그대로 돌려준다(100% 자동을 가장하지 않는다).

let workerPromise = null;

async function getWorker(onProgress) {
  if (!workerPromise) {
    workerPromise = (async () => {
      const mod = await import('https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.esm.min.js');
      const createWorker = mod.createWorker || mod.default?.createWorker;
      if (!createWorker) throw new Error('tesseract load failed');
      const worker = await createWorker('kor+eng', 1, {
        logger: (m) => {
          if (m.status === 'recognizing text' && onProgress) onProgress(Math.round(m.progress * 100));
        },
      });
      return worker;
    })();
  }
  return workerPromise;
}

export async function ocrImage(file, onProgress) {
  const worker = await getWorker(onProgress);
  const {data} = await worker.recognize(file);
  return data.text || '';
}

// 날짜는 있는데 금액이 안 읽힌 줄을 찾아 사용자에게 알려 준다.
export function suspectLines(text) {
  const out = [];
  for (const raw of String(text || '').split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    if (!/\d{1,2}[/.]\d{1,2}/.test(line)) continue;
    if (!/\d[\d,]{2,}\s*원?/.test(line.replace(/\d{1,2}[/.]\d{1,2}/g, ''))) out.push(line);
  }
  return out;
}
