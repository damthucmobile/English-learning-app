export type GrammarMode = 'standard' | 'academic' | 'ielts' | 'business';

export type GrammarIssueCategory = 'grammar' | 'word-choice' | 'punctuation' | 'spelling' | 'style';

export interface GrammarIssue {
  id: string;
  sourceText: string;
  correctedText: string;
  category: GrammarIssueCategory;
  explanation: string;
  suggestion?: string;
}

export interface GrammarRewrite {
  mode: 'casual' | 'natural' | 'academic';
  text: string;
}

export interface GrammarCorrectionResult {
  originalText: string;
  correctedText: string;
  summary: string;
  issues: GrammarIssue[];
  rewrites: GrammarRewrite[];
}
