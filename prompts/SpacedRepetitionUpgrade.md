# Spaced Repetition System Upgrade

## Goal

Nang cap he thong spaced repetition hien tai tu cho vocabulary thanh mot review center dung chung cho toan app. He thong moi phai review duoc:

- vocabulary
- IPA sounds
- grammar mistakes
- speaking phrases
- subtitle sentences

---

## Product Direction

Spaced repetition khong con la mot tinh nang phu. Day la trung tam giu user quay lai hang ngay.

Can co:

- Today Review dashboard
- due/new/learned metrics
- easy/good/hard/again actions
- progress chart
- streak va completion rate
- review reminders va daily goal

---

## Unified Review Model

Can thiet ke abstraction chung:

```ts
type ReviewSourceType = 'vocabulary' | 'ipa' | 'grammar' | 'speaking' | 'subtitle';

type ReviewItem = {
  id: string;
  sourceType: ReviewSourceType;
  sourceId: string;
  frontText: string;
  backText?: string;
  metadata?: Record<string, unknown>;
  stage: string;
  easeFactor?: number;
  intervalDays: number;
  dueAt: string;
  lastReviewedAt?: string;
  lapseCount: number;
  successCount: number;
  createdAt: string;
  updatedAt: string;
};

type ReviewHistory = {
  id: string;
  reviewItemId: string;
  rating: 'again' | 'hard' | 'good' | 'easy';
  reviewedAt: string;
  nextDueAt: string;
};
```

---

## Review Modes

He thong can ho tro nhieu loai card:

- word -> meaning
- IPA sound -> example/tips
- wrong sentence -> corrected sentence
- phrase -> natural usage
- subtitle sentence -> translation/keyword

UI phai cho phep render card theo `sourceType` nhung van di qua mot review flow chung.

---

## Scheduling Rules

MVP co the dung progression don gian:

- Again: reset/lui stage
- Hard: tang it
- Good: tang dung muc
- Easy: tang nhanh

Nhung architecture phai san sang de nang cap len:

- SM-2
- leech detection
- adaptive review theo hieu suat
- recommendation theo muc tieu hoc

---

## Daily Review Dashboard

Can co:

- tong so due hom nay
- new cards
- review cards
- estimated time
- streak
- progress chart theo ngay/tuan/thang

Trang nay phai la mot trong cac man hinh quan trong nhat cua app.

---

## Reminder Integration

Can ket noi voi he thong notification hien tai:

- nhac review hom nay
- nhac missed review
- nhac theo khung gio user chon

Yeu cau:

- reminder scheduling di qua service layer
- local-first
- support sync lai reminder khi due set thay doi

---

## Cross-Feature Hooks

Moi module moi phai co review mapper rieng:

- `vocabularyReviewMapper`
- `ipaReviewMapper`
- `grammarReviewMapper`
- `speakingReviewMapper`
- `subtitleReviewMapper`

Nhung tat ca deu tao ra `ReviewItem` dung chung.

---

## UX Requirements

- review card ro front/back
- thao tac `Again`, `Hard`, `Good`, `Easy` de bam
- animation nhe cho flip/chuyen card
- session ket thuc co tong ket ngan gon
- cho phep tiep tuc session dang do

---

## Analytics Requirements

Can do duoc:

- cards reviewed per day
- retention rate
- accuracy theo source type
- weak category
- streak
- completion rate

---

## MVP Priority

Lam truoc:

- review item abstraction
- review queue chung
- review result actions
- dashboard metrics co ban
- notification reminder based on due cards
- migrate vocabulary review sang model moi

Sau do moi them IPA/grammar/speaking/subtitle.

---

## Implementation Constraints

- local database la nguon doc chinh cho review queue
- scheduling logic nam trong service/repository, khong nam trong screen
- text UI qua i18n
- test rat ky cho interval calculation, next due logic, reminder regeneration
