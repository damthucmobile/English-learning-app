# Sprint 04 - AI Speaking Partner MVP

## Sprint Goal

Xay dung AI Speaking Partner MVP sau khi foundation, grammar va IPA da co bo khung. Sprint nay can dua vao app mot trai nghiem speaking that su, du chua can day du voice AI playback hoac pronunciation scoring nang cao.

Muc tieu chinh:

- user chon duoc scenario
- user noi va nhan transcript
- AI tra loi theo context scenario
- user nhan tong ket session va correction co cau truc
- loi sai/phrase quan trong duoc dua vao review center

---

## Why This Sprint Comes Here

Speaking khong nen lam truoc review center va grammar foundation vi:

- can co learn hub va routing san sang
- can co review center de tai su dung loi sai
- can co kinh nghiem tu grammar parser/service de thiet ke AI output contract an toan
- speaking co do phuc tap cao hon vi lien quan den mic, STT, session state, latency

---

## Scope

### 1. Scenario List Screen

Tao danh sach scenario speaking de user chon nhanh.

MVP scenarios de xuat:

- Daily life
- At the airport
- Ordering coffee
- Job interview
- Making friends

Moi scenario can co:

- title
- short description
- difficulty
- estimated duration
- target skill labels

MVP co the seed local data truoc, khong can CMS.

### 2. Conversation Room

Can co luong toi thieu:

- transcript theo tung turn
- mic button de start/stop recording
- trang thai dang nghe / dang xu ly / AI dang tra loi
- AI response text
- quick action ket thuc session

Khong bat buoc AI voice playback trong sprint nay.

### 3. Session Analysis

Sau khi ket thuc session, user can thay:

- overall score
- fluency score
- grammar score
- vocabulary score
- pronunciation score neu co, neu chua thi co the de `estimated`
- short summary
- top corrections
- key phrases can review

### 4. Correction Detail / Review List

Moi correction can co:

- your sentence
- corrected sentence
- explanation
- category
- natural alternative neu co

---

## Architecture Requirements

Can tach ro cac service sau:

- `speechToTextService`
- `aiConversationService`
- `speakingAnalysisService`
- `speakingSessionRepository`
- `speakingReviewMapper`

Neu repo chua co provider AI that su, van phai thiet ke adapter de doi provider sau nay khong can sua UI.

Khong de screen:

- tu parse raw AI text
- tu quan ly prompt
- tu goi native speech package truc tiep

---

## Suggested File Targets

Uu tien tac dong vao:

- `src/features/speaking/`
- `src/navigation/*`
- `src/constants/routes.ts`
- `src/services/*` hoac `src/features/speaking/services/*`
- `src/i18n/translations.ts`
- `src/features/review/*`

Neu can history hoac transcript local, bo sung repository/db schema theo convention local-first hien co.

---

## Session State Model

Speaking can co state machine ro rang. MVP can it nhat cover:

- idle
- listening
- transcribing
- awaiting_ai
- ai_responded
- completed
- failed

UI phai render theo state nay, tranh truong hop room bi roi khi network cham hoac STT tre.

---

## AI Output Contract

Ket qua AI sau session can parse duoc thanh model typed. Muc tieu MVP:

```ts
type SpeakingCorrectionCategory = 'grammar' | 'word-choice' | 'fluency' | 'pronunciation';

type SpeakingCorrection = {
  id: string;
  originalText: string;
  correctedText: string;
  explanation: string;
  category: SpeakingCorrectionCategory;
  alternativeText?: string;
};

type SpeakingSessionAnalysis = {
  overallScore: number;
  fluencyScore: number;
  grammarScore: number;
  vocabularyScore: number;
  pronunciationScore?: number;
  summary: string;
  keyPhrases: string[];
  corrections: SpeakingCorrection[];
};
```

Parser phai co fallback an toan neu provider tra thieu field.

---

## Review Center Integration

Sprint nay phai dua du lieu speaking vao review center it nhat theo 3 nhom:

- corrected sentences user noi sai
- key phrases quan trong cua scenario
- recurring error patterns

Source type la `speaking`.

Muc tieu khong phai tao full speaking curriculum, ma la tao duoc closed loop:

- practice
- feedback
- review later

---

## UX Requirements

- speaking room phai toi gian, de user tap trung vao noi
- transcript de doc lai nhung khong chiem qua nhieu khong gian
- mic button la primary action ro rang
- loading state phai ro, khong de user hoang mang khi AI dang xu ly
- session analysis phai cho user biet can lam gi tiep theo: retry, review, practice again

---

## Failure And Offline Behavior

- neu STT fail, phai bao loi ro rang va cho retry
- neu AI fail, giu lai transcript va cho request lai
- neu offline, user van vao duoc scenario list/history nhung khong bat dau AI session moi
- khong de session dang do bi mat transcript

---

## Tests Priority

Sprint nay nen test:

- session state machine
- parser cho session analysis
- review mapper
- repository luu transcript/session summary

Neu co test UI, uu tien loading/error/completed state.

---

## Acceptance Criteria

- user mo duoc module Speaking tu Learn hub
- user chon duoc scenario va bat dau session
- user nhan duoc transcript text va AI response text
- ket thuc session co man tong ket typed ro rang
- corrections/key phrases co the luu va dua vao review center
- toan bo text UI qua i18n

---

## Out Of Scope

Khong bat buoc trong sprint nay:

- AI voice playback
- pronunciation scoring chinh xac cao
- call realtime streaming full-duplex
- speaking leaderboard
- cloud sync session history day du

---

## Expected Outcome

Sau sprint 4, app phai co speaking MVP dung duoc that su: user chon tinh huong, noi, nhan phan hoi, va co du lieu de on lai trong review center. Day la cot moc bien app thanh mot learning assistant chu khong chi la app hoc tu vung.
