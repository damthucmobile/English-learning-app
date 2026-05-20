import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { APP_ROUTES } from '@constants/routes';
import { TabNavigator } from './TabNavigator';
import type { AppStackParamList } from './types';
import GrammarCorrectionScreen from '@features/grammar/screens/GrammarCorrectionScreen';
import IpaTrainerScreen from '@features/ipa/screens/IpaTrainerScreen';
import SpeakingReviewScreen from '@features/review/screens/SpeakingReviewScreen';
import SubtitleReviewScreen from '@features/review/screens/SubtitleReviewScreen';
import SpeakingPracticeScreen from '@features/speaking/screens/SpeakingPracticeScreen';
import SubtitleBilingualScreen from '@features/subtitle/screens/SubtitleBilingualScreen';
import VocabularyHomeScreen from '@features/vocabulary/screens/VocabularyHomeScreen';
import VocabularyDetailScreen from '@features/vocabulary/screens/VocabularyDetailScreen';
import VocabularySavedListScreen from '@features/vocabulary/screens/VocabularySavedListScreen';
import VocabularySearchScreen from '@features/vocabulary/screens/VocabularySearchScreen';

const Stack = createNativeStackNavigator<AppStackParamList>();

/**
 * App flow — available to authenticated users only.
 */
export const AppNavigator = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name={APP_ROUTES.TABS} component={TabNavigator} />
    <Stack.Screen name={APP_ROUTES.VOCABULARY_HOME} component={VocabularyHomeScreen} />
    <Stack.Screen name={APP_ROUTES.VOCABULARY_SAVED_LIST} component={VocabularySavedListScreen} />
    <Stack.Screen name={APP_ROUTES.VOCABULARY_SEARCH} component={VocabularySearchScreen} />
    <Stack.Screen name={APP_ROUTES.IPA_TRAINER} component={IpaTrainerScreen} />
    <Stack.Screen name={APP_ROUTES.GRAMMAR_CORRECTION} component={GrammarCorrectionScreen} />
    <Stack.Screen name={APP_ROUTES.SPEAKING_PRACTICE} component={SpeakingPracticeScreen} />
    <Stack.Screen name={APP_ROUTES.SPEAKING_REVIEW} component={SpeakingReviewScreen} />
    <Stack.Screen name={APP_ROUTES.SUBTITLE_BILINGUAL} component={SubtitleBilingualScreen} />
    <Stack.Screen name={APP_ROUTES.SUBTITLE_REVIEW} component={SubtitleReviewScreen} />
    <Stack.Screen name={APP_ROUTES.VOCABULARY_DETAIL} component={VocabularyDetailScreen} />
  </Stack.Navigator>
);
