# English Vocabulary Learning App

## Overview

Build a production-ready English Vocabulary Learning Mobile App using React Native + TypeScript with scalable clean architecture and modern UI/UX.

The app helps users:

- Learn English vocabulary
- Save words
- Learn by topics
- Review words using spaced repetition
- Track progress
- Prepare for future AI features and cloud sync

---

# Tech Stack

## Mobile

- React Native
- TypeScript
- React Navigation
- Redux Toolkit
- Zustand
- Tanstack Query (React Query)
- Axios
- React Hook Form
- Zod Validation
- MMKV or AsyncStorage
- Reanimated
- Gesture Handler
- i18n
- Dark Mode

---

# Design Reference

Use this Figma as UI inspiration:

https://www.figma.com/design/QSd9NHs6leNiUQsMJpJ0ld/English-Learning-App--Community-?node-id=1-130&p=f&t=Q0lAbD6Zb2XWtouc-0

Requirements:

- modern UI
- beautiful cards
- smooth animation
- reusable theme system
- responsive layout
- dark/light mode
- scalable component system

---

# APIs

## Dictionary API

Use:
https://dictionaryapi.dev/

Features:

- word meaning
- phonetic
- pronunciation audio
- examples
- part of speech
- synonyms
- antonyms

When user inputs a word:

1. call API
2. parse response
3. store clean data locally
4. add review schedule automatically

---

## Backend API

Base URL:
https://nori.id.vn/api

Prepare:

- axios instance
- interceptors
- auth-ready structure
- refresh token architecture
- repository pattern
- scalable service layer

---

# Core Features

# 1. Add Vocabulary

User can:

- enter English word
- search word
- preview meaning
- listen pronunciation directly inside the app via a speaker icon button
- view examples
- save vocabulary

Topic assignment on save requirements:

- topic selection should be asked when the user saves a vocabulary item, not preselected in advance on the preview by default
- when the user taps save, show a topic selection step so they can choose matching topics manually
- the topic selection UI should prefer the shared app `BottomSheet` component instead of a feature-local raw modal wrapper
- if the user does not choose any topic, the app should auto-detect suitable topics from the word content and save with those topics
- auto-detection should happen in the data/service layer, not by hardcoded UI-only behavior
- if no strong match is found, fall back to a sensible default topic

Pronunciation playback requirements:

- replace text actions like "Open pronunciation" with a speaker icon button
- play audio directly inside the app
- do not open the pronunciation URL in an external browser or player
- support play/stop interaction on the same control
- keep the control accessible with a proper accessibility label
- pronunciation recording and speech recognition should go through a local app wrapper/service instead of importing the voice package directly inside screens
- the wrapper must tolerate Android native module name differences such as `Voice` vs `RCTVoice`
- Android speech-recognition service checks must await the native result instead of assuming a synchronous return value
- if the legacy `@react-native-voice/voice` Android module is kept, preserve the repository patch that replaces deprecated `jcenter()` usage and removes legacy support-library dependencies that conflict with AndroidX

Meaning translation requirements:

- after lookup, the `Meanings` section must be translated to the app's current language
- current supported display languages are `vi` and `en`
- if app language is `en`, meanings can stay in the original English definition
- if app language is `vi`, meanings should be translated into Vietnamese before showing the preview
- the translation step should happen in the vocabulary data/service layer, not by hardcoding text in UI
- if translation fails, fall back safely to the original English meanings
- the same rule now also applies to saved vocabulary display: when the app language changes, meanings shown in the vocabulary dashboard should refresh to the current language instead of staying in the language used at save time

After saving:

- save to local database
- create review schedule automatically
- if the word already exists, merge into the existing vocabulary item instead of creating a duplicate row
- keep a stable vocabulary identity derived from the normalized word so repeated saves of the same word across sessions/devices can reconcile cleanly
- merge `meanings`, `examples`, `synonyms`, `antonyms`, and `topicIds` intelligently with deduplication instead of blindly overwriting or duplicating entries

Smart save requirements:

- deduplicate words by a normalized key, not only by raw case-sensitive text
- normalization should tolerate case differences, extra spaces, and punctuation variations
- preserve existing reminder and review linkage when enriching an already saved word
- after updating or merging an existing word, mark it pending for sync instead of generating a brand-new review identity

Saved vocabulary interaction requirements:

- in the `Recently saved` list, each item should open the vocabulary detail screen when the user taps the card itself
- do not render a separate `Relearn` button inside each recently saved item
- keep the card accessible with a clear accessibility label for opening detail

Review queue interaction requirements:

- in the `Review queue`, the `Relearn` action should open the vocabulary detail screen for that word
- do not use the `Relearn` button in the review queue to immediately submit an incorrect review result
- keep the positive review action (`I knew it`) responsible for advancing the review schedule directly from the queue

---

# 2. Topic Management

Default topics:

- Travel
- Business
- Daily Life
- Technology
- IELTS
- TOEIC
- Movies

Features:

- create topic
- edit topic
- delete topic
- assign vocabulary to multiple topics

---

# 3. Spaced Repetition System (SRS)

Review schedule:

| Stage       | Time      |
| ----------- | --------- |
| First Learn | Day 0     |
| Review 1    | +1 day    |
| Review 2    | +3 days   |
| Review 3    | +7 days   |
| Review 4    | +14 days  |
| Mastered    | Completed |

Requirements:

- reusable SRS engine
- next review calculation
- correct count
- wrong count
- streak tracking
- mastery level

Architecture must support future:

- SM2 algorithm
- Anki-style review
- AI adaptive learning

---

# Notifications

Prepare architecture for:

- local notification
- push notification
- reminder scheduling
- background reminder

No need to fully implement FCM now,
but architecture must be scalable.

---

# Database

Use one:

- SQLite
- Realm
- WatermelonDB

Requirements:

- offline-first
- migration-ready
- sync-ready
- repository logic should support local-first save, smart deduplication, and language-aware display hydration without pushing that complexity into screens

---

# Database Schema

## vocabulary

```ts
{
  id: string
  word: string
  phonetic: string
  audio: string
  meanings: string[]
  examples: string[]
  synonyms: string[]
  antonyms: string[]
  topicIds: string[]
  createdAt: string
  updatedAt: string
}
```

Operational note:

- current implementation keeps stored `meanings` in the saved entity, but dashboard display may localize them again at read time based on current app language
- this allows old saved words to follow language switching without requiring an immediate schema migration
