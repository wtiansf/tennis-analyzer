import React from 'react';

export default function ScoreBoard({ matchState, opponentName, onUndo, canUndo }) {
  const {
    ethanSets,
    opponentSets,
    setScores,
    currentSetGames,
    currentGamePoints,
    isTiebreak,
    isMatchTiebreak,
    currentServer,
    isCompleted,
    currentSetIndex
  } = matchState;

  // Max sets to display
  const maxSets = (matchState.isCompleted && !matchState.isRetired) ? setScores.length : Math.max(3, setScores.length + 1);
  const setIndices = Array.from({ length: maxSets }, (_, i) => i + 1);

  // Unified helper to render completed or active set scores
  const renderSetColumn = (setIndex, playerKey) => {
    if (setIndex - 1 < setScores.length) {
      // Completed set score
      const set = setScores[setIndex - 1];
      const opponentKey = playerKey === 'ethan' ? 'opponent' : 'ethan';
      const games = set[playerKey];
      const oppGames = set[opponentKey];

      if (set.tiebreakScore) {
        const tbVal = set.tiebreakScore[playerKey];
        
        // Winner of the set doesn't get superscript, the loser gets their tiebreak score
        if (games < oppGames) {
          return (
            <span style={{ position: 'relative' }}>
              {games}
              <span style={{
                fontSize: '0.6em',
                position: 'absolute',
                top: '-6px',
                right: '-6px',
                color: 'var(--color-primary)',
                fontWeight: 'bold'
              }}>
                {tbVal}
              </span>
            </span>
          );
        }
      }
      return games;
    } else if (setIndex - 1 === setScores.length && (!isCompleted || matchState.isRetired)) {
      // Current active set score
      return currentSetGames[playerKey];
    }
    return '';
  };

  // Helper to render live points
  const renderLivePoints = (playerKey) => {
    if (isCompleted) return '—';
    
    if (isTiebreak) {
      return currentGamePoints[playerKey];
    }

    const pVal = currentGamePoints[playerKey];
    const oppPVal = currentGamePoints[playerKey === 'ethan' ? 'opponent' : 'ethan'];

    if (pVal === 4 && oppPVal === 3) return 'AD';
    if (pVal === 3 && oppPVal === 4) return '40';
    if (pVal === 3 && oppPVal === 3) return '40';

    const map = { 0: '0', 1: '15', 2: '30', 3: '40' };
    return map[pVal] || '0';
  };

  return (
    <div className="glass-card" style={{ padding: '16px', marginBottom: '16px', position: 'relative' }}>
      {/* Top Header Row with Match Status & Undo */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span style={{
            display: 'inline-block',
            width: '8px',
            height: '8px',
            borderRadius: '50%',
            backgroundColor: isCompleted ? 'var(--text-muted)' : 'var(--color-secondary)',
            boxShadow: isCompleted ? 'none' : '0 0 8px var(--color-secondary)'
          }} />
          <span style={{
            fontFamily: 'var(--font-display)',
            fontSize: '0.8rem',
            fontWeight: '700',
            textTransform: 'uppercase',
            letterSpacing: '0.05em',
            color: 'var(--text-secondary)'
          }}>
            {isCompleted 
              ? matchState.isRetired 
                ? 'Match Completed (Retired)' 
                : 'Match Completed' 
              : isMatchTiebreak 
                ? 'Match Tiebreak' 
                : isTiebreak 
                  ? `Set ${currentSetIndex} Tiebreak` 
                  : `Set ${currentSetIndex} - Game ${matchState.currentGameIndex}`}
          </span>
        </div>

        <button
          type="button"
          onClick={onUndo}
          disabled={!canUndo}
          className="tappable"
          style={{
            background: 'rgba(255, 255, 255, 0.05)',
            border: '1px solid var(--card-border)',
            borderRadius: '6px',
            padding: '6px 12px',
            color: canUndo ? 'var(--text-primary)' : 'var(--text-muted)',
            cursor: canUndo ? 'pointer' : 'not-allowed',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            fontSize: '0.8rem',
            fontFamily: 'var(--font-display)',
            fontWeight: '600'
          }}
        >
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path d="M3 7v6h6M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13" />
          </svg>
          Undo
        </button>
      </div>

      {/* Main Score Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr repeat(3, 40px) 50px', gap: '8px', alignItems: 'center' }}>
        {/* Table Headers */}
        <div style={{ fontSize: '0.75rem', fontWeight: '600', color: 'var(--text-muted)', fontFamily: 'var(--font-display)' }}>PLAYERS</div>
        <div style={{ fontSize: '0.75rem', fontWeight: '600', color: 'var(--text-muted)', textAlign: 'center', fontFamily: 'var(--font-display)' }}>S1</div>
        <div style={{ fontSize: '0.75rem', fontWeight: '600', color: 'var(--text-muted)', textAlign: 'center', fontFamily: 'var(--font-display)' }}>S2</div>
        <div style={{ fontSize: '0.75rem', fontWeight: '600', color: 'var(--text-muted)', textAlign: 'center', fontFamily: 'var(--font-display)' }}>S3</div>
        <div style={{ fontSize: '0.75rem', fontWeight: '600', color: 'var(--color-primary)', textAlign: 'center', fontFamily: 'var(--font-display)' }}>PTS</div>

        {/* Row 1: Ethan */}
        <div style={{ 
          display: 'flex', 
          alignItems: 'center', 
          gap: '8px', 
          fontWeight: '700',
          fontSize: '1rem',
          color: isCompleted && matchState.winner !== 'Ethan' ? 'var(--text-secondary)' : 'var(--text-primary)'
        }}>
          {/* Server Indicator */}
          <span style={{ width: '12px', display: 'flex', justifyContent: 'center' }}>
            {!isCompleted && currentServer === 'Ethan' && (
              <span 
                style={{ 
                  display: 'inline-block',
                  width: '8px', 
                  height: '8px', 
                  borderRadius: '50%', 
                  backgroundColor: 'var(--color-primary)',
                  boxShadow: '0 0 8px var(--color-primary)' 
                }} 
                title="Serving"
              />
            )}
          </span>
          Ethan
        </div>
        
        {/* Set 1 Score */}
        <div style={{ textAlign: 'center', fontWeight: '600', fontSize: '0.95rem' }}>
          {renderSetColumn(1, 'ethan')}
        </div>
        {/* Set 2 Score */}
        <div style={{ textAlign: 'center', fontWeight: '600', fontSize: '0.95rem' }}>
          {renderSetColumn(2, 'ethan')}
        </div>
        {/* Set 3 Score */}
        <div style={{ textAlign: 'center', fontWeight: '600', fontSize: '0.95rem' }}>
          {renderSetColumn(3, 'ethan')}
        </div>
        
        {/* Live Points */}
        <div style={{ 
          textAlign: 'center', 
          fontWeight: '800', 
          fontSize: '1.2rem',
          color: 'var(--color-primary)',
          background: 'rgba(212, 252, 52, 0.08)',
          borderRadius: '6px',
          padding: '4px 0',
          border: '1px solid rgba(212, 252, 52, 0.15)'
        }}>
          {renderLivePoints('ethan')}
        </div>

        {/* Row 2: Opponent */}
        <div style={{ 
          display: 'flex', 
          alignItems: 'center', 
          gap: '8px', 
          fontWeight: '700',
          fontSize: '1rem',
          color: isCompleted && matchState.winner === 'Ethan' ? 'var(--text-secondary)' : 'var(--text-primary)'
        }}>
          {/* Server Indicator */}
          <span style={{ width: '12px', display: 'flex', justifyContent: 'center' }}>
            {!isCompleted && currentServer === opponentName && (
              <span 
                style={{ 
                  display: 'inline-block',
                  width: '8px', 
                  height: '8px', 
                  borderRadius: '50%', 
                  backgroundColor: 'var(--color-primary)',
                  boxShadow: '0 0 8px var(--color-primary)' 
                }} 
                title="Serving"
              />
            )}
          </span>
          <span style={{ 
            overflow: 'hidden', 
            textOverflow: 'ellipsis', 
            whiteSpace: 'nowrap',
            maxWidth: '120px'
          }}>
            {opponentName}
          </span>
        </div>
        
        {/* Set 1 Score */}
        <div style={{ textAlign: 'center', fontWeight: '600', fontSize: '0.95rem' }}>
          {renderSetColumn(1, 'opponent')}
        </div>
        {/* Set 2 Score */}
        <div style={{ textAlign: 'center', fontWeight: '600', fontSize: '0.95rem' }}>
          {renderSetColumn(2, 'opponent')}
        </div>
        {/* Set 3 Score */}
        <div style={{ textAlign: 'center', fontWeight: '600', fontSize: '0.95rem' }}>
          {renderSetColumn(3, 'opponent')}
        </div>
        
        {/* Live Points */}
        <div style={{ 
          textAlign: 'center', 
          fontWeight: '800', 
          fontSize: '1.2rem',
          color: 'var(--color-primary)',
          background: 'rgba(212, 252, 52, 0.08)',
          borderRadius: '6px',
          padding: '4px 0',
          border: '1px solid rgba(212, 252, 52, 0.15)'
        }}>
          {renderLivePoints('opponent')}
        </div>
      </div>
    </div>
  );
}
