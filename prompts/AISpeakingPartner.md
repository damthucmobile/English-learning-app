# AI Speaking Partner Module

## Goal

Xay dung module AI Speaking Partner de user co the luyen noi tieng Anh moi ngay nhu dang noi chuyen voi mot tutor AI. Module phai cho user:

- chon chu de hoi thoai
- noi voi AI bang giong noi
- nhan transcript va correction
- nhan diem fluency, pronunciation, grammar, vocabulary
- xem feedback sau moi turn va sau moi session

---

## Core Experience

Trai nghiem can giong mockup product that su, khong phai chatbot don gian:

- co danh sach scenario/goi y conversation
- co man hinh chat voice-first
- co transcript cua 2 ben
- co phan tich sau buoi noi
- co action `Review vocabulary`, `Retry`, `Practice again`

---

## Main Screens

### 1. Scenario List

Scenario mau:

- Daily life
- Travel
- At the airport
- Ordering coffee
- Job interview
- Making friends
- IELTS speaking practice

Moi scenario can co:

- title
- short description
- difficulty
- estimated duration
- target skills

### 2. Conversation Room

- hien transcript theo luot hoi thoai
- co mic button trung tam
- support start/stop speaking
- co AI response text
- sau nay co the them AI voice playback
- co loading/trang thai nghe, dang xu ly, dang tra loi

### 3. Session Analysis

Can hien thi:

- fluency score
- grammar score
- vocabulary score
- pronunciation score
- tong ket diem manh
- cac cau can noi lai
- danh sach loi can review

### 4. Correction Detail

Moi loi/cau can co:

- your sentence
- corrected sentence
- ly do sua
- alternative natural sentence
- key vocabulary

---

## Data Model

```ts
type ConversationScenario = {
  id: string;
  title: string;
  description: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  tags: string[];
  estimatedMinutes: number;
};

type ConversationSession = {
  id: string;
  scenarioId: string;
  startedAt: string;
  endedAt?: string;
  overallScore?: number;
  fluencyScore?: number;
  grammarScore?: number;
  vocabularyScore?: number;
  pronunciationScore?: number;
  summary?: string;
};

type ConversationTurn = {
  id: string;
  sessionId: string;
  speaker: 'user' | 'ai';
  text: string;
  audioUri?: string;
  createdAt: string;
};

type SpeakingCorrection = {
  id: string;
  sessionId: string;
  originalText: string;
  correctedText: string;
  explanation: string;
  category: 'grammar' | 'word-choice' | 'fluency' | 'pronunciation';
};
```

---

## AI Service Design

Can co service layer ro rang:

- `speechToTextService`
- `aiConversationService`
- `speakingAnalysisService`
- `sessionRepository`

Yeu cau:

- prompt system nam trong service layer
- UI chi nhan data da parse
- support thay doi AI provider sau nay
- co timeout, retry, fallback states
- neu app da co backend `Firebase Functions + Gemini`, speaking nen di qua lop backend dung chung nay thay vi goi model truc tiep trong mobile

---

## Session Flow

1. user chon scenario
2. user bat dau session
3. user noi
4. app speech-to-text
5. AI tao response theo scenario
6. transcript duoc hien trong room
7. sau session, AI phan tich tong hop
8. loi sai va key phrases duoc dua vao review center

---

## Review Integration

Speaking module phai dua du lieu vao review center:

- cau user noi sai nhieu
- phrase quan trong cua scenario
- tu/cum tu AI goi y
- pronunciation issue lap lai

Source type cho review item la `speaking`.

---

## UX Constraints

- room phai toi gian va tap trung vao voice
- transcript de doc lai nhung khong roi mat
- score card sau session phai de hieu va co hanh dong tiep theo ro rang
- cho phep user retry nhanh 1 scenario

---

## MVP Priority

Lam truoc:

- scenario list
- text transcript chat
- 1 luong speaking voi mic + STT
- AI response text
- session analysis card
- save errors va phrases vao review

Voice AI playback co the them sau.

---

## Implementation Constraints

- i18n cho toan bo UI
- network errors phai co empty/retry states ro rang
- local luu transcript va session summary de user xem lai
- audio/STT wrapper khong goi truc tiep native module trong screen
- test uu tien cho parser, session state machine, review mapping
