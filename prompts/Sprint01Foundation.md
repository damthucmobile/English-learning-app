# Sprint 01 - Foundation For Super App Upgrade

## Sprint Goal

Thuc hien sprint dau tien de bien app hien tai thanh nen tang san sang cho 5 pillar moi, nhung van giu pham vi vua phai va co ket qua user nhin thay duoc.

Sprint nay khong nham build het feature. Muc tieu la tao `navigation + review center + learn hub` lam bo xuong song cho cac sprint sau.

---

## Current App Context

App hien tai dang co:

- tab: Home, Vocabulary, Profile
- vocabulary flow va review logic dang ton tai
- profile va settings co ban
- Firebase/local-first infrastructure
- notification reminder infrastructure
- i18n `vi/en`

Sprint nay phai tan dung nhung gi da co, khong viet lai tu dau.

---

## Sprint Scope

### 1. Navigation Restructure

Cap nhat tab navigator theo huong:

- Home
- Learn
- Review
- Profile

Yeu cau:

- giu auth flow va root navigation hien tai
- khong lam giong mockup qua som bang cach tao 5 tab rieng neu chua can
- `Learn` la hub hien thi cac module: Vocabulary, IPA, Grammar, Speaking, Media
- `Review` la man hinh tong hop review due hom nay

### 2. Learn Hub Screen

Tao man hinh `LearnHubScreen`:

- grid/list cac learning modules
- module nao chua build thi hien state `Coming soon` nhung co card that su
- Vocabulary dan toi man co san
- IPA, Grammar, Speaking, Media la entry cho sprint sau

Muc tieu la user thay duoc bo khung super app ngay sau sprint 1.

### 3. Review Center MVP

Tao `ReviewCenterScreen` voi:

- due today count
- review streak
- quick start review button
- progress summary co ban
- section `By type` neu da co data

Neu review abstraction chua migrate xong hoan toan, co the tao bridge tam de doc tu vocabulary review hien tai, nhung service layer phai huong ve unified model.

### 4. Unified Review Core

Them nen tang cho review dung chung:

- `ReviewItem`
- `ReviewHistory`
- `ReviewSourceType`
- `reviewRepository`
- `reviewSchedulerService`

Trong sprint nay, it nhat can map duoc vocabulary review sang model chung.

### 5. Home Dashboard Upgrade

Cap nhat `HomeScreen` de hien tinh than super app:

- daily goal
- streak
- due review
- quick actions vao Learn/Review
- section `Continue learning`

Khong can lam qua nhieu, nhung Home phai cho cam giac san pham da nang cap cap do.

---

## File/Area Targets

Uu tien tac dong vao:

- `src/navigation/TabNavigator.tsx`
- `src/navigation/types.ts`
- `src/constants/routes.ts`
- `src/features/home/*`
- tao moi `src/features/review/*`
- tao moi `src/features/learn/*` hoac `src/features/home/screens/LearnHubScreen.tsx` tuy theo convention duoc chon
- `src/services/*` hoac `src/features/review/services/*` cho review core

---

## UX Requirements

- tab bar can ro va gon
- Learn hub co card dep, de mo rong ve sau
- Review center uu tien action `Start review`
- Home co thong tin ngắn, scan nhanh
- dark theme va spacing phai theo design system san co

---

## Technical Constraints

- dung shared components neu da co: `Screen`, `AppHeader`, `Button`, `Text`, `Card` neu repo co
- moi user-facing text qua i18n
- khong hardcode strings moi trong screen
- review logic nam ngoai UI
- local-first cho review reads
- test business logic cho review scheduler va mapper

---

## Acceptance Criteria

- user dang nhap vao app thay 4 tab moi: Home, Learn, Review, Profile
- Learn hub hien duoc cac module chinh cua super app
- Review center hien duoc thong tin due va co nut bat dau review
- Home co daily overview + entry points den Learn va Review
- vocabulary review hien tai co the di qua bridge hoac mapper sang review center
- code khong pha auth flow, profile flow, vocabulary flow co san

---

## Out Of Scope

Khong lam trong sprint nay:

- AI speaking realtime hoan chinh
- subtitle player
- pronunciation scoring day du
- grammar correction AI hoan chinh
- recommendation/personalization

Neu can placeholder, lam placeholder dep va co chu dich.

---

## Suggested Delivery Sequence

1. Dinh nghia routes va tab moi.
2. Tao Learn hub placeholder co gia tri.
3. Tao Review center MVP.
4. Them unified review models + bridge voi vocabulary.
5. Nang HomeScreen de phan anh daily learning system.
6. Them i18n keys va test business logic.

---

## Expected Outcome

Sau sprint 1, app phai chuyen tu `vocabulary app` sang `English learning platform foundation`. User chua can thay tat ca tinh nang moi, nhung phai thay ro huong san pham moi va co mot review center that su de cac sprint sau cam vao.
