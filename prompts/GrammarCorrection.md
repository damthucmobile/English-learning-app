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

- header co `title` + `subtitle`
- mot hero card chua toan bo thao tac chinh
- 4 mode chips: Standard, Academic, IELTS, Business
- text input lon, de nhap nhieu dong
- button `Check Grammar` full width
- co loading state trong luc dang goi AI

### 2. Correction Result

Trang hien tai can hien thi ro:

- corrected text
- short summary
- loading card trong luc cho ket qua

Khong gia dinh san cac action copy/save neu UI chua co.

### 3. Explanation Panel

Phan giai thich can tach theo tung issue:

- original fragment
- corrected fragment
- explanation ngan gon

Trang hien tai uu tien card scan nhanh, khong ep buoc phai hien category badge neu UI chua co.

### 4. Rewrite Modes

Trang hien tai dang hien thi 3 rewrite cards:

- Casual
- Natural
- Academic

Khong them mode moi trong prompt neu UI chua render mode do.

---

## AI Output Requirements

Ket qua AI phai co cau truc on dinh, parse duoc, khong chi tra ve text tu do. Can co dang du lieu tuong tu:

```ts
type GrammarCorrectionResult = {
  originalText: string;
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
    mode: 'casual' | 'natural' | 'academic';
    text: string;
  }>;
};
```

---

## Product Logic

- user co the sua nhanh mot cau ngan
- hoac paste doan van dai
- AI can uu tien giai thich ngan gon, de hieu voi nguoi hoc
- tren man hien tai, flow la `nhap noi dung -> chon mode -> check -> xem ban sua + issues + rewrites`
- neu khong co loi ro rang, man ket qua van can tra ve corrected text + summary + empty issues state

---

## Review Integration

Phan nay la huong mo rong, chua phai contract cua man hien tai:

- grammar pattern user hay sai
- corrected sentence quan trong
- word choice mistakes lap lai

Source type cho review item la `grammar`.

---

## UX Direction

- input screen sach, tap trung vao text va mode selection
- hero card la khoi dau tien, chua title/subtitle, mode chips, input, primary CTA
- result screen phai ro, co contrast tot va tach 3 khoi: corrected text, issues, rewrites
- explanation cards phai scan nhanh duoc, uu tien `source -> corrected` va explanation
- rewrite section giup user thay `cach noi tu nhien hon`, khong chi `dung ngu phap hon`
- empty issues state phai nhe, ro, khong tao cam giac loi he thong
- loading state chi can don gian, khong can skeleton phuc tap neu chua co trong design system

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
- grammar correction production path phai di qua backend `Firebase Functions + Gemini`, khong goi model truc tiep tu mobile nhu co che chinh
- remote contract uu tien `POST /checkGrammar` voi body `{ text, mode, language }` va response theo `GrammarCorrectionResult`
- local fallback co the ton tai cho mot so rule don gian, nhung chi dung khi remote function loi hoac offline
- neu can goi model truc tiep tu mobile cho MVP/prototype, phai xem do la duong tam thoi, khong phai architecture muc tieu, va can rotate/restrict key can than
- screen hien tai chua co history persistence, copy action, save action, hoac review mapping UI; khong duoc viet prompt theo kieu gia dinh nhung phan nay da ton tai

---

## MVP Priority

Lam truoc:

- input + correction
- issue list
- explanation panel
- rewrite 2-3 mode co ban
- loading state
- empty issues state

---

## Implementation Constraints

- i18n `vi/en`
- support offline fallback UI, du AI khong chay khi offline
- khong hardcode explanation text trong screen
- test parser, schema validation va remote fallback path
