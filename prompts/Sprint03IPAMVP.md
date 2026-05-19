# Sprint 03 - IPA Trainer MVP

## Sprint Goal

Xay dung IPA Trainer MVP sau Grammar MVP. Sprint nay can dua vao app mot module hoc phat am co cau truc ro rang, co content that su, co playback, co minimal pairs va co kha nang dua `weak sounds` vao review center.

IPA duoc lam sau Grammar vi:

- da co learn hub va review center de cam vao
- co the tan dung audio/voice stack san co
- khong can phu thuoc ngay vao pronunciation AI scoring day du

---

## Scope

### 1. IPA Chart Screen

Tao man hinh chart gom:

- vowels
- consonants
- diphthongs

Moi symbol la mot card/tile co:

- symbol
- short label
- nhom am
- visual state khi da hoc / dang yeu

MVP khong can day du tat ca IPA cua the gioi. Co the bat dau voi tap am uu tien cho nguoi Viet.

### 2. Sound Detail Screen

Moi am can co:

- symbol
- title
- mo ta ngan cach phat am
- mouth/lip/tongue tips
- example words
- audio playback
- common mistakes cua nguoi Viet
- link sang minimal pairs

### 3. Minimal Pairs Practice

MVP can co flow co ban:

- dua 2 lua chon hoac nghe audio va chon dung
- hien dap an va giai thich ngan
- luu so lan dung/sai

Khong can lam game qua phuc tap o sprint nay.

### 4. Pronunciation Attempt History

Neu recording/scoring chua san sang hoan toan, sprint nay van nen chuan bi:

- model cho pronunciation attempts
- UI section lich su hoac placeholder co y nghia
- service boundary cho audio play/record/scoring

Neu co the lam them recording co ban thi tot, nhung khong bat buoc phai AI score o sprint nay.

---

## Content Strategy

MVP nen uu tien nhung am nguoi Viet hay nham, vi du:

- /i:/ vs /i/
- /e/ vs /ae/
- /s/ vs /sh/
- /t/ vs /th/
- /r/ vs /l/

Moi content can:

- de hieu
- co vi du thong dung
- giai thich loi sai pho bien
- phu hop song ngu `vi/en`

---

## Architecture Requirements

Can tach ro:

- `ipaRepository`
- `ipaContentRepository` neu tach content seed
- `pronunciationService`
- `ipaReviewMapper`

Neu co native audio or voice, UI khong duoc import truc tiep package. Phai di qua wrapper/service.

---

## Suggested File Targets

Uu tien tac dong vao:

- `src/features/ipa/`
- `src/navigation/*`
- `src/constants/routes.ts`
- `src/services/*` hoac `src/features/ipa/services/*`
- `src/i18n/translations.ts`
- `src/features/review/*`

---

## Data Model MVP

MVP can co it nhat:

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
};

type MinimalPairItem = {
  id: string;
  unitId: string;
  optionA: string;
  optionB: string;
  answer: 'A' | 'B';
  explanation: string;
};
```

Progress co the luu don gian o MVP:

- lastPracticedAt
- correctCount
- wrongCount
- weakScore

---

## Review Center Integration

Sprint nay phai dua du lieu IPA vao review center it nhat theo 2 cach:

- am user lam sai nhieu trong minimal pairs
- am duoc danh dau `weak sound`

Review item source type la `ipa`.

Muc tieu khong phai tao bo SRS phuc tap moi, ma la dung review center da co.

---

## UX Requirements

- chart de scan nhanh va bam duoc tren mobile
- detail screen dep va mang tinh hoc tap ro rang
- audio playback state ro
- minimal pairs phan hoi nhanh
- khong lam man hinh qua hoc thuat, kho tiep can

---

## Tests Priority

Can co test cho:

- progress/weak score calculator
- minimal pairs mapper
- review mapper
- content selector neu co loc theo nhom am

Neu co wrapper audio service, test boundary/fallback states o muc co ban.

---

## Acceptance Criteria

- user mo duoc module IPA tu Learn hub
- user xem duoc IPA chart va mo sound detail
- user nghe duoc audio mau cho it nhat mot so am
- user lam duoc minimal pairs basic
- app luu duoc progress co ban
- am yeu co the dua vao review center
- text UI qua i18n

---

## Out Of Scope

Khong bat buoc trong sprint nay:

- pronunciation AI scoring day du
- waveform phuc tap
- shadowing nang cao
- full recording studio UI
- cloud sync cho IPA progress

---

## Expected Outcome

Sau sprint 3, app phai co mot module IPA co gia tri thuc su, giup user bat dau hoc phat am bai ban va ket noi truc tiep voi review center. Day la buoc chuyen app tu hoc tu vung sang hoc ky nang ngon ngu ro rang hon.
