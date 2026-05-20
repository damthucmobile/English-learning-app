# Grammar Correction Module

## Goal

Xay dung module Grammar Correction cho phep user nhap cau, doan van, hoac bai viet ngan de:

- sua loi grammar
- sua word choice
- sua punctuation
- giai thich tai sao sai
- rewrite theo cac style khac nhau
- luu cac loi da gap de review ve sau

---

## Core Screens

### 1. Correction Input

- text input lon, de nhap nhieu dong
- show counter ky tu
- quick presets: Standard, Academic, IELTS, Business
- button `Check Grammar`

### 2. Correction Result

Can hien thi ro:

- original text
- corrected text
- tong so loi
- suggestion count
- copy action
- save action

### 3. Explanation Panel

Phan giai thich can tach theo tung issue:

- original fragment
- corrected fragment
- error type
- explanation ngan gon
- vi du dung

### 4. Rewrite Modes

Cho user rewrite noi dung theo mode:

- Casual
- Natural
- Academic
- Formal
- Simple English

---

## AI Output Requirements

Ket qua AI phai co cau truc on dinh, parse duoc, khong chi tra ve text tu do. Can co dang du lieu tuong tu:

```ts
type GrammarCorrectionResult = {
  correctedText: string;
  summary: string;
  issues: Array<{
    id: string;
    sourceText: string;
    correctedText: string;
    category: 'grammar' | 'word-choice' | 'punctuation' | 'spelling' | 'style';
    explanation: string;
    suggestion?: string;
  }>;
  rewrites: Array<{
    mode: 'casual' | 'natural' | 'academic' | 'formal' | 'simple';
    text: string;
  }>;
};
```

---

## Product Logic

- user co the sua nhanh mot cau ngan
- hoac paste doan van dai
- AI can uu tien giai thich ngan gon, de hieu voi nguoi hoc
- user co the luu correction vao lich su
- cac loi thuong gap phai co kha nang dua vao review center

---

## Review Integration

Can dua vao review center:

- grammar pattern user hay sai
- corrected sentence quan trong
- word choice mistakes lap lai

Source type cho review item la `grammar`.

---

## UX Direction

- input screen sach, tap trung vao text
- result screen phai ro, co contrast tot
- explanation cards phai scan nhanh duoc
- rewrite section giup user thay `cach noi tu nhien hon`, khong chi `dung ngu phap hon`

---

## Service Boundaries

- `grammarCorrectionService`
- `grammarHistoryRepository`
- `grammarReviewMapper`
- `aiFunctionsService` hoac service client tuong duong de goi Firebase Functions
- `functions/src/features/grammar/checkGrammar.ts` la remote entrypoint cho grammar AI

Yeu cau:

- prompt AI nam trong service layer/backend layer, khong nam trong screen
- parser ket qua can validation bang schema
- local history de user xem lai lan sua truoc
- grammar correction production path phai di qua backend `Firebase Functions + Gemini`, khong goi model truc tiep tu mobile nhu co che chinh
- remote contract uu tien `POST /checkGrammar` voi body `{ text, mode, language }` va response theo `GrammarCorrectionResult`
- local fallback co the ton tai cho mot so rule don gian, nhung chi dung khi remote function loi hoac offline
- neu can goi model truc tiep tu mobile cho MVP/prototype, phai xem do la duong tam thoi, khong phai architecture muc tieu, va can rotate/restrict key can than

---

## MVP Priority

Lam truoc:

- input + correction
- issue list
- explanation panel
- save history
- rewrite 2-3 mode co ban
- map issue vao review center

---

## Implementation Constraints

- i18n `vi/en`
- support offline fallback UI, du AI khong chay khi offline
- khong hardcode explanation text trong screen
- test parser, schema validation, review mapping va history storage
