import React from 'react';

export default function Calendar({ emotionsData, onDayClick }) {
  const today = new Date();
  const year = today.getFullYear();
  const month = today.getMonth();
  
  // Get days in current month
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayOfMonth = new Date(year, month, 1).getDay();
  
  const days = [];
  
  // Empty cells for days before the 1st
  for (let i = 0; i < firstDayOfMonth; i++) {
    days.push(<div key={`empty-${i}`} className="day-cell" style={{ visibility: 'hidden' }}></div>);
  }
  
  // Days of the month
  for (let i = 1; i <= daysInMonth; i++) {
    const isToday = i === today.getDate();
    const isFuture = i > today.getDate();
    
    // Format key
    const key = `${year}-${String(month + 1).padStart(2, '0')}-${String(i).padStart(2, '0')}`;
    const emotion = emotionsData[key];
    
    let className = 'day-cell';
    if (isToday) className += ' today';
    if (emotion) className += ' has-emotion';
    if (isFuture) className += ' future';
    
    days.push(
      <div 
        key={key} 
        className={className}
        onClick={() => {
          if (!isFuture) {
            onDayClick(key, emotion);
          }
        }}
      >
        <span className="day-number">{i}</span>
        {emotion && <span>{emotion}</span>}
      </div>
    );
  }
  
  return (
    <div className="calendar-grid">
      {/* Day names */}
      {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
        <div key={day} style={{ textAlign: 'center', fontWeight: 'bold' }}>{day}</div>
      ))}
      {days}
    </div>
  );
}
