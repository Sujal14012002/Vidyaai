export const CLASSES = Array.from({ length: 12 }, (_, i) => i + 1);
export const SUBJECTS = [
  'Any subject', 'Mathematics', 'Science', 'Physics', 'Chemistry', 'Biology', 'English', 'Hindi',
  'Social Science', 'History', 'Geography', 'Civics', 'Economics', 'Computer Science', 'EVS',
  'Accountancy', 'Business Studies', 'General Knowledge',
];
export const LANGUAGES = [
  { value: 'auto', label: 'Auto (match my question)' },
  { value: 'en', label: 'English' },
  { value: 'hi', label: 'हिन्दी (Hindi)' },
  { value: 'hinglish', label: 'Hinglish' },
];
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
