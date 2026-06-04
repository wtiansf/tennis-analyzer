import React from 'react';

// Custom SVG Donut Component for professional analytics look
function SvgDonut({ percentage, label, sublabel, color = 'var(--color-primary)' }) {
  const radius = 36;
  const strokeWidth = 8;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (percentage / 100) * circumference;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
      <div style={{ position: 'relative', width: '90px', height: '90px' }}>
        <svg width="90" height="90" viewBox="0 0 90 90" style={{ transform: 'rotate(-90deg)' }}>
          {/* Background circle */}
          <circle
            cx="45"
            cy="45"
            r={radius}
            fill="transparent"
            stroke="rgba(255, 255, 255, 0.05)"
            strokeWidth={strokeWidth}
          />
          {/* Foreground progress circle */}
          <circle
            cx="45"
            cy="45"
            r={radius}
            fill="transparent"
            stroke={color}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            style={{ transition: 'stroke-dashoffset 0.5s ease-in-out' }}
          />
        </svg>
        <div style={{
          position: 'absolute',
          top: 0, left: 0, right: 0, bottom: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center'
        }}>
          <span style={{ fontSize: '1.25rem', fontWeight: '800', fontFamily: 'var(--font-display)' }}>
            {Math.round(percentage)}%
          </span>
        </div>
      </div>
      <div style={{ textAlign: 'center' }}>
        <div style={{ fontSize: '0.85rem', fontWeight: '700', fontFamily: 'var(--font-display)' }}>{label}</div>
        <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>{sublabel}</div>
      </div>
    </div>
  );
}

// Custom Horizontal Split Bar Component
function SplitBar({ leftVal, rightVal, leftLabel, rightLabel, leftColor = 'var(--color-secondary)', rightColor = 'var(--color-error)' }) {
  const total = leftVal + rightVal;
  const leftPct = total > 0 ? (leftVal / total) * 100 : 50;
  const rightPct = total > 0 ? (rightVal / total) * 100 : 50;

  return (
    <div style={{ marginBottom: '16px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', fontWeight: '600', marginBottom: '6px', fontFamily: 'var(--font-display)' }}>
        <span>{leftLabel}: {leftVal} ({Math.round(leftPct)}%)</span>
        <span>{rightLabel}: {rightVal} ({Math.round(rightPct)}%)</span>
      </div>
      <div style={{
        height: '12px',
        width: '100%',
        borderRadius: '6px',
        overflow: 'hidden',
        display: 'flex',
        background: 'rgba(255, 255, 255, 0.05)'
      }}>
        {total > 0 ? (
          <>
            <div style={{ width: `${leftPct}%`, background: leftColor, transition: 'width 0.3s ease' }} />
            <div style={{ width: `${rightPct}%`, background: rightColor, transition: 'width 0.3s ease' }} />
          </>
        ) : (
          <div style={{ width: '100%', background: 'rgba(255, 255, 255, 0.08)' }} />
        )}
      </div>
    </div>
  );
}

export default function Analytics({ match, matchState, onExport, onStartNew, onResumeMatch }) {
  const points = match.points;
  const opponentName = match.opponent.name;

  // --- MACRO STATS CALCULATIONS ---
  // Ethan serving points
  const ethanServePoints = points.filter(p => p.server === 'Ethan');
  const totalEthanServes = ethanServePoints.length;
  
  // 1st serves in (played on 1st serve)
  const ethan1stServesIn = ethanServePoints.filter(p => p.serve_type === '1st').length;
  const serve1stPct = totalEthanServes > 0 ? (ethan1stServesIn / totalEthanServes) * 100 : 0;

  // 1st serve win rate
  const ethan1stServesWon = ethanServePoints.filter(p => p.serve_type === '1st' && p.winner === 'Ethan').length;
  const winOn1stServePct = ethan1stServesIn > 0 ? (ethan1stServesWon / ethan1stServesIn) * 100 : 0;

  // 2nd serves win rate
  const ethan2ndServesPlayed = ethanServePoints.filter(p => p.serve_type === '2nd').length;
  const ethan2ndServesWon = ethanServePoints.filter(p => p.serve_type === '2nd' && p.winner === 'Ethan').length;
  const winOn2ndServePct = ethan2ndServesPlayed > 0 ? (ethan2ndServesWon / ethan2ndServesPlayed) * 100 : 0;

  // Break points won (when Ethan receives and has break point opportunity)
  const BP_SCORES_RECEIVER_WIN = ['40-0', '40-15', '40-30', 'Ad-Out'];
  const ethanBreakPointOpportunities = points.filter(p => 
    p.server !== 'Ethan' && BP_SCORES_RECEIVER_WIN.includes(p.score_before_point)
  );
  const ethanBreakPointsWon = ethanBreakPointOpportunities.filter(p => p.winner === 'Ethan').length;

  // Break points saved (when Ethan serves and faces break point)
  const BP_SCORES_SERVER_LOSE = ['0-40', '15-40', '30-40', 'Ad-Out'];
  const ethanBreakPointsFaced = points.filter(p => 
    p.server === 'Ethan' && BP_SCORES_SERVER_LOSE.includes(p.score_before_point)
  );
  const ethanBreakPointsSaved = ethanBreakPointsFaced.filter(p => p.winner === 'Ethan').length;

  // --- AGGRESSIVE MARGIN ---
  // (Winners + Opponent Forced Errors) - Ethan Unforced Errors
  const ethanWinners = points.filter(p => p.winner === 'Ethan' && (p.ending_type === 'Winner' || p.ending_type === 'Ace')).length;
  const oppForcedErrors = points.filter(p => p.winner === 'Ethan' && p.ending_type === 'Forced Error').length;
  const ethanUnforcedErrors = points.filter(p => p.winner !== 'Ethan' && (p.ending_type === 'Unforced Error' || p.ending_type === 'Double Fault')).length;
  const aggressiveMargin = (ethanWinners + oppForcedErrors) - ethanUnforcedErrors;

  // --- RALLY LENGTH IMPACT ---
  const rallyStats = ['0-4', '5-8', '9+'].map(len => {
    const played = points.filter(p => p.rally_length === len).length;
    const won = points.filter(p => p.rally_length === len && p.winner === 'Ethan').length;
    const lost = played - won;
    const winRate = played > 0 ? (won / played) * 100 : 0;
    return { len, played, won, lost, winRate };
  });

  // --- ERROR BREAKDOWN (Ethan only) ---
  const ethanForehandUEs = points.filter(p => p.winner !== 'Ethan' && p.ending_type === 'Unforced Error' && p.stroke === 'Forehand').length;
  const ethanBackhandUEs = points.filter(p => p.winner !== 'Ethan' && p.ending_type === 'Unforced Error' && p.stroke === 'Backhand').length;

  const ethanNetErrors = points.filter(p => p.winner !== 'Ethan' && ['Unforced Error', 'Forced Error'].includes(p.ending_type) && p.shot_pattern === 'Net').length;
  const ethanOutErrors = points.filter(p => p.winner !== 'Ethan' && ['Unforced Error', 'Forced Error'].includes(p.ending_type) && ['Out Deep', 'Out Wide'].includes(p.shot_pattern)).length;

  // --- CLUTCH FACTOR ---
  // Win % on key scores: Deuce, 40-30, 30-40, Ad
  const isClutchScore = (score) => {
    if (!score) return false;
    return score.includes('Deuce') || score.includes('40-30') || score.includes('30-40') || score.includes('Ad');
  };
  const clutchPoints = points.filter(p => isClutchScore(p.score_before_point));
  const clutchWon = clutchPoints.filter(p => p.winner === 'Ethan').length;
  const clutchWinPct = clutchPoints.length > 0 ? (clutchWon / clutchPoints.length) * 100 : 0;

  // --- NEW DETAILED ANALYTICS ---
  // Winner positions
  const ethanGreenWinners = points.filter(p => p.winner === 'Ethan' && p.winner_zone === 'Green').length;
  const ethanYellowWinners = points.filter(p => p.winner === 'Ethan' && p.winner_zone === 'Yellow').length;
  const ethanRedWinners = points.filter(p => p.winner === 'Ethan' && p.winner_zone === 'Red').length;
  const ethanDeuceWinners = points.filter(p => p.winner === 'Ethan' && p.winner_side === 'Deuce').length;
  const ethanAdWinners = points.filter(p => p.winner === 'Ethan' && p.winner_side === 'Ad').length;

  // Winner constructions
  const constructionCounts = {};
  points.forEach(p => {
    if (p.winner === 'Ethan' && p.winner_construction) {
      constructionCounts[p.winner_construction] = (constructionCounts[p.winner_construction] || 0) + 1;
    }
  });
  const sortedConstructions = Object.entries(constructionCounts)
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);

  // UE Reasons
  const ueReasonCounts = {};
  points.forEach(p => {
    if (p.winner !== 'Ethan' && p.ue_reason) {
      ueReasonCounts[p.ue_reason] = (ueReasonCounts[p.ue_reason] || 0) + 1;
    }
  });
  const sortedUeReasons = Object.entries(ueReasonCounts)
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);

  // Opportunities Given (Forced Error or Opponent Winner)
  const oppGivenCounts = {};
  points.forEach(p => {
    if (p.opportunity_given) {
      oppGivenCounts[p.opportunity_given] = (oppGivenCounts[p.opportunity_given] || 0) + 1;
    }
  });
  const sortedOppGiven = Object.entries(oppGivenCounts)
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);

  return (
    <div className="view-container animate-slide-up" style={{ padding: '16px' }}>
      
      {/* Top Header & Actions */}
      <header style={{ marginBottom: '16px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h1 style={{ fontSize: '1.5rem', fontWeight: '800', fontFamily: 'var(--font-display)' }}>
            Match <span className="text-gradient">Analytics</span>
          </h1>
          
          {!matchState.isCompleted && (
            <button
              type="button"
              className="btn-secondary tappable"
              style={{ width: 'auto', padding: '6px 12px', fontSize: '0.85rem' }}
              onClick={onResumeMatch}
            >
              Resume Match
            </button>
          )}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
          <button
            type="button"
            className="btn-primary tappable"
            style={{ padding: '12px 10px', fontSize: '0.9rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
            onClick={onExport}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8M16 6l-4-4-4 4M12 2v13" />
            </svg>
            Export JSON
          </button>
          
          <button
            type="button"
            className="btn-danger tappable"
            style={{ padding: '12px 10px', fontSize: '0.9rem' }}
            onClick={onStartNew}
          >
            New Match
          </button>
        </div>
      </header>

      {/* Match Overview Summary Card */}
      <div className="glass-card" style={{ padding: '14px', marginBottom: '12px', background: 'rgba(212, 252, 52, 0.04)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontFamily: 'var(--font-display)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              MATCHUP
            </div>
            <div style={{ fontSize: '1.1rem', fontWeight: '800' }}>
              Ethan vs {opponentName}
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontFamily: 'var(--font-display)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              SCORE
            </div>
            <div style={{ fontSize: '1.1rem', fontWeight: '800', color: 'var(--color-primary)' }}>
              {matchState.setScores.map((set, idx) => (
                <span key={idx} style={{ marginLeft: '4px' }}>
                  {set.ethan}-{set.opponent}
                </span>
              ))}
              {(matchState.isRetired || !matchState.isCompleted) && (
                <span style={{ marginLeft: '4px', opacity: 0.8 }}>
                  ({matchState.currentSetGames.ethan}-{matchState.currentSetGames.opponent}){matchState.isRetired ? ' (Ret.)' : ''}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {points.length === 0 ? (
        /* Empty State */
        <div className="glass-card" style={{ padding: '40px 20px', textAlign: 'center', color: 'var(--text-secondary)' }}>
          No points logged yet. Analytics will populate once the match begins.
        </div>
      ) : (
        /* Analytics Grid */
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          
          {/* Card 1: Serve Statistics */}
          <div className="glass-card">
            <h2 style={{ fontSize: '1rem', color: 'var(--color-secondary)', marginBottom: '16px', borderBottom: '1px solid var(--card-border)', paddingBottom: '6px' }}>
              Serve Performance
            </h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
              <SvgDonut 
                percentage={serve1stPct} 
                label="1st Serve In" 
                sublabel={`${ethan1stServesIn}/${totalEthanServes}`}
              />
              <SvgDonut 
                percentage={winOn1stServePct} 
                label="1st Serve Win" 
                sublabel={`${ethan1stServesWon}/${ethan1stServesIn}`}
                color="var(--color-secondary)"
              />
              <SvgDonut 
                percentage={winOn2ndServePct} 
                label="2nd Serve Win" 
                sublabel={`${ethan2ndServesWon}/${ethan2ndServesPlayed}`}
                color="var(--color-accent)"
              />
            </div>
          </div>

          {/* Card 2: Key Indicators (Aggressive Margin & Clutch) */}
          <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '12px' }}>
            <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', textAlign: 'center', padding: '16px 12px' }}>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: '600', textTransform: 'uppercase', marginBottom: '8px', fontFamily: 'var(--font-display)' }}>
                Aggressive Margin
              </div>
              <div style={{ 
                fontSize: '2.2rem', 
                fontWeight: '800', 
                color: aggressiveMargin >= 0 ? 'var(--color-secondary)' : 'var(--color-error)',
                fontFamily: 'var(--font-display)',
                lineHeight: '1'
              }}>
                {aggressiveMargin >= 0 ? `+${aggressiveMargin}` : aggressiveMargin}
              </div>
              <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '6px' }}>
                (W + Opp FE) - Ethan UE
              </div>
            </div>

            <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', textAlign: 'center', padding: '16px 12px' }}>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: '600', textTransform: 'uppercase', marginBottom: '8px', fontFamily: 'var(--font-display)' }}>
                Clutch Factor
              </div>
              <div style={{ 
                fontSize: '2.2rem', 
                fontWeight: '800', 
                color: clutchWinPct >= 50 ? 'var(--color-primary)' : 'var(--text-primary)',
                fontFamily: 'var(--font-display)',
                lineHeight: '1'
              }}>
                {Math.round(clutchWinPct)}%
              </div>
              <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '6px' }}>
                {clutchWon}/{clutchPoints.length} Key Points
              </div>
            </div>
          </div>

          {/* Card 3: Break Points */}
          <div className="glass-card" style={{ padding: '16px' }}>
            <h2 style={{ fontSize: '1rem', color: 'var(--color-secondary)', marginBottom: '12px', borderBottom: '1px solid var(--card-border)', paddingBottom: '6px' }}>
              Break Point Conversions
            </h2>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', textAlign: 'center' }}>
              <div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>Break Points Won</div>
                <div style={{ fontSize: '1.25rem', fontWeight: '800', color: 'var(--color-secondary)' }}>
                  {ethanBreakPointsWon} / {ethanBreakPointOpportunities.length}
                </div>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                  {ethanBreakPointOpportunities.length > 0 ? `${Math.round((ethanBreakPointsWon / ethanBreakPointOpportunities.length) * 100)}%` : '0%'}
                </div>
              </div>
              
              <div style={{ borderLeft: '1px solid var(--card-border)' }}>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>Break Points Saved</div>
                <div style={{ fontSize: '1.25rem', fontWeight: '800', color: 'var(--color-primary)' }}>
                  {ethanBreakPointsSaved} / {ethanBreakPointsFaced.length}
                </div>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                  {ethanBreakPointsFaced.length > 0 ? `${Math.round((ethanBreakPointsSaved / ethanBreakPointsFaced.length) * 100)}%` : '0%'}
                </div>
              </div>
            </div>
          </div>

          {/* Card 4: Rally Length Impact */}
          <div className="glass-card">
            <h2 style={{ fontSize: '1rem', color: 'var(--color-secondary)', marginBottom: '14px', borderBottom: '1px solid var(--card-border)', paddingBottom: '6px' }}>
              Rally Win Rates
            </h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {rallyStats.map(({ len, played, won, lost, winRate }) => (
                <div key={len} style={{ display: 'grid', gridTemplateColumns: '80px 1fr 50px', gap: '10px', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.85rem', fontWeight: '600' }}>{len} shots</span>
                  <div style={{ height: '8px', background: 'rgba(255, 255, 255, 0.05)', borderRadius: '4px', overflow: 'hidden', position: 'relative' }}>
                    <div style={{
                      height: '100%',
                      width: `${winRate}%`,
                      background: 'linear-gradient(90deg, var(--color-accent) 0%, var(--color-secondary) 100%)',
                      borderRadius: '4px'
                    }} />
                  </div>
                  <span style={{ fontSize: '0.85rem', fontWeight: '700', textAlign: 'right', color: winRate >= 50 ? 'var(--color-secondary)' : 'var(--text-primary)' }}>
                    {Math.round(winRate)}%
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Card 5: Error Breakdown (Ethan) */}
          <div className="glass-card">
            <h2 style={{ fontSize: '1rem', color: 'var(--color-secondary)', marginBottom: '14px', borderBottom: '1px solid var(--card-border)', paddingBottom: '6px' }}>
              Ethan's Error Breakdown
            </h2>
            
            <SplitBar 
              leftVal={ethanForehandUEs} 
              rightVal={ethanBackhandUEs} 
              leftLabel="Forehand UEs" 
              rightLabel="Backhand UEs"
              leftColor="var(--color-accent)"
              rightColor="var(--color-error)"
            />

            <SplitBar 
              leftVal={ethanNetErrors} 
              rightVal={ethanOutErrors} 
              leftLabel="Net Hits" 
              rightLabel="Outs (Deep/Wide)"
              leftColor="var(--color-secondary)"
              rightColor="var(--color-primary)"
            />
          </div>

          {/* Card 6: Winner Profiles (Zones & Patterns) */}
          <div className="glass-card animate-slide-up">
            <h2 style={{ fontSize: '1rem', color: 'var(--color-secondary)', marginBottom: '14px', borderBottom: '1px solid var(--card-border)', paddingBottom: '6px' }}>
              Ethan's Winner Profile
            </h2>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.1fr', gap: '12px', marginBottom: '16px' }}>
              {/* Hit Positions */}
              <div style={{ background: 'rgba(255, 255, 255, 0.02)', padding: '10px 8px', borderRadius: '8px', border: '1px solid var(--card-border)' }}>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: 'bold', marginBottom: '6px', textAlign: 'center' }}>BY ZONE</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '0.75rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Green:</span> <strong>{ethanGreenWinners}</strong></div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Yellow:</span> <strong>{ethanYellowWinners}</strong></div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Red:</span> <strong>{ethanRedWinners}</strong></div>
                </div>
              </div>
              <div style={{ background: 'rgba(255, 255, 255, 0.02)', padding: '10px 8px', borderRadius: '8px', border: '1px solid var(--card-border)' }}>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: 'bold', marginBottom: '6px', textAlign: 'center' }}>BY SIDE</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '0.75rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Deuce Side:</span> <strong>{ethanDeuceWinners}</strong></div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Ad Side:</span> <strong>{ethanAdWinners}</strong></div>
                </div>
              </div>
            </div>

            <div>
              <h3 style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '8px', fontFamily: 'var(--font-display)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Winner Construction Patterns
              </h3>
              {sortedConstructions.length > 0 ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  {sortedConstructions.map(({ name, count }) => (
                    <div key={name} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', padding: '6px 8px', background: 'rgba(255,255,255,0.03)', borderRadius: '4px' }}>
                      <span>{name}</span>
                      <strong style={{ color: 'var(--color-secondary)' }}>{count} pts</strong>
                    </div>
                  ))}
                </div>
              ) : (
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textAlign: 'center', padding: '8px' }}>
                  No construction patterns recorded.
                </div>
              )}
            </div>
          </div>

          {/* Card 7: Error Root Causes (UE Reasons & Opportunities Given) */}
          <div className="glass-card animate-slide-up">
            <h2 style={{ fontSize: '1rem', color: 'var(--color-secondary)', marginBottom: '14px', borderBottom: '1px solid var(--card-border)', paddingBottom: '6px' }}>
              Error Root Causes
            </h2>

            <div style={{ marginBottom: '16px' }}>
              <h3 style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '8px', fontFamily: 'var(--font-display)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Ethan's Unforced Error Reasons
              </h3>
              {sortedUeReasons.length > 0 ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  {sortedUeReasons.map(({ name, count }) => (
                    <div key={name} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', padding: '6px 8px', background: 'rgba(255,255,255,0.03)', borderRadius: '4px' }}>
                      <span>{name}</span>
                      <strong style={{ color: 'var(--color-error)' }}>{count}</strong>
                    </div>
                  ))}
                </div>
              ) : (
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textAlign: 'center', padding: '8px' }}>
                  No unforced error reasons recorded.
                </div>
              )}
            </div>

            <div>
              <h3 style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '8px', fontFamily: 'var(--font-display)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Opportunities Allowed (FE & Opp Winners Setup)
              </h3>
              {sortedOppGiven.length > 0 ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  {sortedOppGiven.map(({ name, count }) => (
                    <div key={name} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', padding: '6px 8px', background: 'rgba(255,255,255,0.03)', borderRadius: '4px' }}>
                      <span>{name}</span>
                      <strong style={{ color: 'var(--color-primary)' }}>{count} times</strong>
                    </div>
                  ))}
                </div>
              ) : (
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textAlign: 'center', padding: '8px' }}>
                  No opponent setups recorded.
                </div>
              )}
            </div>
          </div>

        </div>
      )}
    </div>
  );
}
