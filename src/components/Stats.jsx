import React from 'react';

export default function Stats({ emotionsData }) {
  // Calculate counts of each emotion
  const counts = Object.values(emotionsData).reduce((acc, emotion) => {
    acc[emotion] = (acc[emotion] || 0) + 1;
    return acc;
  }, {});

  // Sort by highest count
  const sortedStats = Object.entries(counts).sort((a, b) => b[1] - a[1]);

  if (sortedStats.length === 0) {
    return <div style={{ textAlign: 'center', marginTop: '20px' }}>No emotions logged yet. Start tracking!</div>;
  }

  return (
    <div style={{ marginTop: '40px' }}>
      <h3 style={{ textAlign: 'center', textTransform: 'uppercase', fontSize: '1.5rem', marginBottom: '10px' }}>
        Emotions Over Time
      </h3>
      <div className="stats-container">
        {sortedStats.map(([emotion, count]) => (
          <div key={emotion} className="stat-pill">
            {emotion} {count}
          </div>
        ))}
      </div>
    </div>
  );
}
