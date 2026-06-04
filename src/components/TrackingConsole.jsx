import React, { useState, useEffect } from 'react';
import ScoreBoard from './ScoreBoard';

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

export default function TrackingConsole({ match, matchState, onAddPoint, onUndo, onShowAnalytics, onRetire }) {
  const opponentName = match.opponent.name;
  const [showRetireModal, setShowRetireModal] = useState(false);

  // Local state machine for building a point
  const [inPlay, setInPlay] = useState(false);
  const [serveType, setServeType] = useState(null); // '1st' or '2nd'
  const [rallyLength, setRallyLength] = useState('0-4'); // Default '0-4'
  
  // Point termination builder
  const [level1, setLevel1] = useState(null); // { player: 'Ethan' | 'Opponent', type: 'Winner' | 'Forced Error' | 'Unforced Error' }
  const [level2, setLevel2] = useState(null); // 'Forehand' | 'Backhand' | 'Volley' | 'Overhead'
  const [level3, setLevel3] = useState(null); // Pattern / Miss location
  
  // Hit positions
  const [winnerZone, setWinnerZone] = useState(null); // 'Green' | 'Yellow' | 'Red'
  const [winnerSide, setWinnerSide] = useState(null); // 'Deuce' | 'Ad'

  // Reset the local state for the next point
  const resetPointBuilder = () => {
    setInPlay(false);
    setServeType(null);
    setRallyLength('0-4');
    setLevel1(null);
    setLevel2(null);
    setLevel3(null);
    setWinnerZone(null);
    setWinnerSide(null);
  };

  // If match completed, reset point builder
  useEffect(() => {
    if (matchState.isCompleted) {
      resetPointBuilder();
    }
  }, [matchState.isCompleted]);

  // Handle immediate point termination from Pre-point (Ace / Double Fault)
  const handleImmediatePoint = (type) => {
    const isAce = type === 'Ace';
    const isDF = type === 'Double Fault';

    let pointWinner = '';
    let loggedServeType = '1st';

    if (isAce) {
      pointWinner = matchState.currentServer;
      loggedServeType = '1st';
    } else if (isDF) {
      pointWinner = matchState.currentServer === 'Ethan' ? opponentName : 'Ethan';
      loggedServeType = '2nd';
    }

    const newPoint = {
      point_id: generateUUID(),
      set_num: matchState.currentSetIndex,
      game_num: matchState.currentGameIndex,
      score_before_point: matchState.currentGameScore,
      server: matchState.currentServer,
      serve_type: loggedServeType,
      rally_length: '0-4',
      winner: pointWinner,
      ending_type: type,
      stroke: null,
      shot_pattern: null,
      winner_zone: null,
      winner_side: null,
      winner_construction: null,
      ue_reason: null,
      opportunity_given: null
    };

    onAddPoint(newPoint);
    resetPointBuilder();
  };

  // Start point play (1st or 2nd serve in)
  const handleServeIn = (type) => {
    setServeType(type);
    setInPlay(true);
  };

  // Select Level 1 (Winner / FE / UE)
  const handleLevel1 = (player, type) => {
    // Adjustment 1: Opponent UE logs point immediately
    if (player === 'Opponent' && type === 'Unforced Error') {
      submitPointDirect('Opponent', 'Unforced Error');
      return;
    }
    setLevel1({ player, type });
    setLevel2(null); // Reset subsequent levels
    setLevel3(null);
  };

  // Select Level 2 (Stroke)
  const handleLevel2 = (stroke) => {
    setLevel2(stroke);
    setLevel3(null); // Reset subsequent level
  };

  // Submit complete point with optional detailed analytics fields
  const submitPoint = (pattern, extraFields = {}) => {
    if (!serveType || !level1 || !level2) return;

    let pointWinner = '';
    const { player, type } = level1;

    if (type === 'Winner') {
      pointWinner = player === 'Ethan' ? 'Ethan' : opponentName;
    } else {
      pointWinner = player === 'Ethan' ? opponentName : 'Ethan';
    }

    const newPoint = {
      point_id: generateUUID(),
      set_num: matchState.currentSetIndex,
      game_num: matchState.currentGameIndex,
      score_before_point: matchState.currentGameScore,
      server: matchState.currentServer,
      serve_type: serveType,
      rally_length: rallyLength,
      winner: pointWinner,
      ending_type: type,
      stroke: level2,
      shot_pattern: pattern,
      winner_zone: null,
      winner_side: null,
      winner_construction: null,
      ue_reason: null,
      opportunity_given: null,
      ...extraFields
    };

    onAddPoint(newPoint);
    resetPointBuilder();
  };

  // Submit point directly without requiring level2/stroke or level3/pattern
  const submitPointDirect = (player, type, extraFields = {}) => {
    if (!serveType) return;

    let pointWinner = '';
    if (type === 'Winner') {
      pointWinner = player === 'Ethan' ? 'Ethan' : opponentName;
    } else {
      pointWinner = player === 'Ethan' ? opponentName : 'Ethan';
    }

    const newPoint = {
      point_id: generateUUID(),
      set_num: matchState.currentSetIndex,
      game_num: matchState.currentGameIndex,
      score_before_point: matchState.currentGameScore,
      server: matchState.currentServer,
      serve_type: serveType,
      rally_length: rallyLength,
      winner: pointWinner,
      ending_type: type,
      stroke: null,
      shot_pattern: null,
      winner_zone: null,
      winner_side: null,
      winner_construction: null,
      ue_reason: null,
      opportunity_given: null,
      ...extraFields
    };

    onAddPoint(newPoint);
    resetPointBuilder();
  };

  // Handle Level 3 (Pattern/Miss Location)
  const handleLevel3 = (pattern) => {
    setLevel3(pattern);

    // Determine if we need to proceed to further levels or if we can submit immediately
    const isEthanWinner = level1.player === 'Ethan' && level1.type === 'Winner';
    const isEthanUE = level1.player === 'Ethan' && level1.type === 'Unforced Error';
    const isEthanFE = level1.player === 'Ethan' && level1.type === 'Forced Error';
    const isOpponentWinner = level1.player === 'Opponent' && level1.type === 'Winner';

    const needsMoreLevels = isEthanWinner || isEthanUE || isEthanFE || isOpponentWinner;

    if (!needsMoreLevels) {
      submitPoint(pattern);
    }
  };

  // Derived helper booleans for advanced sub-flows
  const isEthanWinner = level1?.player === 'Ethan' && level1?.type === 'Winner';
  const isEthanUE = level1?.player === 'Ethan' && level1?.type === 'Unforced Error';
  const isEthanFE = level1?.player === 'Ethan' && level1?.type === 'Forced Error';
  const isOpponentWinner = level1?.player === 'Opponent' && level1?.type === 'Winner';
  const isOpponentOpportunity = isEthanFE || isOpponentWinner;
  const showSubFlow = !!level3 || isOpponentOpportunity;

  // Render point logging controls
  return (
    <div className="view-container animate-fade-in" style={{ padding: '12px', gap: '0px' }}>
      
      {/* ScoreBoard at Top */}
      <ScoreBoard 
        matchState={matchState} 
        opponentName={opponentName} 
        onUndo={() => {
          onUndo();
          resetPointBuilder();
        }} 
        canUndo={match.points.length > 0 || !!match.retirement} 
      />

      {/* Retirement Button Row */}
      {!matchState.isCompleted && (
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '12px' }}>
          <button
            type="button"
            onClick={() => setShowRetireModal(true)}
            className="tappable"
            style={{
              background: 'rgba(255, 71, 126, 0.1)',
              border: '1px solid rgba(255, 71, 126, 0.3)',
              borderRadius: '6px',
              padding: '6px 12px',
              color: 'var(--color-error)',
              cursor: 'pointer',
              fontSize: '0.8rem',
              fontFamily: 'var(--font-display)',
              fontWeight: '600'
            }}
          >
            End Match (Retire)
          </button>
        </div>
      )}

      {matchState.isCompleted ? (
        /* Match Completed Screen */
        <div className="glass-card animate-slide-up" style={{ textAlign: 'center', padding: '32px 20px', flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', gap: '20px' }}>
          <div style={{
            width: '64px',
            height: '64px',
            borderRadius: '50%',
            backgroundColor: 'rgba(0, 245, 212, 0.1)',
            border: '2px solid var(--color-secondary)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}>
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="var(--color-secondary)" strokeWidth="2.5">
              <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
              <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
              <path d="M4 22h16" />
              <path d="M10 14.66V17c0 .55-.45 1-1 1H4v2h16v-2h-5c-.55 0-1-.45-1-1v-2.34" />
              <path d="M12 2a7 7 0 0 1 7 7c0 2.3-1.2 4.3-3 5.3v-1.6c1.1-.7 1.8-2 1.8-3.7a5.8 5.8 0 0 0-11.6 0c0 1.7.7 3 1.8 3.7v1.6C6.2 13.3 5 11.3 5 9a7 7 0 0 1 7-7z" />
            </svg>
          </div>
          
          <div>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.5rem', marginBottom: '8px' }}>
              Match Finished!
            </h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '1rem' }}>
              Winner: <strong style={{ color: 'var(--color-primary)' }}>{matchState.winner}</strong>
            </p>
          </div>

          <button
            type="button"
            className="btn-primary tappable"
            style={{ width: '100%', padding: '16px' }}
            onClick={onShowAnalytics}
          >
            View Post-Match Analytics
          </button>
        </div>
      ) : (
        /* Live Tracking Scoring Machine */
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', flex: 1 }}>
          
          {/* Middle Section: Serve & Rally Status */}
          <div className="glass-card" style={{ padding: '16px', margin: '0' }}>
            {!inPlay ? (
              /* State A: Serve Pre-point buttons */
              <div>
                <h3 style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '10px', fontFamily: 'var(--font-display)', letterSpacing: '0.05em' }}>
                  SERVE OUTCOME
                </h3>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <button
                    type="button"
                    className="btn-secondary tappable"
                    style={{ padding: '14px 10px', fontSize: '0.9rem', fontWeight: '700' }}
                    onClick={() => handleServeIn('1st')}
                  >
                    1st Serve In
                  </button>
                  <button
                    type="button"
                    className="btn-secondary tappable"
                    style={{ padding: '14px 10px', fontSize: '0.9rem', fontWeight: '700' }}
                    onClick={() => handleServeIn('2nd')}
                  >
                    2nd Serve In
                  </button>
                  <button
                    type="button"
                    className="btn-secondary tappable"
                    style={{ 
                      padding: '14px 10px', 
                      fontSize: '0.9rem', 
                      fontWeight: '700',
                      border: '1px solid var(--color-primary)',
                      color: 'var(--color-primary)'
                    }}
                    onClick={() => handleImmediatePoint('Ace')}
                  >
                    Ace 🎾
                  </button>
                  <button
                    type="button"
                    className="btn-secondary tappable"
                    style={{ 
                      padding: '14px 10px', 
                      fontSize: '0.9rem', 
                      fontWeight: '700',
                      border: '1px solid var(--color-error)',
                      color: 'var(--color-error)'
                    }}
                    onClick={() => handleImmediatePoint('Double Fault')}
                  >
                    Double Fault ❌
                  </button>
                </div>
              </div>
            ) : (
              /* State B: Serve selected, select Rally length */
              <div className="animate-fade-in">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                  <h3 style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontFamily: 'var(--font-display)', letterSpacing: '0.05em' }}>
                    RALLY LENGTH
                  </h3>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span style={{
                      fontSize: '0.8rem',
                      background: 'rgba(212, 252, 52, 0.1)',
                      color: 'var(--color-primary)',
                      padding: '2px 8px',
                      borderRadius: '4px',
                      fontWeight: '700'
                    }}>
                      {serveType === '1st' ? '1st Serve In' : '2nd Serve In'}
                    </span>
                    <button
                      type="button"
                      onClick={resetPointBuilder}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        color: 'var(--color-error)',
                        fontSize: '1rem',
                        cursor: 'pointer',
                        padding: '4px'
                      }}
                      title="Cancel Point Setup"
                    >
                      ✕
                    </button>
                  </div>
                </div>

                <div className="segmented-container">
                  {['0-4', '5-8', '9+'].map(val => (
                    <button
                      key={val}
                      type="button"
                      className={`segmented-btn ${rallyLength === val ? 'active' : ''}`}
                      onClick={() => setRallyLength(val)}
                    >
                      {val} Shots
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Bottom Section: Point Termination Action Board */}
          <div className="glass-card" style={{ 
            padding: '16px', 
            margin: '0', 
            flex: 1, 
            display: 'flex', 
            flexDirection: 'column',
            justifyContent: 'flex-start',
            position: 'relative',
            opacity: inPlay ? 1 : 0.4,
            pointerEvents: inPlay ? 'auto' : 'none',
            transition: 'opacity 0.2s ease'
          }}>
            {!inPlay && (
              <div style={{
                position: 'absolute',
                top: 0, left: 0, right: 0, bottom: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: 'rgba(11, 13, 15, 0.4)',
                borderRadius: 'var(--border-radius-md)',
                color: 'var(--text-secondary)',
                fontWeight: '600',
                fontSize: '0.9rem',
                zIndex: 2,
                fontFamily: 'var(--font-display)'
              }}>
                Select Serve Outcome to Start Point...
              </div>
            )}

            {showSubFlow ? (
              /* Sub-flows for Level 4 & 5 or Opponent Opportunity given */
              <div className="animate-fade-in" style={{ width: '100%' }}>
                {/* Breadcrumb Summary */}
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  background: 'rgba(255, 255, 255, 0.04)',
                  padding: '8px 12px',
                  borderRadius: '6px',
                  border: '1px solid var(--card-border)',
                  marginBottom: '14px'
                }}>
                  <span style={{ fontSize: '0.85rem', fontWeight: '600', color: 'var(--color-secondary)' }}>
                    {isOpponentOpportunity ? (
                      `${level1.player === 'Ethan' ? 'Ethan' : opponentName} ${level1.type === 'Forced Error' ? 'FE' : 'Winner'}`
                    ) : (
                      `${level1.player} ${level1.type === 'Forced Error' ? 'FE' : level1.type === 'Unforced Error' ? 'UE' : 'Winner'} • ${level2} • ${level3}`
                    )}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      if (isOpponentOpportunity) {
                        setLevel1(null);
                      } else {
                        setLevel3(null);
                        setWinnerZone(null);
                        setWinnerSide(null);
                      }
                    }}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      color: 'var(--color-error)',
                      fontWeight: 'bold',
                      fontSize: '0.8rem',
                      cursor: 'pointer'
                    }}
                  >
                    Change
                  </button>
                </div>

                {isEthanWinner && level3 && (
                  <div className="animate-slide-up">
                    {/* Position Selector */}
                    <div style={{ marginBottom: '14px' }}>
                      <h3 style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '8px', fontFamily: 'var(--font-display)', letterSpacing: '0.05em' }}>
                        HIT POSITION ZONE
                      </h3>
                      <div className="segmented-container">
                        {['Green', 'Yellow', 'Red'].map(zone => (
                          <button
                            key={zone}
                            type="button"
                            className={`segmented-btn ${winnerZone === zone ? 'active' : ''}`}
                            onClick={() => setWinnerZone(zone)}
                          >
                            {zone} {zone === 'Green' ? '(Attack)' : zone === 'Yellow' ? '(Neutral)' : '(Defense)'}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div style={{ marginBottom: '16px' }}>
                      <h3 style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '8px', fontFamily: 'var(--font-display)', letterSpacing: '0.05em' }}>
                        HIT POSITION SIDE
                      </h3>
                      <div className="segmented-container">
                        {['Deuce', 'Ad'].map(side => (
                          <button
                            key={side}
                            type="button"
                            className={`segmented-btn ${winnerSide === side ? 'active' : ''}`}
                            onClick={() => setWinnerSide(side)}
                          >
                            {side} Side
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Construction Pattern - Visible when position is selected */}
                    {winnerZone && winnerSide && (
                      <div className="animate-slide-up" style={{ borderTop: '1px solid var(--card-border)', paddingTop: '12px' }}>
                        <h3 style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '8px', fontFamily: 'var(--font-display)', letterSpacing: '0.05em' }}>
                          WINNER CONSTRUCTION
                        </h3>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                          {[
                            'Change Direction',
                            'Force Run',
                            'Attack BH Weakness',
                            'Inside-Out FH',
                            'Inside-In FH',
                            'Inside-Out to Inside-In',
                            'Serve +1',
                            'Net Rush/Volley',
                            'Overhead Smash',
                            'Other'
                          ].map(opt => (
                            <button
                              key={opt}
                              type="button"
                              className="tappable"
                              style={{
                                background: 'rgba(0, 245, 212, 0.08)',
                                color: 'var(--color-secondary)',
                                border: '1px solid rgba(0, 245, 212, 0.3)',
                                borderRadius: '6px',
                                padding: '10px 4px',
                                fontSize: '0.8rem',
                                fontWeight: '700',
                                cursor: 'pointer'
                              }}
                              onClick={() => submitPoint(level3, {
                                winner_zone: winnerZone,
                                winner_side: winnerSide,
                                winner_construction: opt
                              })}
                            >
                              {opt}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {isEthanUE && level3 && (
                  <div className="animate-slide-up">
                    <h3 style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '8px', fontFamily: 'var(--font-display)', letterSpacing: '0.05em' }}>
                      UNFORCED ERROR REASON
                    </h3>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                      {[
                        'Aggressive Miss',
                        'Wrong Shot Choice',
                        'Footwork/Off-balance',
                        'Rhythm/Timing',
                        'Decelerated swing',
                        'Lack of margin',
                        'Tactical impatience'
                      ].map(opt => (
                        <button
                          key={opt}
                          type="button"
                          className="tappable"
                          style={{
                            background: 'rgba(255, 71, 126, 0.08)',
                            color: 'var(--color-error)',
                            border: '1px solid rgba(255, 71, 126, 0.3)',
                            borderRadius: '6px',
                            padding: '12px 6px',
                            fontSize: '0.8rem',
                            fontWeight: '700',
                            cursor: 'pointer'
                          }}
                          onClick={() => submitPoint(level3, { ue_reason: opt })}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {isOpponentOpportunity && (
                  <div className="animate-slide-up">
                    <h3 style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '8px', fontFamily: 'var(--font-display)', letterSpacing: '0.05em' }}>
                      OPPORTUNITY GIVEN BY ETHAN
                    </h3>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                      {[
                        'Short Ball on Run',
                        'Short Ball from BH',
                        'Unforced Short Ball',
                        'Weak 2nd Serve',
                        'Poor Net Approach',
                        'Failed Drop Shot',
                        'Passive Defending',
                        'Incorrect Position',
                        'Floating Return'
                      ].map(opt => (
                        <button
                          key={opt}
                          type="button"
                          className="tappable"
                          style={{
                            background: 'rgba(255, 71, 126, 0.08)',
                            color: 'var(--color-error)',
                            border: '1px solid rgba(255, 71, 126, 0.3)',
                            borderRadius: '6px',
                            padding: '12px 6px',
                            fontSize: '0.8rem',
                            fontWeight: '700',
                            cursor: 'pointer'
                          }}
                          onClick={() => submitPointDirect(level1.player, level1.type, { opportunity_given: opt })}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

              </div>
            ) : (
              /* Original Level 1, 2, 3 selections */
              <>
                {/* Level 1: Who & How */}
                <div style={{ marginBottom: '14px', width: '100%' }}>
                  <h3 style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '8px', fontFamily: 'var(--font-display)', letterSpacing: '0.05em' }}>
                    POINT TERMINATION
                  </h3>
                  
                  {/* Row 1: Ethan */}
                  <div style={{ display: 'grid', gridTemplateColumns: '70px 1fr 1fr 1fr', gap: '8px', alignItems: 'center', marginBottom: '8px' }}>
                    <span style={{ fontSize: '0.9rem', fontWeight: '700' }}>Ethan</span>
                    {['Winner', 'Forced Error', 'Unforced Error'].map(type => {
                      const isActive = level1?.player === 'Ethan' && level1?.type === type;
                      const label = type === 'Forced Error' ? 'FE' : type === 'Unforced Error' ? 'UE' : 'Winner';
                      return (
                        <button
                          key={`ethan-${type}`}
                          type="button"
                          className="tappable"
                          style={{
                            background: isActive ? 'var(--color-primary)' : 'rgba(255, 255, 255, 0.04)',
                            color: isActive ? 'var(--bg-dark)' : 'var(--text-primary)',
                            border: isActive ? '1px solid var(--color-primary)' : '1px solid var(--card-border)',
                            borderRadius: '6px',
                            padding: '10px 0',
                            fontSize: '0.85rem',
                            fontWeight: '700',
                            cursor: 'pointer'
                          }}
                          onClick={() => handleLevel1('Ethan', type)}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>

                  {/* Row 2: Opponent */}
                  <div style={{ display: 'grid', gridTemplateColumns: '70px 1fr 1fr 1fr', gap: '8px', alignItems: 'center' }}>
                    <span style={{ 
                      fontSize: '0.9rem', 
                      fontWeight: '700',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap'
                    }}>
                      {opponentName}
                    </span>
                    {['Winner', 'Forced Error', 'Unforced Error'].map(type => {
                      const isActive = level1?.player === 'Opponent' && level1?.type === type;
                      const label = type === 'Forced Error' ? 'FE' : type === 'Unforced Error' ? 'UE' : 'Winner';
                      return (
                        <button
                          key={`opp-${type}`}
                          type="button"
                          className="tappable"
                          style={{
                            background: isActive ? 'var(--color-primary)' : 'rgba(255, 255, 255, 0.04)',
                            color: isActive ? 'var(--bg-dark)' : 'var(--text-primary)',
                            border: isActive ? '1px solid var(--color-primary)' : '1px solid var(--card-border)',
                            borderRadius: '6px',
                            padding: '10px 0',
                            fontSize: '0.85rem',
                            fontWeight: '700',
                            cursor: 'pointer'
                          }}
                          onClick={() => handleLevel1('Opponent', type)}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Level 2: Stroke Selector */}
                {level1 && !isOpponentOpportunity && (
                  <div className="animate-slide-up" style={{ marginBottom: '14px', borderTop: '1px solid var(--card-border)', paddingTop: '12px', width: '100%' }}>
                    <h3 style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '8px', fontFamily: 'var(--font-display)', letterSpacing: '0.05em' }}>
                      STROKE TYPE
                    </h3>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '8px' }}>
                      {['Forehand', 'Backhand', 'Volley', 'Overhead'].map(stroke => {
                        const isActive = level2 === stroke;
                        return (
                          <button
                            key={stroke}
                            type="button"
                            className="tappable"
                            style={{
                              background: isActive ? 'var(--color-secondary)' : 'rgba(255, 255, 255, 0.04)',
                              color: isActive ? 'var(--bg-dark)' : 'var(--text-primary)',
                              border: isActive ? '1px solid var(--color-secondary)' : '1px solid var(--card-border)',
                              borderRadius: '6px',
                              padding: '10px 0',
                              fontSize: '0.85rem',
                              fontWeight: '700',
                              cursor: 'pointer'
                            }}
                            onClick={() => handleLevel2(stroke)}
                          >
                            {stroke}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Level 3: Shot Pattern or Miss */}
                {level1 && level2 && !isOpponentOpportunity && (
                  <div className="animate-slide-up" style={{ borderTop: '1px solid var(--card-border)', paddingTop: '12px', width: '100%' }}>
                    <h3 style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '8px', fontFamily: 'var(--font-display)', letterSpacing: '0.05em' }}>
                      {level1.type === 'Winner' ? 'WINNER PATTERN' : 'ERROR LOCATION'}
                    </h3>
                    
                    {level1.type === 'Winner' ? (
                      /* Winner options */
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '8px' }}>
                        {[['DTL', 'Down the line'], ['Crosscourt', 'Crosscourt'], ['Drop shot', 'Drop shot'], ['Lob', 'Lob']].map(([code, display]) => (
                          <button
                            key={code}
                            type="button"
                            className="tappable"
                            style={{
                              background: 'rgba(0, 245, 212, 0.08)',
                              color: 'var(--color-secondary)',
                              border: '1px solid rgba(0, 245, 212, 0.3)',
                              borderRadius: '6px',
                              padding: '12px 0',
                              fontSize: '0.85rem',
                              fontWeight: '700',
                              cursor: 'pointer'
                            }}
                            onClick={() => handleLevel3(display)}
                          >
                            {code}
                          </button>
                        ))}
                      </div>
                    ) : (
                      /* Error options (FE / UE) */
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
                        {[['Net', 'Net'], ['Out Deep', 'Out Deep'], ['Out Wide', 'Out Wide']].map(([code, display]) => (
                          <button
                            key={code}
                            type="button"
                            className="tappable"
                            style={{
                              background: 'rgba(255, 71, 126, 0.08)',
                              color: 'var(--color-error)',
                              border: '1px solid rgba(255, 71, 126, 0.3)',
                              borderRadius: '6px',
                              padding: '12px 0',
                              fontSize: '0.85rem',
                              fontWeight: '700',
                              cursor: 'pointer'
                            }}
                            onClick={() => handleLevel3(display)}
                          >
                            {code}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {/* Retirement Confirmation Modal */}
      {showRetireModal && (
        <div style={{
          position: 'fixed',
          top: 0, left: 0, right: 0, bottom: 0,
          backgroundColor: 'rgba(11, 13, 15, 0.95)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9998,
          padding: '24px'
        }}>
          <div className="glass-card animate-slide-up" style={{ width: '100%', maxWidth: '360px', padding: '24px', textAlign: 'center' }}>
            <div style={{
              width: '56px',
              height: '56px',
              borderRadius: '50%',
              backgroundColor: 'rgba(255, 71, 126, 0.1)',
              border: '2px solid var(--color-error)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 16px auto'
            }}>
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="var(--color-error)" strokeWidth="2.5">
                <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                <line x1="9" y1="9" x2="15" y2="15" />
                <line x1="15" y1="9" x2="9" y2="15" />
              </svg>
            </div>
            
            <h2 style={{ fontSize: '1.3rem', fontFamily: 'var(--font-display)', marginBottom: '8px' }}>
              End Match via Retirement
            </h2>
            
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '20px' }}>
              Please select the player who is retiring. This will immediately end the match.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <button
                type="button"
                className="btn-danger tappable"
                onClick={() => {
                  onRetire('Ethan');
                  setShowRetireModal(false);
                }}
              >
                Ethan Retires (Opponent wins)
              </button>
              
              <button
                type="button"
                className="btn-danger tappable"
                onClick={() => {
                  onRetire(opponentName);
                  setShowRetireModal(false);
                }}
              >
                {opponentName} Retires (Ethan wins)
              </button>
              
              <button
                type="button"
                className="btn-secondary tappable"
                onClick={() => setShowRetireModal(false)}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
