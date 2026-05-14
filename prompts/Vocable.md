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
- listen pronunciation
- view examples
- save vocabulary

After saving:

- save to local database
- create review schedule automatically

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
