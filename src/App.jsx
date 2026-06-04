import React, { useState, useEffect } from 'react';
import MatchSetup from './components/MatchSetup';
import TrackingConsole from './components/TrackingConsole';
import Analytics from './components/Analytics';
import { calculateMatchState } from './utils/scoring';

export default function App() {
  const [match, setMatch] = useState(null);
  const [activeView, setActiveView] = useState('setup'); // 'setup', 'tracking', 'analytics'
  const [resumePrompt, setResumePrompt] = useState(false);
  const [savedMatchData, setSavedMatchData] = useState(null);
  
  // Toast notifications
  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'info') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast(null);
    }, 3000);
  };

  // Check for incomplete match on load
  useEffect(() => {
    const saved = localStorage.getItem('ethan_tennis_match');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed && parsed.opponent && parsed.points) {
          const state = calculateMatchState(
            parsed.points,
            parsed.format,
            parsed.initial_server,
            parsed.opponent.name
          );
          
          const isMatchCompleted = state.isCompleted || !!parsed.retirement;
          // If match is not complete and has some progress
          if (!isMatchCompleted && parsed.points.length > 0) {
            setSavedMatchData(parsed);
            setResumePrompt(true);
          } else if (isMatchCompleted) {
            // If it was completed, just load it so they can view stats if they want
            setMatch(parsed);
            setActiveView('analytics');
          }
        }
      } catch (e) {
        console.error('Error loading saved match', e);
        localStorage.removeItem('ethan_tennis_match');
      }
    }
  }, []);

  // Save match to localStorage
  const saveToLocalStorage = (updatedMatch) => {
    try {
      localStorage.setItem('ethan_tennis_match', JSON.stringify(updatedMatch));
    } catch (e) {
      console.error('Error saving match to localStorage', e);
    }
  };

  // Start new match
  const handleStartMatch = (newMatch) => {
    setMatch(newMatch);
    saveToLocalStorage(newMatch);
    setActiveView('tracking');
    showToast('Match started! Tap serve outcome to begin.', 'success');
  };

  // Add a point to the log
  const handleAddPoint = (point) => {
    if (!match) return;

    const updatedPoints = [...match.points, point];
    const computedState = calculateMatchState(
      updatedPoints,
      match.format,
      match.initial_server,
      match.opponent.name
    );

    const updatedMatch = {
      ...match,
      points: updatedPoints,
      match_score: {
        ethan_sets: computedState.ethanSets,
        opponent_sets: computedState.opponentSets,
        current_set_score: `${computedState.currentSetGames.ethan}-${computedState.currentSetGames.opponent}`
      }
    };

    setMatch(updatedMatch);
    saveToLocalStorage(updatedMatch);

    if (computedState.isCompleted) {
      showToast(`Match complete! Winner: ${computedState.winner}`, 'success');
    }
  };

  // Undo last point or retirement
  const handleUndo = () => {
    if (!match) return;

    if (match.retirement) {
      const updatedMatch = {
        ...match,
        retirement: null
      };
      setMatch(updatedMatch);
      saveToLocalStorage(updatedMatch);
      showToast('Undone retirement');
      return;
    }

    if (match.points.length === 0) return;

    const updatedPoints = match.points.slice(0, -1);
    const computedState = calculateMatchState(
      updatedPoints,
      match.format,
      match.initial_server,
      match.opponent.name
    );

    const updatedMatch = {
      ...match,
      points: updatedPoints,
      match_score: {
        ethan_sets: computedState.ethanSets,
        opponent_sets: computedState.opponentSets,
        current_set_score: `${computedState.currentSetGames.ethan}-${computedState.currentSetGames.opponent}`
      }
    };

    setMatch(updatedMatch);
    saveToLocalStorage(updatedMatch);
    showToast('Undone last point');
  };

  // Handle match ended via retirement
  const handleRetire = (player) => {
    if (!match) return;

    const updatedMatch = {
      ...match,
      retirement: player
    };

    setMatch(updatedMatch);
    saveToLocalStorage(updatedMatch);
    showToast(`Match ended: ${player} retired.`, 'info');
  };

  // Resume incomplete match
  const handleResume = () => {
    setMatch(savedMatchData);
    setResumePrompt(false);
    setActiveView('tracking');
    showToast('Match resumed from auto-save.', 'success');
  };

  // Discard incomplete match
  const handleDiscard = () => {
    localStorage.removeItem('ethan_tennis_match');
    setResumePrompt(false);
    setMatch(null);
    setActiveView('setup');
    showToast('Previous match discarded.');
  };

  // Export JSON via Web Share API or download fallback
  const handleExport = async () => {
    if (!match) return;

    const filename = `match_ethan_vs_${match.opponent.name.replace(/\s+/g, '_')}_${new Date(match.timestamp).toISOString().slice(0, 10)}.json`;
    const jsonString = JSON.stringify(match, null, 2);

    // Try Web Share API first
    if (navigator.canShare) {
      try {
        const file = new File([jsonString], filename, { type: 'application/json' });
        if (navigator.canShare({ files: [file] })) {
          await navigator.share({
            files: [file],
            title: `Ethan vs ${match.opponent.name} Match Log`,
            text: `Tennis match data for Ethan vs ${match.opponent.name} on ${new Date(match.timestamp).toLocaleDateString()}`
          });
          localStorage.removeItem('ethan_tennis_match');
          showToast('Match shared successfully! Storage cleared.', 'success');
          return;
        }
      } catch (err) {
        // User cancelled share or it failed, fall back to download
        console.warn('Web Share failed or cancelled, falling back to download', err);
      }
    }

    // Fallback: File Download
    try {
      const blob = new Blob([jsonString], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      // Copy to clipboard as bonus fallback convenience
      try {
        await navigator.clipboard.writeText(jsonString);
        showToast('JSON downloaded & copied to clipboard!', 'success');
      } catch (clipErr) {
        showToast('JSON exported successfully!', 'success');
      }

      localStorage.removeItem('ethan_tennis_match');
    } catch (err) {
      console.error('All export fallbacks failed', err);
      showToast('Export failed. Please check browser permissions.', 'error');
    }
  };

  // Reset app to setup screen
  const handleStartNewMatch = () => {
    if (window.confirm('Are you sure you want to start a new match? Current unsaved progress will be cleared.')) {
      localStorage.removeItem('ethan_tennis_match');
      setMatch(null);
      setActiveView('setup');
      showToast('Ready for new match setup.');
    }
  };

  // Compute live match state
  const rawComputedState = match 
    ? calculateMatchState(match.points, match.format, match.initial_server, match.opponent.name)
    : null;

  const computedState = rawComputedState;
  if (match?.retirement && computedState) {
    computedState.isCompleted = true;
    computedState.winner = match.retirement === 'Ethan' ? match.opponent.name : 'Ethan';
    computedState.isRetired = true;
    computedState.retiredPlayer = match.retirement;
  }

  return (
    <>
      {/* Toast Notification */}
      {toast && (
        <div style={{
          position: 'fixed',
          bottom: '24px',
          left: '50%',
          transform: 'translateX(-50%)',
          backgroundColor: toast.type === 'success' ? 'var(--color-secondary)' : toast.type === 'error' ? 'var(--color-error)' : 'var(--neutral-dark)',
          color: toast.type === 'success' || toast.type === 'error' ? 'var(--bg-dark)' : 'var(--text-primary)',
          padding: '12px 24px',
          borderRadius: '24px',
          fontWeight: '700',
          fontSize: '0.9rem',
          boxShadow: '0 8px 24px rgba(0,0,0,0.5)',
          zIndex: 9999,
          textAlign: 'center',
          fontFamily: 'var(--font-display)',
          width: 'calc(100% - 48px)',
          maxWidth: '360px',
          animation: 'slideUp 0.2s cubic-bezier(0.16, 1, 0.3, 1) forwards'
        }}>
          {toast.message}
        </div>
      )}

      {/* Resume Match Dialog Modal */}
      {resumePrompt && savedMatchData && (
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
              backgroundColor: 'rgba(212, 252, 52, 0.1)',
              border: '2px solid var(--color-primary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 16px auto'
            }}>
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="var(--color-primary)" strokeWidth="2.5">
                <path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67" />
              </svg>
            </div>
            
            <h2 style={{ fontSize: '1.3rem', fontFamily: 'var(--font-display)', marginBottom: '8px' }}>
              Resume Incomplete Match?
            </h2>
            
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '20px' }}>
              An unfinished match vs <strong>{savedMatchData.opponent.name}</strong> was found in auto-save.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <button
                type="button"
                className="btn-primary tappable"
                onClick={handleResume}
              >
                Resume Match
              </button>
              
              <button
                type="button"
                className="btn-danger tappable"
                onClick={handleDiscard}
              >
                Discard & Start New
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main View Router */}
      {activeView === 'setup' && (
        <MatchSetup onStart={handleStartMatch} />
      )}

      {activeView === 'tracking' && match && computedState && (
        <TrackingConsole
          match={match}
          matchState={computedState}
          onAddPoint={handleAddPoint}
          onUndo={handleUndo}
          onShowAnalytics={() => setActiveView('analytics')}
          onRetire={handleRetire}
        />
      )}

      {activeView === 'analytics' && match && computedState && (
        <Analytics
          match={match}
          matchState={computedState}
          onExport={handleExport}
          onStartNew={handleStartNewMatch}
          onResumeMatch={() => setActiveView('tracking')}
        />
      )}
    </>
  );
}
