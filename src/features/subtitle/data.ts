import type { MediaItem, MediaSubtitle } from './types';

export const MEDIA_ITEMS: MediaItem[] = [
  {
    id: 'media-city-routine',
    title: 'City Morning Routine',
    difficulty: 'beginner',
    durationSeconds: 10,
    tags: ['daily-life', 'routine'],
    mediaUri: 'https://samplelib.com/lib/preview/mp4/sample-10s.mp4',
  },
  {
    id: 'media-office-smalltalk',
    title: 'Office Small Talk',
    difficulty: 'intermediate',
    durationSeconds: 10,
    tags: ['work', 'small-talk'],
    mediaUri: 'https://samplelib.com/lib/preview/mp4/sample-10s.mp4',
  },
];

export const MEDIA_SUBTITLES: MediaSubtitle[] = [
  {
    id: 'subtitle-1',
    mediaId: 'media-city-routine',
    startMs: 0,
    endMs: 3800,
    text: 'I usually grab a coffee before I catch the bus.',
    translation: 'Tôi thường mua một ly cà phê trước khi bắt xe buýt.',
    keywords: ['grab a coffee', 'catch the bus'],
    grammarNote: 'Notice the present simple for habits: usually grab, catch.',
  },
  {
    id: 'subtitle-2',
    mediaId: 'media-city-routine',
    startMs: 3900,
    endMs: 7200,
    text: 'If the traffic is heavy, I walk the last few blocks.',
    translation: 'Nếu giao thông đông, tôi sẽ đi bộ vài dãy nhà cuối cùng.',
    keywords: ['traffic is heavy', 'last few blocks'],
    grammarNote: 'This uses a real condition: if + present simple, present simple.',
  },
  {
    id: 'subtitle-3',
    mediaId: 'media-office-smalltalk',
    startMs: 0,
    endMs: 4100,
    text: 'Did you manage to finish the client deck this morning?',
    translation: 'Bạn đã kịp hoàn thành bộ slide cho khách hàng sáng nay chưa?',
    keywords: ['manage to finish', 'client deck'],
    grammarNote: 'Did you manage to is a polite way to ask about completion.',
  },
  {
    id: 'subtitle-4',
    mediaId: 'media-office-smalltalk',
    startMs: 4200,
    endMs: 8000,
    text: 'I still need ten minutes to polish the final section.',
    translation: 'Tôi vẫn cần thêm mười phút để chỉnh phần cuối.',
    keywords: ['polish the final section', 'still need'],
    grammarNote: 'Still need highlights unfinished work without sounding abrupt.',
  },
];
