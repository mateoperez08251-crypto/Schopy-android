const reviewsCore = require('../../functions/security/reviewsCore');

export const MIN_RATING = reviewsCore.MIN_RATING;
export const MAX_RATING = reviewsCore.MAX_RATING;
export const MAX_REVIEW_COMMENT_LENGTH = reviewsCore.MAX_REVIEW_COMMENT_LENGTH;

export const sanitizeReviewText = reviewsCore.sanitizeReviewText;
export const isValidResourceId = reviewsCore.isValidResourceId;
export const extractReviewTimestampMs = reviewsCore.extractReviewTimestampMs;
export const validateReviewSubmission = reviewsCore.validateReviewSubmission;
export const normalizeReviewRecord = reviewsCore.normalizeReviewRecord;
export const summarizeReviews = reviewsCore.summarizeReviews;
export const filterReviewsByStar = reviewsCore.filterReviewsByStar;
export const sortReviewsByRating = reviewsCore.sortReviewsByRating;

