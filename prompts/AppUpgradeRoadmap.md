# English Learning Super App Upgrade Roadmap

## Product Goal

Nang cap app hien tai tu mot vocabulary learning app thanh mot English learning super app co 5 tru cot chinh, theo tinh than cua mockup tham chieu:

- Luyen IPA
- Speaking voi AI
- Grammar correction
- Subtitle bilingual
- Spaced repetition thong minh

App moi van phai giu duoc cac gia tri hien tai cua codebase:

- React Native + TypeScript
- Local-first va offline-friendly
- i18n qua `useI18n()` voi 2 ngon ngu `vi` va `en`
- Shared component system trong `src/components`
- Architecture mo rong duoc cho AI va cloud sync

---

## Product Direction

Xay dung ung dung thanh he thong luyen tieng Anh hang ngay, khong chi hoc tu vung. Trai nghiem can co cam giac:

- tap trung vao speaking va listening that su
- giao dien hien dai, dang hoc tap co tien do ro rang
- co kha nang ca nhan hoa theo muc tieu hoc
- AI dong vai tro huan luyen vien va nguoi dong hanh
- hoc mot noi, review o moi noi trong app

---

## Feature Pillars

### 1. IPA Trainer

Giup user hoc bang IPA, am vi, vi tri luoi, minimal pairs, ghi am va cham diem phat am.

### 2. AI Speaking Partner

Cho user luyen hoi thoai theo tinh huong, noi voi AI, nhan phan tich fluency/grammar/pronunciation va goi y cai thien.

### 3. Grammar Correction

Cho user nhap cau/paragraph, duoc sua loi, giai thich ly do, rewrite theo nhieu muc do va luu loi sai thuong gap de on tap.

### 4. Subtitle Bilingual

Cho user hoc qua video co subtitle song ngu, tra tu nhanh, luu cau, lap shadowing, tua theo tung cau.

Trang thai hien tai:

- da co media library local-first
- da co current sentence resolver theo playback time
- da co save sentence + subtitle review item rieng
- player hien tai can duoc nang tu audio-backed sang video-backed bang `react-native-video`

### 5. Spaced Repetition

Nang cap he thong review hien tai thanh trung tam hoc tap cua app, review khong chi tu vung ma ca IPA, grammar mistakes, speaking phrases, subtitle sentences.

---

## Main Navigation Upgrade

Can thiet ke lai thong tin dieu huong de ho tro 5 tru cot nay. De xuat IA:

- Home
- Learn
- Speak
- Review
- Profile

Hoac neu muon giong mockup hon:

- IPA
- AI Chat
- Grammar
- Media
- Review

Yeu cau:

- khong de navigation qua sau cho user moi
- home phai tong hop daily goal, streak, quick actions, due review
- review la he thong dung chung cho moi loai noi dung
- speaking va subtitle la hai entry-point co tan suat quay lai cao

---

## Shared System Requirements

Tat ca feature moi phai dung chung cac nen tang sau:

- auth/profile hien tai
- i18n `vi/en`
- local database/repository layer
- notification/reminder system
- shared `Screen`, `AppHeader`, `BottomSheet`, `AppModal`, `Toast`
- analytic event naming nhat quan

Khong cho phep:

- screen goi truc tiep provider AI hoac native module neu da co service layer
- hardcode text trong UI
- moi feature tu dinh nghia review logic rieng ma khong di qua SRS core

---

## AI Integration Rules

AI can duoc to chuc thanh cac service ro rang, co the thay doi provider sau nay:

- speech scoring service
- AI conversation service
- grammar correction service
- subtitle explanation/translation service
- recommendation service cho review va learning path

AI backend nen duoc dat sau mot lop dung chung de:

- co the route qua `Firebase Functions + Gemini` neu du an o Blaze plan
- hoac route qua `Gemini Developer API` truc tiep trong mobile neu du an dang o Spark plan
- tai su dung duoc cho grammar, speaking, subtitle va cac AI feature khac
- gom prompt, parser, validation va retry/fallback ve mot noi
- cho phep doi provider sau nay ma UI/service client it thay doi

Yeu cau implementation:

- co adapter layer de doi provider AI sau nay
- mobile app khong duoc de prompt rai rac trong UI; moi AI call phai di qua shared AI service layer
- support fallback state khi network kem hoac AI fail
- luu ket qua can thiet vao local database de user xem lai
- khong de prompt nam rai rac trong UI components

Neu du an dang o Firebase Spark plan va khong deploy duoc Functions, co the cho mobile app goi `Gemini Developer API` truc tiep bang key trong env cua app. Cach nay phai duoc xem la giai phap prototype/MVP, can rotate va restrict key can than.

---

## Data Model Expansion

Bo sung he thong hoc tap da loai noi dung, gom cac entity tuong lai:

- `ipa_units`
- `pronunciation_attempts`
- `conversation_sessions`
- `conversation_turns`
- `grammar_corrections`
- `media_items`
- `media_subtitles`
- `saved_sentences`
- `learning_cards`
- `review_items`
- `review_history`

Yeu cau:

- review item phai la abstraction dung chung
- moi loai content can map duoc vao review queue
- luu source type ro rang: `vocabulary`, `ipa`, `grammar`, `speaking`, `subtitle`

---

## UX Direction

UI/UX can tien den cap do product thuc su, lay cam hung tu mockup:

- dashboard ro daily goal, streak, progress, review due
- card design hien dai, dark theme quality cao
- animation nhe nhung co chu dich
- speaking va subtitle phai cho cam giac dang hoc that, khong chi xem du lieu
- man hinh detail phai co quick action de user tiep tuc hoc ngay

---

## Suggested Delivery Phases

### Phase 1

- tai cau truc navigation va home dashboard
- nang cap SRS core thanh review center dung chung
- bo sung data model cho grammar, subtitle sentence, speaking phrase

### Phase 2

- IPA Trainer MVP
- Grammar Correction MVP
- Saved sentence + review flow

### Phase 3

- AI Speaking Partner MVP voi 1-2 scenario
- speaking analysis card va session history

### Phase 4

- Subtitle Bilingual player MVP
- lookup, save sentence, shadowing loop

Phase 4.5 gan nhat:

- doi subtitle playback tu audio-backed sang video-backed
- giu review mapping va sentence resolver nhu hien tai
- dong bo playhead video voi subtitle highlight va jump-to-sentence

### Phase 5

- AI personalization
- smarter recommendation
- cross-feature review scheduling

---

## Non-Negotiable Implementation Constraints

- Toan bo text moi phai qua `src/i18n/translations.ts`
- Tinh nang moi phai co repository/service boundary ro rang
- Neu co voice/audio native integration, phai di qua wrapper/service
- Neu co AI request, prompt va response parser phai nam trong service layer
- Tat ca du lieu hoc co gia tri phai co cache local va lich su toi thieu
- Test cho business logic uu tien o hooks/services truoc UI snapshot

---

## Expected Outcome

Sau khi nang cap, app can du de phat trien theo huong:

- hoc phat am co huong dan
- hoi thoai AI moi ngay
- sua ngu phap co giai thich
- hoc qua video/subtitle
- on tap thong minh tren moi loai du lieu

Khong build tung feature roi de roi rac. Hay xem day la mot learning system thong nhat, trong do review va progress la xuyen suot toan app.
