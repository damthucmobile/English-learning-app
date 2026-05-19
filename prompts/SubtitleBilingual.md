# Subtitle Bilingual Learning Module

## Goal

Xay dung module hoc tieng Anh qua video subtitle song ngu. Module nay giup user:

- xem video kem subtitle English + Vietnamese
- cham vao tu/cau de tra nhanh
- luu sentence va vocabulary
- loop tung cau de shadowing
- xem giai thich cau truc va keyword

---

## Core Screens

### 1. Media Library

- danh sach video bai hoc
- chia theo level, topic, accent, duration
- co thumbnail, title, difficulty

### 2. Bilingual Player

Man hinh player can co:

- video player
- subtitle hien theo cau
- subtitle goc + subtitle dich
- progress timeline
- playback speed
- quick repeat current sentence
- save vocabulary / save sentence

### 3. Sentence Detail

Moi cau co the mo detail voi:

- original sentence
- translated sentence
- tu khoa chinh
- grammar note ngan
- contextual meaning
- related vocabulary

### 4. Shadowing Practice

- lap 1 cau hoac 1 doan ngan
- cho phep nghe, lap, noi theo
- co counter so lan lap
- sau nay co the them pronunciation scoring

---

## Data Model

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

---

## Product Logic

- user xem video va hoc theo subtitle tung cau
- khi cham vao subtitle, mo bottom sheet chi tiet
- user co the luu sentence vao bo suu tap
- user co the luu vocabulary phat hien tu subtitle vao vocab system hien tai
- subtitle sentence co the dua vao review center

---

## UX Requirements

- subtitle phai de doc tren mobile
- che do bilingual co the toggle: `EN only`, `EN + VI`
- transition subtitle muot
- player controls gon, khong che mat noi dung
- shadowing repeat can nhanh va suong tay

---

## AI/Content Enrichment

Co the dung AI hoac content pipeline de bo sung:

- translation subtitle
- keyword extraction
- grammar explanation
- sentence simplification

Can tach ro:

- `mediaRepository`
- `subtitleRepository`
- `subtitleLearningService`
- `savedSentenceRepository`

---

## Review Integration

Can dua vao review center:

- saved sentence
- keyword trong cau
- grammar point trong subtitle
- shadowing items user danh dau can on lai

Source type cho review item la `subtitle`.

---

## MVP Priority

Lam truoc:

- media library
- bilingual subtitle player
- save sentence
- save vocabulary tu subtitle
- sentence detail bottom sheet
- review mapping cho saved sentence

Shadowing scoring co the them sau.

---

## Implementation Constraints

- dung shared `BottomSheet`, `Screen`, `Toast`
- i18n cho UI
- subtitle data phai co cache local
- player va subtitle state tach ro khoi UI render tree neu can de tranh lag
- test subtitle parser, current sentence resolver, saved sentence mapping
