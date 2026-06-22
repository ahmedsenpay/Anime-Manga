/**
 * أسماء الأحداث وأشكال الـ payload الخاصة بها. وحدات أخرى
 * (Community، Anime، إلخ) تطلق هذه الأحداث عبر EventEmitter2 بدل
 * حقن GamificationModule مباشرة — يمنع اقترانًا دائريًا بين
 * الوحدات (Community لا يجب أن يعتمد على Gamification والعكس).
 */
export const GAMIFICATION_EVENTS = {
  EPISODE_COMPLETED: 'gamification.episode_completed',
  CHAPTER_COMPLETED: 'gamification.chapter_completed',
  REVIEW_CREATED: 'gamification.review_created',
  COMMENT_CREATED: 'gamification.comment_created',
} as const;

export interface EpisodeCompletedEvent {
  userId: string;
  siteId: string;
}

export interface ChapterCompletedEvent {
  userId: string;
  siteId: string;
}

export interface ReviewCreatedEvent {
  userId: string;
  siteId: string;
}

export interface CommentCreatedEvent {
  userId: string;
  siteId: string;
}
