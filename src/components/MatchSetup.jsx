import React, { useState } from 'react';

// Fallback UUID generator
const generateUUID = () => {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x03 | 0x08);
    return v.toString(16);
  });
};

const PLAY_STYLES = [
  'Aggressive Baseliner',
  'Counterpuncher',
  'Serve & Volley',
  'All-Court',
  'Pusher'
];

export default function MatchSetup({ onStart }) {
  const [opponentName, setOpponentName] = useState('');
  const [opponentAge, setOpponentAge] = useState('');
  const [opponentHeight, setOpponentHeight] = useState('');
  const [opponentUtr, setOpponentUtr] = useState('');
  const [opponentPlayStyle, setOpponentPlayStyle] = useState('All-Court');

  // Format defaults
  const [sets, setSets] = useState(3);
  const [gamesPerSet, setGamesPerSet] = useState(6);
  const [thirdSetFormat, setThirdSetFormat] = useState('tiebreak_10'); // 'full', 'tiebreak_10', 'tiebreak_7'
  
  // Coin Toss
  const [initialServer, setInitialServer] = useState(null); // 'Ethan' or 'Opponent'

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!opponentName.trim()) return;
    if (!initialServer) return;

    const matchObject = {
      match_id: generateUUID(),
      timestamp: new Date().toISOString(),
      opponent: {
        name: opponentName.trim(),
        age: opponentAge ? Number(opponentAge) : null,
        height_cm: opponentHeight ? Number(opponentHeight) : null,
        utr_level: opponentUtr ? Number(opponentUtr) : null,
        play_style: opponentPlayStyle
      },
      format: {
        sets: Number(sets),
        games_per_set: Number(gamesPerSet),
        third_set_format: thirdSetFormat
      },
      match_score: {
        ethan_sets: 0,
        opponent_sets: 0,
        current_set_score: '0-0'
      },
      points: [],
      initial_server: initialServer === 'Ethan' ? 'Ethan' : opponentName.trim()
    };

    onStart(matchObject);
  };

  const isFormValid = opponentName.trim() !== '' && initialServer !== null;

  return (
    <div className="view-container animate-slide-up">
      <header style={{ textAlign: 'center', marginBottom: '24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', marginBottom: '4px' }}>
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="var(--color-primary)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10" />
            <path d="M6 12A6 6 0 0 1 18 12" />
            <path d="M12 6A6 6 0 0 0 12 18" />
          </svg>
          <h1 style={{ fontSize: '1.8rem', fontWeight: '800', fontFamily: 'var(--font-display)' }}>
            Ethan <span className="text-gradient">Match Tracker</span>
          </h1>
        </div>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Courtside Real-time Tennis Analytics</p>
      </header>

      <form onSubmit={handleSubmit}>
        {/* Card 1: Opponent Profile */}
        <div className="glass-card">
          <h2 style={{ fontSize: '1.1rem', marginBottom: '16px', color: 'var(--color-secondary)' }}>Opponent Details</h2>
          
          <div className="form-group">
            <label className="form-label" htmlFor="opponent-name">Name *</label>
            <input
              id="opponent-name"
              type="text"
              className="form-input"
              placeholder="e.g., Alex Smith"
              value={opponentName}
              onChange={(e) => setOpponentName(e.target.value)}
              required
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div className="form-group">
              <label className="form-label" htmlFor="opponent-age">Age (Years)</label>
              <input
                id="opponent-age"
                type="number"
                inputMode="numeric"
                pattern="[0-9]*"
                className="form-input"
                placeholder="e.g., 14"
                value={opponentAge}
                onChange={(e) => setOpponentAge(e.target.value)}
              />
            </div>
            
            <div className="form-group">
              <label className="form-label" htmlFor="opponent-height">Height (cm)</label>
              <input
                id="opponent-height"
                type="number"
                inputMode="numeric"
                pattern="[0-9]*"
                className="form-input"
                placeholder="e.g., 165"
                value={opponentHeight}
                onChange={(e) => setOpponentHeight(e.target.value)}
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div className="form-group">
              <label className="form-label" htmlFor="opponent-utr">UTR Level</label>
              <input
                id="opponent-utr"
                type="number"
                step="0.01"
                inputMode="decimal"
                className="form-input"
                placeholder="e.g., 6.50"
                value={opponentUtr}
                onChange={(e) => setOpponentUtr(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="opponent-style">Play Style</label>
              <select
                id="opponent-style"
                className="form-select"
                value={opponentPlayStyle}
                onChange={(e) => setOpponentPlayStyle(e.target.value)}
              >
                {PLAY_STYLES.map(style => (
                  <option key={style} value={style}>{style}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Card 2: Match Format */}
        <div className="glass-card">
          <h2 style={{ fontSize: '1.1rem', marginBottom: '16px', color: 'var(--color-secondary)' }}>Match Format</h2>
          
          <div className="form-group">
            <label className="form-label">Match Sets</label>
            <div className="segmented-container">
              <button
                type="button"
                className={`segmented-btn ${sets === 1 ? 'active' : ''}`}
                onClick={() => setSets(1)}
              >
                1 Set Match
              </button>
              <button
                type="button"
                className={`segmented-btn ${sets === 3 ? 'active' : ''}`}
                onClick={() => setSets(3)}
              >
                Best of 3 Sets
              </button>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Games Per Set</label>
            <div className="segmented-container">
              <button
                type="button"
                className={`segmented-btn ${gamesPerSet === 4 ? 'active' : ''}`}
                onClick={() => setGamesPerSet(4)}
              >
                4 Games (Fast4)
              </button>
              <button
                type="button"
                className={`segmented-btn ${gamesPerSet === 6 ? 'active' : ''}`}
                onClick={() => setGamesPerSet(6)}
              >
                6 Games (Standard)
              </button>
            </div>
          </div>

          {sets === 3 && (
            <div className="form-group animate-fade-in">
              <label className="form-label">3rd Set Format</label>
              <div className="segmented-container" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)' }}>
                <button
                  type="button"
                  style={{ fontSize: '0.8rem' }}
                  className={`segmented-btn ${thirdSetFormat === 'full' ? 'active' : ''}`}
                  onClick={() => setThirdSetFormat('full')}
                >
                  Full Set
                </button>
                <button
                  type="button"
                  style={{ fontSize: '0.8rem' }}
                  className={`segmented-btn ${thirdSetFormat === 'tiebreak_10' ? 'active' : ''}`}
                  onClick={() => setThirdSetFormat('tiebreak_10')}
                >
                  10-Pt TB
                </button>
                <button
                  type="button"
                  style={{ fontSize: '0.8rem' }}
                  className={`segmented-btn ${thirdSetFormat === 'tiebreak_7' ? 'active' : ''}`}
                  onClick={() => setThirdSetFormat('tiebreak_7')}
                >
                  7-Pt TB
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Card 3: Coin Toss (First Server) */}
        <div className="glass-card">
          <label className="form-label" style={{ textAlign: 'center', display: 'block', marginBottom: '12px' }}>
            First Server (Coin Toss) *
          </label>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <button
              type="button"
              className={`tappable btn-secondary ${initialServer === 'Ethan' ? 'active' : ''}`}
              style={{
                background: initialServer === 'Ethan' ? 'var(--color-primary)' : 'transparent',
                color: initialServer === 'Ethan' ? 'var(--bg-dark)' : 'var(--color-secondary)',
                border: initialServer === 'Ethan' ? '1px solid var(--color-primary)' : '1px solid var(--color-secondary)',
                padding: '16px',
                fontWeight: '700'
              }}
              onClick={() => setInitialServer('Ethan')}
            >
              Ethan Serves
            </button>
            
            <button
              type="button"
              className={`tappable btn-secondary ${initialServer === 'Opponent' ? 'active' : ''}`}
              style={{
                background: initialServer === 'Opponent' ? 'var(--color-primary)' : 'transparent',
                color: initialServer === 'Opponent' ? 'var(--bg-dark)' : 'var(--color-secondary)',
                border: initialServer === 'Opponent' ? '1px solid var(--color-primary)' : '1px solid var(--color-secondary)',
                padding: '16px',
                fontWeight: '700'
              }}
              onClick={() => setInitialServer('Opponent')}
            >
              {opponentName.trim() ? `${opponentName.trim()} Serves` : 'Opponent Serves'}
            </button>
          </div>
        </div>

        <button
          type="submit"
          className="btn-primary tappable"
          style={{ marginTop: '8px', padding: '16px' }}
          disabled={!isFormValid}
        >
          Start Match
        </button>
      </form>
    </div>
  );
}
