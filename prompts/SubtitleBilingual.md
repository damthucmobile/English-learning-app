# Subtitle Bilingual Learning Module

## Goal

Xay dung module hoc tieng Anh qua video subtitle song ngu. Module nay giup user:

- xem video kem subtitle English + Vietnamese
- cham vao tu/cau de tra nhanh
- luu sentence va vocabulary
- loop tung cau de shadowing
- xem giai thich cau truc va keyword

Trang thai hien tai cua repo:

- da co local-first media library + subtitle repository
- da co current sentence resolver theo `elapsedMs`
- da co save sentence + review mapping vao review center
- da co dedicated review screen cho subtitle item
- da co player MVP, nhung dang can nang tu audio-backed len video-backed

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
  mediaUri?: string;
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
- current sentence duoc resolve theo playhead thoi gian, khong chi do user chon tay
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

Neu dung AI cho translation, keyword extraction, grammar note hoac sentence simplification, uu tien di qua backend dung chung `Firebase Functions + Gemini` de co the tai su dung cho nhieu module khac va giu API key o server side.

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
- bilingual subtitle player voi current sentence resolver
- save sentence
- subtitle review screen voi action `done/snooze`
- review mapping cho saved sentence

Shadowing scoring co the them sau.

Buoc tiep theo uu tien cao:

- thay `react-native-sound-player` bang `react-native-video` cho subtitle player
- render video inline trong player card va dong bo play/pause/seek voi subtitle timeline
- tiep tuc giu kien truc local-first, khong dua subtitle state vao native wrapper
- sau khi video-backed on dinh moi xet caption styling nang cao va fullscreen mode

---

## Implementation Constraints

- dung shared `BottomSheet`, `Screen`, `Toast`
- i18n cho UI
- subtitle data phai co cache local
- player va subtitle state tach ro khoi UI render tree neu can de tranh lag
- test subtitle parser, current sentence resolver, saved sentence mapping
- playback state cua video phai duoc quy ve mot control surface ro rang: `play`, `pause`, `seek`, `onProgress`, `onLoad`, `onEnd`
