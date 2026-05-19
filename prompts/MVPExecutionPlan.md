# MVP Execution Plan For Current Codebase

## Objective

Dung prompt nay de trien khai nang cap app hien tai theo tung sprint nho, co the code duoc ngay, khong pha vo architecture san co.

App hien tai da co:

- auth flow
- home
- vocabulary
- profile
- Firebase/auth/local-first foundation
- notification reminder
- i18n `vi/en`
- SQLite + repository huong mo rong
- voice/audio packages da cai san

Vi vay, khong nen xay 5 module moi mot cach tach roi. Hay nang cap theo dung thu tu de giam risk va tai su dung toi da.

---

## Build Order

### Phase 0. Foundation Alignment

Can lam truoc khi them feature moi:

- chot information architecture moi
- chot route model cho tab va stack
- chot `review item` abstraction dung chung
- chot feature folder strategy cho `ipa`, `speaking`, `grammar`, `media`, `review`
- chot token UI neu can mo rong dashboard dark theme

Khong bat dau AI speaking hoac subtitle neu review center va navigation chua ro.

### Phase 1. Review Center + New IA

Lam dau tien:

- doi tab/navigation de chuan bi cho super app
- tao `ReviewCenterScreen` va dashboard due/new/progress
- migrate review vocabulary hien tai vao unified review model
- them placeholders co y nghia cho IPA, Speak, Grammar/Media neu can

Outcome mong muon:

- app co bo khung san cho 5 pillar
- review tro thanh mot first-class module

### Phase 2. Grammar + IPA MVP

Lam tiep theo vi de tao gia tri nhanh va phu hop stack hien tai:

- Grammar Correction MVP
- IPA Trainer MVP
- dua errors/sounds vao review center

Ly do:

- it phu thuoc vao realtime infra hon AI speaking
- co the tao content va local flow som
- giup test review abstraction tren 2 source type moi

### Phase 3. AI Speaking Partner MVP

- scenario list
- conversation room
- transcript + AI response
- post-session analysis
- speaking phrase review mapping

### Phase 4. Subtitle Bilingual MVP

- media library
- subtitle player
- save sentence
- shadowing loop co ban
- subtitle review mapping

### Phase 5. Cross-Feature Personalization

- recommendation
- weak skill dashboard
- smarter reminder
- adaptive review weighting

---

## Recommended Feature Folder Expansion

Mo rong `src/features` thanh:

```txt
src/features/
  auth/
  home/
  profile/
  vocabulary/
  review/
  ipa/
  grammar/
  speaking/
  media/
```

Moi feature moi nen co:

- `screens/`
- `components/`
- `hooks/`
- `services/` neu can logic rieng
- `types/`

Neu logic la cross-feature, dat o:

- `src/services/*`
- `src/store/*`
- `src/navigation/*`

---

## Navigation Refactor Recommendation

Navigation hien tai dang co 3 tab: Home, Vocabulary, Profile.

De xuat MVP moi:

- Home
- Learn
- Review
- Profile

Trong do:

- `Learn` la entry tong hop cho IPA, Grammar, Speaking, Media
- `Review` la dashboard due cards va session review
- `Home` la daily overview + quick actions

Khong nen them qua nhieu tab o phase dau, vi se lam tab bar nang va phan manh UX.

Neu can mo phong mockup nhieu module, dung Home + Learn hub + quick cards truoc.

---

## Data Layer Priority

Can tao abstraction chung som:

- `reviewRepository`
- `reviewSchedulerService`
- `reviewMapper` per source type
- `reviewHistoryRepository`

Sau do moi cho cac module moi plug vao.

Can tranh:

- moi feature tu luu review state rieng
- screen tu tinh next due
- hardcode model theo vocabulary only

---

## UI Priority

Khong can lam full UI nhu mockup ngay. Uu tien:

- card layout tot
- dashboard ro rang
- action hierarchy ro
- dark theme nhat quan
- animation vua du

Hay dat muc tieu la `product-ready structure` truoc `pixel-perfect all screens`.

---

## Success Criteria For MVP

MVP duoc xem la dung huong neu:

- app co bo khung dieu huong cho super app
- review center hoat dong voi vocabulary + it nhat 1 source type moi
- home screen hien duoc daily progress va quick entry points
- co it nhat 2 module moi co MVP that su
- tat ca text qua i18n
- services/repositories tach ro khoi screens

---

## Execution Rule

Moi sprint phai giao duoc mot ket qua user thay duoc. Khong sprint nao chi restructure ma khong co output nhin thay, tru khi do la sprint review foundation duy nhat.

Do uu tien thuc te:

1. Review center foundation.
2. Grammar MVP.
3. IPA MVP.
4. AI Speaking MVP.
5. Subtitle MVP.

Neu can chon duy nhat mot module de bat dau code sau foundation, hay chon Grammar Correction vi nhanh co gia tri, de test AI/result parser, va de noi vao review center.
