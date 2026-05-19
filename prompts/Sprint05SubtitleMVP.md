# Sprint 05 - Subtitle Bilingual MVP

## Sprint Goal

Xay dung Subtitle Bilingual MVP sau speaking MVP. Sprint nay can dua vao app mot module hoc qua video/subtitle co gia tri ro rang, cho phep user xem subtitle song ngu, luu sentence, luu vocabulary va dua sentence vao review center.

Muc tieu chinh:

- user mo duoc media library
- user xem duoc player co subtitle EN/VI
- user luu duoc sentence va vocabulary tu subtitle
- user mo duoc sentence detail qua bottom sheet
- saved sentence duoc dua vao review center

---

## Why This Sprint Comes After Speaking

Subtitle module nen den sau vi:

- can co Learn hub va review center san sang
- can co vocabulary save flow tai su dung tu module hien co
- subtitle player va sentence interaction la bai toan UX/media state rieng, nen tach sprint
- khong nen build subtitle va speaking dong thoi khi audio/media complexity da cao

---

## Scope

### 1. Media Library Screen

MVP can co danh sach media items seed san, gom:

- title
- thumbnail
- difficulty
- duration
- tags/topic

Khong can fetch backend o sprint nay. Co the seed local data de tap trung vao player flow.

### 2. Bilingual Player Screen

Can co:

- media player
- subtitle current sentence
- toggle `EN only` / `EN + VI`
- playback speed co ban
- quick repeat current sentence
- button save sentence
- button save vocabulary neu subtitle sentence co keyword duoc chon

Khong can subtitle editing hoac transcript timeline phuc tap trong sprint nay.

### 3. Sentence Detail Bottom Sheet

Khi user cham vao current subtitle hoac save action, co the mo bottom sheet hien:

- original sentence
- translated sentence
- keywords
- short grammar note
- contextual meaning
- action save sentence / save word

### 4. Saved Sentence Flow

MVP can luu local duoc:

- sentence text
- translation
- mediaId
- subtitleId
- savedAt

Saved sentence phai co du lieu toi thieu de map sang review item.

---

## Architecture Requirements

Can tach ro:

- `mediaRepository`
- `subtitleRepository`
- `subtitlePlaybackService` neu can wrapper state phat media
- `subtitleLearningService`
- `savedSentenceRepository`
- `subtitleReviewMapper`

Neu player lib/native state phuc tap, tach state khoi screen de tranh rerender lag subtitle.

---

## Suggested File Targets

Uu tien tac dong vao:

- `src/features/media/`
- `src/navigation/*`
- `src/constants/routes.ts`
- `src/services/*` hoac `src/features/media/services/*`
- `src/i18n/translations.ts`
- `src/features/review/*`
- `src/features/vocabulary/*` neu can noi save word tu subtitle vao flow vocab hien co

---

## Data Model MVP

MVP can it nhat support:

```ts
type MediaItem = {
  id: string;
  title: string;
  thumbnailUri?: string;
  videoUri: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  durationSeconds: number;
  tags: string[];
};

type MediaSubtitle = {
  id: string;
  mediaId: string;
  startMs: number;
  endMs: number;
  text: string;
  translation?: string;
  keywords?: string[];
  grammarNote?: string;
};

type SavedSentence = {
  id: string;
  mediaId: string;
  subtitleId: string;
  text: string;
  translation?: string;
  savedAt: string;
};
```

Seed data co the local JSON/TS file o sprint nay.

---

## Review Center Integration

Sprint nay phai dua du lieu subtitle vao review center it nhat theo 2 nhom:

- saved sentence
- keyword hoac grammar point gan voi sentence do

Source type la `subtitle`.

Muc tieu la tao vong lap hoc:

- watch
- save
- review later

---

## UX Requirements

- subtitle phai de doc tren mobile
- toggle bilingual phai ro rang, khong gay roi
- player controls gon
- current sentence highlight de user hieu dang hoc den dau
- sentence detail bottom sheet mo nhanh, khong cat mach hoc

---

## Failure And Offline Behavior

- media library va subtitle seed phai chay local o MVP
- neu media khong tai duoc, phai co fallback state ro rang
- save sentence/save vocabulary that bai phai co toast hoặc state thong bao ro
- khong de subtitle detail phu thuoc bat buoc vao AI online

---

## Tests Priority

Sprint nay nen test:

- subtitle current sentence resolver
- saved sentence repository
- review mapper
- keyword extraction mapping neu co pipeline local

Neu co test UI, uu tien bilingual toggle, save sentence flow va empty/error state.

---

## Acceptance Criteria

- user mo duoc module Media/Subtitle tu Learn hub
- user xem duoc media library va player subtitle song ngu
- user save duoc sentence
- user save duoc vocabulary tu subtitle theo flow hien co hoac flow toi thieu
- sentence detail bottom sheet hoat dong
- saved sentence co the dua vao review center
- toan bo text UI qua i18n

---

## Out Of Scope

Khong bat buoc trong sprint nay:

- full streaming catalog
- online subtitle generation realtime
- shadowing scoring nang cao
- community subtitle editor
- sync cloud cho media progress day du

---

## Expected Outcome

Sau sprint 5, app phai co mot module hoc qua subtitle dung duoc that su, noi duoc voi vocabulary va review center. Luc nay bo san pham da co day du 5 tru cot chinh de tiep tuc toi uu va mo rong.
