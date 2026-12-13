# 큐레이션에 글 올리기

1. 이 폴더의 [예시 글](hotel-card-compare.json)을 복사해 새 JSON 파일을 만듭니다. 파일 이름은 영문 소문자와 숫자, 하이픈으로 정하세요. 예를 들어 `07-weekend.json`은 `#curation/07-weekend`에서 열립니다.
2. 표지와 본문 사진은 [이미지 폴더](../public/assets/img/curation/)에 넣고 `image`에는 파일 이름만 적으세요. 표지는 목록에서 정사각형으로 잘립니다. `alt`에는 그림이나 사진을 설명하는 문장을 적습니다.
3. `title`은 제목, `category`는 분류, `lead`는 도입 문단, `date`는 표시 날짜입니다. 날짜가 최신인 글부터, 같은 날에는 파일 이름 내림차순으로 나옵니다. 날짜가 미래여도 배포 즉시 공개됩니다.
4. `sections`에 소제목과 본문을 순서대로 추가하세요. 문단 안에서 줄을 바꾸려면 `\n`을 씁니다. 본문 중간에 사진을 넣으려면 해당 단락에 다음처럼 `photo`를 추가하세요.

```json
{
  "heading": "여행 가방을 닫기 전에",
  "text": "카드에 표시된 브랜드를 확인해 두세요.",
  "photo": {"image": "hotel-membership.svg", "alt": "객실 업그레이드·조식·라운지 혜택을 정리한 일러스트"}
}
```

5. 마지막 이동 버튼이 필요 없으면 `action`을 생략하세요. 연결 가능한 탭은 `cards`, `mine`, `events`, `calc`, `cashback`입니다.
6. `paymorevent`에서 `node --test scripts/curation.test.mjs`로 검사합니다. 글과 이미지를 같은 PR로 병합하면 Pages 배포 후 자동으로 표시됩니다. 이 폴더에는 공개할 글만 넣으세요.
