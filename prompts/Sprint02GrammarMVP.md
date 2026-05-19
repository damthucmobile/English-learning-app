# Sprint 02 - Grammar Correction MVP

## Sprint Goal

Xay dung Grammar Correction MVP dau tien sau khi foundation sprint da xong. Sprint nay phai tao ra mot module user dung duoc that su, co gia tri ngay lap tuc, dong thoi kiem chung huong AI service + parser + review center integration.

Grammar la module nen lam som vi:

- nhanh tao gia tri cho user
- de test AI response parser co cau truc
- de dua du lieu vao review center
- khong phu thuoc vao realtime voice flow nhu speaking

---

## Scope

### 1. Grammar Home / Entry Screen

Tao entry point trong Learn hub dan toi Grammar Correction screen.

Neu can, tao `GrammarHomeScreen` rat nhe gom:

- title
- short description
- quick presets
- recent history shortcut

Neu khong can man rieng, co the di thang vao correction screen.

### 2. Correction Input Screen

Can co:

- text input nhieu dong
- character counter
- mode selector: Standard, Academic, IELTS, Business
- button `Check Grammar`
- loading state ro rang
- validate input rong/qua ngan

### 3. Correction Result Screen Or Section

Hien thi:

- original text
- corrected text
- tong quan so loi
- danh sach issues
- rewrite outputs cho 2-3 mode dau tien
- copy action
- save history action

### 4. Explanation List

Moi issue can co:

- source text
- corrected text
- category
- explanation ngan gon
- suggestion neu co

### 5. Local History

User can xem lai lan correction truoc do:

- input text rut gon
- corrected summary
- created time

MVP khong can filter phuc tap, nhung phai luu local de user thay app co gia tri lap lai.

---

## Architecture Requirements

Can tach ro cac thanh phan:

- `grammarCorrectionService`
- `aiFunctionsService` hoac `firebaseAiService`
- `grammarParser`
- `grammarHistoryRepository`
- `grammarReviewMapper`

Prompt AI, response schema, parser va fallback logic phai o service layer. UI khong duoc parse raw AI text.

Neu da co AI provider that su, uu tien route qua shared AI service layer.
Neu du an o Blaze plan, lop nay co the goi `Firebase Functions + Gemini`.
Neu du an o Spark plan, lop nay co the goi `Gemini Developer API` truc tiep tu mobile env.
Neu chua co AI provider that su, van phai thiet ke service adapter de sau nay thay provider ma UI khong doi.

---

## Suggested File Targets

Uu tien tao va sua cac vung sau:

- `src/features/grammar/`
- `src/navigation/*` de them route neu can
- `src/constants/routes.ts`
- `src/services/*` hoac `src/features/grammar/services/*`
- `functions/src/*` cho AI grammar endpoint dung chung
- `src/i18n/translations.ts`
- `src/features/review/*` de map review item tu grammar issues

---

## AI Output Contract

Ket qua tu service phai parse duoc thanh model typed on dinh. Muc tieu MVP:

```ts
type GrammarIssueCategory = 'grammar' | 'word-choice' | 'punctuation' | 'spelling' | 'style';

type GrammarIssue = {
  id: string;
  sourceText: string;
  correctedText: string;
  category: GrammarIssueCategory;
  explanation: string;
  suggestion?: string;
};

type GrammarCorrectionResult = {
  originalText: string;
  correctedText: string;
  summary: string;
  issues: GrammarIssue[];
  rewrites: Array<{
    mode: 'casual' | 'natural' | 'academic';
    text: string;
  }>;
};
```

MVP chi can 3 rewrite modes dau tien la du.

---

## Review Center Integration

Sprint nay phai map duoc mot phan correction vao review center:

- sentence user sai -> corrected sentence
- recurring word choice issue
- grammar pattern co tan suat cao

Khong can qua phuc tap o sprint nay. Chi can tao duoc `ReviewItem` source type `grammar` theo quy tac ro rang.

Vi du:

- front: `I go to school on foot every day.`
- back: `I go to school on foot every day.` + explanation ngan

Hoac:

- front: `I realy like my teacher.`
- back: `I really like my teacher.`

Muc tieu la tao du lieu review co gia tri on tap.

---

## UX Requirements

- input screen gon, sach, uu tien typing
- result screen phai scan nhanh
- corrected text phai noi bat hon original text
- issue cards khong duoc roi
- empty state va error state phai ro

Neu app dang theo dark theme, giu contrast tot, khong dung card mau ngau nhien.

---

## Offline And Failure Behavior

- neu offline, user van vao duoc man grammar nhung khong goi AI
- hien thong bao ro rang thay vi fail im lang
- neu AI tra ve payload loi, parser phai fallback an toan
- khong de UI crash vi ket qua khong dung format

---

## Tests Priority

Sprint nay nen co test cho:

- grammar parser
- schema validation
- history repository
- review mapper

Neu co test UI, chi can test cho loading/error/success state co ban.

---

## Acceptance Criteria

- user co the mo module Grammar tu app
- user nhap text va nhan correction result typed ro rang
- user xem duoc issue list va explanation
- user xem duoc it nhat 2-3 rewrite modes
- correction co the luu vao local history
- it nhat mot phan issue duoc dua vao review center
- toan bo text UI qua i18n

---

## Out Of Scope

Khong lam trong sprint nay:

- batch document correction lon
- speaking-aware grammar correction
- recommendation thong minh
- analytics sau correction qua chi tiet
- full cloud sync history

---

## Expected Outcome

Sau sprint 2, app phai co module Grammar Correction MVP that su, khong chi la placeholder. Day se la module dau tien chung minh huong `AI-assisted learning app` la kha thi trong codebase hien tai.
