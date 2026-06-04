/**
 * Tennis Scoring Engine for Ethan Tennis Match Tracker
 * Computes the complete match state from a sequence of point events.
 */

export function calculateMatchState(points = [], format = {}, initialServer = 'Ethan', opponentName = 'Opponent') {
  const setsToWin = Math.ceil((format.sets || 3) / 2);
  const gamesPerSet = format.games_per_set || 6;
  const thirdSetFormat = format.third_set_format || 'tiebreak_10'; // 'full', 'tiebreak_10', 'tiebreak_7'

  let ethanSets = 0;
  let opponentSets = 0;
  const setScores = []; // Array of { ethan, opponent, tiebreakScore: { ethan, opponent } }

  let currentSetGames = { ethan: 0, opponent: 0 };
  let currentGamePoints = { ethan: 0, opponent: 0 };
  let currentServer = initialServer;
  let isTiebreak = false;
  let isMatchTiebreak = false;
  let tiebreakStartServer = null;
  let isCompleted = false;
  let winner = null;

  const getOtherPlayer = (player) => player === 'Ethan' ? opponentName : 'Ethan';
  const getPlayerKey = (name) => name === 'Ethan' ? 'ethan' : 'opponent';
  const getPlayerName = (key) => key === 'ethan' ? 'Ethan' : opponentName;

  // Format game score for the display
  const formatGameScore = (ep, op, server, isTB) => {
    if (isTB) {
      return `${ep}-${op}`;
    }
    if (ep === 3 && op === 3) return 'Deuce';
    if (ep === 4 && op === 3) return server === 'Ethan' ? 'Ad-In' : 'Ad-Out';
    if (op === 4 && ep === 3) return server === 'Ethan' ? 'Ad-Out' : 'Ad-In';
    
    const scoreMap = { 0: '0', 1: '15', 2: '30', 3: '40' };
    return `${scoreMap[ep]}-${scoreMap[op]}`;
  };

  // Helper to record game winner and handle set transitions
  const recordGameWinner = (gameWinnerKey) => {
    currentSetGames[gameWinnerKey]++;
    currentGamePoints = { ethan: 0, opponent: 0 };
    
    // Service alternates after every completed game
    currentServer = getOtherPlayer(currentServer);

    const eg = currentSetGames.ethan;
    const og = currentSetGames.opponent;

    // Check standard set win
    if (eg >= gamesPerSet && eg - og >= 2) {
      setScores.push({ ethan: eg, opponent: og });
      ethanSets++;
      checkMatchCompleted();
      resetSetState();
    } else if (og >= gamesPerSet && og - eg >= 2) {
      setScores.push({ ethan: eg, opponent: og });
      opponentSets++;
      checkMatchCompleted();
      resetSetState();
    } else if (eg === gamesPerSet && og === gamesPerSet) {
      // Enter set tiebreak
      isTiebreak = true;
      tiebreakStartServer = currentServer;
    }
  };

  const checkMatchCompleted = () => {
    if (ethanSets === setsToWin) {
      isCompleted = true;
      winner = 'Ethan';
    } else if (opponentSets === setsToWin) {
      isCompleted = true;
      winner = opponentName;
    }
  };

  const resetSetState = () => {
    currentSetGames = { ethan: 0, opponent: 0 };
    isTiebreak = false;
    isMatchTiebreak = false;
    tiebreakStartServer = null;
  };

  // Process all logged points
  for (let i = 0; i < points.length; i++) {
    if (isCompleted) break;

    // Determine if we should be in a match tiebreak at the start of set 3
    const isThirdSet = format.sets === 3 && setScores.length === 2;
    const isMatchTB = isThirdSet && (thirdSetFormat === 'tiebreak_10' || thirdSetFormat === 'tiebreak_7');

    if (isMatchTB) {
      isMatchTiebreak = true;
      isTiebreak = true;
      if (tiebreakStartServer === null) {
        tiebreakStartServer = currentServer;
      }
    }

    const pt = points[i];
    const ptWinnerKey = getPlayerKey(pt.winner);

    if (isTiebreak) {
      currentGamePoints[ptWinnerKey]++;
      
      // Determine server for the NEXT point (i.e. the one after this point)
      const ptsPlayed = currentGamePoints.ethan + currentGamePoints.opponent;
      const isStartServerServing = Math.floor((ptsPlayed + 1) / 2) % 2 === 0;
      currentServer = isStartServerServing ? tiebreakStartServer : getOtherPlayer(tiebreakStartServer);

      // Check if tiebreak is complete
      const ep = currentGamePoints.ethan;
      const op = currentGamePoints.opponent;
      const targetPoints = isMatchTiebreak 
        ? (thirdSetFormat === 'tiebreak_10' ? 10 : 7) 
        : 7;

      if (ep >= targetPoints && ep - op >= 2) {
        // Ethan wins tiebreak
        if (isMatchTiebreak) {
          setScores.push({ ethan: 1, opponent: 0, tiebreakScore: { ethan: ep, opponent: op } });
          ethanSets++;
          checkMatchCompleted();
        } else {
          currentSetGames.ethan++;
          setScores.push({ ethan: currentSetGames.ethan, opponent: currentSetGames.opponent, tiebreakScore: { ethan: ep, opponent: op } });
          ethanSets++;
          checkMatchCompleted();
        }
        const nextServer = getOtherPlayer(tiebreakStartServer);
        resetSetState();
        currentServer = nextServer;
      } else if (op >= targetPoints && op - ep >= 2) {
        // Opponent wins tiebreak
        if (isMatchTiebreak) {
          setScores.push({ ethan: 0, opponent: 1, tiebreakScore: { ethan: ep, opponent: op } });
          opponentSets++;
          checkMatchCompleted();
        } else {
          currentSetGames.opponent++;
          setScores.push({ ethan: currentSetGames.ethan, opponent: currentSetGames.opponent, tiebreakScore: { ethan: ep, opponent: op } });
          opponentSets++;
          checkMatchCompleted();
        }
        const nextServer = getOtherPlayer(tiebreakStartServer);
        resetSetState();
        currentServer = nextServer;
      }
    } else {
      // Normal game scoring
      const k = ptWinnerKey;
      const o = k === 'ethan' ? 'opponent' : 'ethan';

      if (currentGamePoints[k] === 3 && currentGamePoints[o] === 3) {
        currentGamePoints[k] = 4; // Advantage
      } else if (currentGamePoints[k] === 3 && currentGamePoints[o] === 4) {
        currentGamePoints[o] = 3; // Deuce again
      } else if (currentGamePoints[k] === 4) {
        recordGameWinner(k);
      } else if (currentGamePoints[k] === 3 && currentGamePoints[o] < 3) {
        recordGameWinner(k);
      } else {
        currentGamePoints[k]++;
      }
    }
  }

  // Determine state of the NEXT point to be played
  // Check match tiebreak state for the next point
  const nextIsThirdSet = format.sets === 3 && setScores.length === 2;
  const nextIsMatchTB = nextIsThirdSet && (thirdSetFormat === 'tiebreak_10' || thirdSetFormat === 'tiebreak_7');
  
  if (nextIsMatchTB && !isCompleted) {
    isMatchTiebreak = true;
    isTiebreak = true;
    if (tiebreakStartServer === null) {
      tiebreakStartServer = currentServer;
    }
  }

  // Format game score before the next point
  const formattedScore = formatGameScore(
    currentGamePoints.ethan, 
    currentGamePoints.opponent, 
    currentServer, 
    isTiebreak
  );

  return {
    ethanSets,
    opponentSets,
    setScores,
    currentSetIndex: Math.min(format.sets || 3, setScores.length + 1),
    currentGameIndex: currentSetGames.ethan + currentSetGames.opponent + 1,
    currentSetGames: { ...currentSetGames },
    currentGamePoints: { ...currentGamePoints },
    currentGameScore: formattedScore,
    currentServer,
    isTiebreak,
    isMatchTiebreak,
    isCompleted,
    winner,
    tiebreakStartServer
  };
}
