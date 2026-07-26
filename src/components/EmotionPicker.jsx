import React from 'react';
import { emotionsList } from '../utils/storage';

export default function EmotionPicker({ onClose, onSelect }) {
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div 
        className="brutal-container" 
        onClick={(e) => e.stopPropagation()}
        style={{ width: '90%', maxWidth: '350px' }}
      >
        <h2 style={{ margin: 0, textAlign: 'center', fontSize: '1.5rem' }}>How are you feeling?</h2>
        <div className="emotion-grid">
          {emotionsList.map(emoji => (
            <div 
              key={emoji} 
              className="emotion-option"
              onClick={() => {
                onSelect(emoji);
                onClose();
              }}
            >
              {emoji}
            </div>
          ))}
        </div>
        <div style={{ textAlign: 'center', marginTop: '20px' }}>
          <button className="brutal-button" onClick={onClose}>Cancel</button>
        </div>
      </div>
    </div>
  );
}
