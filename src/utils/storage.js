const STORAGE_KEY = 'emotion_tracker_data';

export const emotionsList = ['😀', '😂', '😍', '😎', '🤔', '😐', '😔', '😭', '😡', '😴', '🤢', '🥳', '🥰', '😘'];

export function loadEmotions() {
  const data = localStorage.getItem(STORAGE_KEY);
  if (data) {
    try {
      return JSON.parse(data);
    } catch (e) {
      console.error('Failed to parse emotions from local storage', e);
    }
  }
  return prefillPastDates();
}

export function saveEmotions(emotionsMap) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(emotionsMap));
}

function prefillPastDates() {
  const map = {};
  const today = new Date();
  
  // Just prefill a few days of the current month
  for (let i = 1; i < today.getDate(); i++) {
    // 50% chance to have an emotion
    if (Math.random() > 0.5) {
      const randomEmotion = emotionsList[Math.floor(Math.random() * emotionsList.length)];
      // Formatting date key as YYYY-MM-DD
      const d = new Date(today.getFullYear(), today.getMonth(), i);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      map[key] = randomEmotion;
    }
  }
  
  saveEmotions(map);
  return map;
}
