# IPA Trainer Module

## Goal

Xay dung module Luyen IPA cap do production trong app React Native hien tai. Module nay giup user:

- hoc bang IPA theo nguyen am va phu am
- xem chi tiet cach dat luoi, moi, ham
- nghe audio mau
- phan biet minimal pairs
- ghi am giong noi cua minh
- nhan cham diem pronunciation va feedback

---

## Product Scope

Can co nhung man hinh sau:

### 1. IPA Chart

- grid IPA chart chia theo vowels, diphthongs, consonants
- moi IPA symbol co card rieng
- co the loc theo nhom am
- mau sac va visual ro rang, de hoc nhanh

### 2. Sound Detail

Moi am can co:

- IPA symbol
- ten am
- audio pronunciation
- vi du tu don gian
- huong dan vi tri luoi/moi/ham
- tips loi sai pho bien cua nguoi Viet
- minimal pairs lien quan

### 3. Minimal Pairs Practice

- phat 2 audio de user phan biet
- multiple choice hoac tap chon dap an dung
- co giai thich vi sao sai
- luu ket qua luyen tap

### 4. Pronunciation Recording

- user bam ghi am tu/cum tu
- app luu recording tam thoi
- gui qua pronunciation scoring service
- tra ve score va feedback

### 5. Daily IPA Review

- dua cac am user hay sai vao review queue
- lien ket voi SRS center cua app

---

## UX Requirements

- man hinh IPA chart phai de scan nhanh va de cham
- sound detail can dep, truc quan, de user muon mo tung am hoc
- co waveform/audio state ro rang
- phan score phat am can hien thi de hieu, khong qua hoc thuat
- feedback uu tien actionable tips, vi du: `dat luoi sau rang tren`, `keo dai am hon`

---

## Data Model

Can chuan bi cac entity sau:

```ts
type IpaUnit = {
  id: string;
  symbol: string;
  type: 'vowel' | 'consonant' | 'diphthong';
  title: string;
  description: string[];
  mouthTips: string[];
  exampleWords: string[];
  audioUri?: string;
  commonMistakes: string[];
  reviewWeight: number;
  createdAt: string;
  updatedAt: string;
};

type PronunciationAttempt = {
  id: string;
  unitId: string;
  transcript?: string;
  scoreOverall: number;
  scoreAccuracy?: number;
  scoreClarity?: number;
  feedback: string[];
  createdAt: string;
};
```

---

## Service Boundaries

Can tach ro:

- `ipaRepository` cho local data va progress
- `pronunciationService` cho audio play/record
- `pronunciationScoringService` cho AI/native scoring
- `ipaReviewService` de map loi sai vao SRS

Khong de screen tu goi native audio/voice package truc tiep.

---

## Learning Logic

- moi IPA unit co progress rieng
- neu user score thap lap lai, tang review priority
- minimal pairs sai nhieu phai tao review item rieng
- co `weak sounds` list de dua len Home/Daily Review

---

## Content Requirements

Noi dung can than thien voi nguoi Viet hoc phat am:

- giai thich bang ngon ngu de hieu
- co vi du thong dung
- chi ra loi nham pho bien giua cac am gan nhau
- co muc `How to pronounce` va `Examples`

Toan bo text can di qua i18n. Neu content hoc thuat goc la tieng Anh, can ho tro hien thi `vi/en` hop ly.

---

## MVP Priority

Phase dau tien can lam truoc:

- IPA chart
- sound detail
- audio playback
- minimal pairs basic
- pronunciation attempt history

Cham diem AI co the MVP o muc:

- score overall
- 2-3 feedback ngan gon

---

## Integration With Review Center

IPA module phai dua du lieu vao review center chung:

- review symbol kho
- review minimal pair sai
- review tu vi du da tap doc sai

Source type cho review item la `ipa`.

---

## Implementation Constraints

- dung shared `Screen`, `AppHeader`, `Button`, `BottomSheet`, `Toast`
- text qua `useI18n()`
- local-first cho progress va lich su thu am
- audio/record API di qua wrapper service
- test business logic cho scoring mapper va review priority
