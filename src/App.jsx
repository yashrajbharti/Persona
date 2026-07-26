import React, { useState, useEffect } from 'react';
import Calendar from './components/Calendar';
import EmotionPicker from './components/EmotionPicker';
import Stats from './components/Stats';
import { loadEmotions, saveEmotions } from './utils/storage';

export default function App() {
  const [emotionsData, setEmotionsData] = useState({});
  const [pickerState, setPickerState] = useState({ isOpen: false, dateKey: null });

  useEffect(() => {
    // Load from local storage or prefill on initial load
    const data = loadEmotions();
    setEmotionsData(data);
  }, []);

  const handleDayClick = (dateKey, currentEmotion) => {
    // Open picker for the selected date
    setPickerState({ isOpen: true, dateKey });
  };

  const handleEmotionSelect = (emotion) => {
    const updatedData = { ...emotionsData, [pickerState.dateKey]: emotion };
    setEmotionsData(updatedData);
    saveEmotions(updatedData);
    setPickerState({ isOpen: false, dateKey: null });
  };

  // Get current month name
  const monthName = new Date().toLocaleString('default', { month: 'long' });

  return (
    <div className="brutal-container" style={{ position: 'relative' }}>
      <header className="header">
        <h1>{monthName}</h1>
        <p style={{ fontWeight: 'bold', fontSize: '1.2rem' }}>Track your daily vibe</p>
      </header>

      <main>
        <Calendar 
          emotionsData={emotionsData} 
          onDayClick={handleDayClick} 
        />
        
        <Stats emotionsData={emotionsData} />
      </main>

      {pickerState.isOpen && (
        <EmotionPicker 
          onClose={() => setPickerState({ isOpen: false, dateKey: null })}
          onSelect={handleEmotionSelect}
        />
      )}
    </div>
  );
}
