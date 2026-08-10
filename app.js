// Golf Tournament State and Core Engine

const DEFAULT_PLAYERS = {
  michael: { id: "michael", name: "Michael", gender: "M", index: 12, tee: { sagebrush: "Denim", tobiano: "Spur", talking_rock: "Gold" }, avatar: "🏌️‍♂️" },
  stephen: { id: "stephen", name: "Stephen", gender: "M", index: 17, tee: { sagebrush: "Denim", tobiano: "Spur", talking_rock: "Gold" }, avatar: "⛳" },
  ted:     { id: "ted",     name: "Ted",     gender: "M", index: 25, tee: { sagebrush: "Denim", tobiano: "Spur", talking_rock: "Gold" }, avatar: "🏌️" },
  kerby:   { id: "kerby",   name: "Kerby",   gender: "M", index: 30, tee: { sagebrush: "Denim", tobiano: "Spur", talking_rock: "Gold" }, avatar: "🏌️‍♂️" },
  serena:  { id: "serena",  name: "Serena",  gender: "F", index: 27, tee: { sagebrush: "Bone",  tobiano: "Lake", talking_rock: "Red" },  avatar: "🏌️‍♀️" },
  evvone:  { id: "evvone",  name: "Evvone",  gender: "F", index: 23, tee: { sagebrush: "Bone",  tobiano: "Lake", talking_rock: "Red" },  avatar: "🏌️‍♀️" }
};

const STORAGE_KEY = "bc_golf_championship_2026";

class TournamentEngine {
  constructor() {
    this.courses = JSON.parse(JSON.stringify(DEFAULT_COURSES));
    this.players = JSON.parse(JSON.stringify(DEFAULT_PLAYERS));
    this.activeTab = "standings"; // standings, day1, day2, day3, course, settings
    this.useCourseRatingFormula = true; // Use Course Rating - Par adjustment in Course Handicap
    this.pointsConfig = {
      day1: [30, 20, 10], // 1st, 2nd, 3rd team per player
      day2: [30, 20, 10], // 1st, 2nd, 3rd team per player
      day3Win: 30,
      day3Halve: 15,
      day3Loss: 0
    };

    // Scores Data Structure
    this.scores = {
      day1: {
        // Scramble Team Gross scores per hole (1-18)
        // Team 1: Michael (12) & Kerby (30)
        // Team 2: Stephen (17) & Serena (27)
        // Team 3: Evvone (23) & Ted (25)
        t1: Array(18).fill(null),
        t2: Array(18).fill(null),
        t3: Array(18).fill(null)
      },
      day2: {
        // Best Ball: Individual Gross scores per hole (1-18)
        // Team 1: Michael & Serena
        // Team 2: Stephen & Ted
        // Team 3: Evvone & Kerby
        michael: Array(18).fill(null),
        serena:  Array(18).fill(null),
        stephen: Array(18).fill(null),
        ted:     Array(18).fill(null),
        evvone:  Array(18).fill(null),
        kerby:   Array(18).fill(null)
      },
      day3: {
        // Match Play: Individual Gross scores per hole (1-18)
        // Match 1: Michael vs Stephen
        // Match 2: Evvone vs Serena
        // Match 3: Ted vs Kerby
        michael: Array(18).fill(null),
        stephen: Array(18).fill(null),
        evvone:  Array(18).fill(null),
        serena:  Array(18).fill(null),
        ted:     Array(18).fill(null),
        kerby:   Array(18).fill(null)
      }
    };

    this.loadState();
  }

  // Calculate USGA Course Handicap
  getCourseHandicap(playerId, courseId) {
    const player = this.players[playerId];
    const course = this.courses[courseId];
    if (!player || !course) return 0;

    const teeName = player.tee[courseId] || (player.gender === "M" ? course.defaultMenTee : course.defaultWomenTee);
    const tee = course.tees[teeName] || Object.values(course.tees)[0];

    // Standard USGA formula: Index * (Slope / 113) + (Rating - Par)
    let ch = player.index * (tee.slope / 113);
    if (this.useCourseRatingFormula && tee.rating) {
      ch += (tee.rating - course.par);
    }
    return Math.round(ch);
  }

  // Day 1 Scramble Calculations
  getDay1TeamHandicap(p1Id, p2Id) {
    const ch1 = this.getCourseHandicap(p1Id, "sagebrush");
    const ch2 = this.getCourseHandicap(p2Id, "sagebrush");
    const low = Math.min(ch1, ch2);
    const high = Math.max(ch1, ch2);
    // USGA Scramble formula: 35% low + 15% high
    const unrounded = (0.35 * low) + (0.15 * high);
    return {
      raw: unrounded,
      playing: Math.round(unrounded),
      p1Ch: ch1,
      p2Ch: ch2
    };
  }

  getDay1StrokesOnHole(teamKey, holeNumber) {
    let teamHcp = 0;
    if (teamKey === "t1") teamHcp = this.getDay1TeamHandicap("michael", "kerby").playing;
    else if (teamKey === "t2") teamHcp = this.getDay1TeamHandicap("stephen", "serena").playing;
    else if (teamKey === "t3") teamHcp = this.getDay1TeamHandicap("evvone", "ted").playing;

    const hole = this.courses.sagebrush.holes[holeNumber - 1];
    let strokes = Math.floor(teamHcp / 18);
    const remainder = teamHcp % 18;
    if (hole.si <= remainder) {
      strokes += 1;
    }
    return strokes;
  }

  getDay1Results() {
    const course = this.courses.sagebrush;
    const teams = [
      { id: "t1", name: "Michael & Kerby", p1: "michael", p2: "kerby", combinedIndex: 42 },
      { id: "t2", name: "Stephen & Serena", p1: "stephen", p2: "serena", combinedIndex: 44 },
      { id: "t3", name: "Evvone & Ted", p1: "evvone", p2: "ted", combinedIndex: 48 }
    ];

    const results = teams.map(t => {
      const hcpInfo = this.getDay1TeamHandicap(t.p1, t.p2);
      const grossScores = this.scores.day1[t.id];
      let totalGross = 0;
      let totalNet = 0;
      let frontGross = 0;
      let frontNet = 0;
      let backGross = 0;
      let backNet = 0;
      let holesCompleted = 0;
      let toParGross = 0;
      let toParNet = 0;

      const holeDetails = course.holes.map((h, i) => {
        const gross = grossScores[i];
        const strokes = this.getDay1StrokesOnHole(t.id, i + 1);
        const net = gross !== null ? gross - strokes : null;

        if (gross !== null) {
          totalGross += gross;
          totalNet += net;
          holesCompleted++;
          toParGross += (gross - h.par);
          toParNet += (net - h.par);
          if (i < 9) {
            frontGross += gross;
            frontNet += net;
          } else {
            backGross += gross;
            backNet += net;
          }
        }
        return { hole: i + 1, par: h.par, si: h.si, gross, strokes, net };
      });

      return {
        ...t,
        hcp: hcpInfo,
        holesCompleted,
        frontGross,
        frontNet,
        backGross,
        backNet,
        totalGross,
        totalNet,
        toParGross,
        toParNet,
        holeDetails
      };
    });

    // Sort by Net Score (then Gross as tiebreaker)
    results.sort((a, b) => {
      if (a.holesCompleted === 0 && b.holesCompleted === 0) return 0;
      if (a.totalNet !== b.totalNet) return a.totalNet - b.totalNet;
      return a.totalGross - b.totalGross;
    });

    // Assign points
    results.forEach((r, idx) => {
      r.rank = idx + 1;
      r.points = this.pointsConfig.day1[idx] || 0;
    });

    return results;
  }

  // Day 2 Best Ball Calculations
  getDay2PlayerHandicap(playerId) {
    const player = this.players[playerId];
    const ch = this.getCourseHandicap(playerId, "tobiano");
    // USGA 85% for Men, 95% for Women
    const allowance = player.gender === "M" ? 0.85 : 0.95;
    const playing = Math.round(ch * allowance);
    return { ch, allowance, playing };
  }

  getDay2StrokesOnHole(playerId, holeNumber) {
    const hcp = this.getDay2PlayerHandicap(playerId).playing;
    const hole = this.courses.tobiano.holes[holeNumber - 1];
    let strokes = Math.floor(hcp / 18);
    const rem = hcp % 18;
    if (hole.si <= rem) strokes += 1;
    return strokes;
  }

  getDay2Results() {
    const course = this.courses.tobiano;
    const teams = [
      { id: "t1", name: "Michael & Serena", p1: "michael", p2: "serena" },
      { id: "t2", name: "Stephen & Ted", p1: "stephen", p2: "ted" },
      { id: "t3", name: "Evvone & Kerby", p1: "evvone", p2: "kerby" }
    ];

    const results = teams.map(t => {
      const p1Hcp = this.getDay2PlayerHandicap(t.p1);
      const p2Hcp = this.getDay2PlayerHandicap(t.p2);

      let teamTotalNet = 0;
      let teamFrontNet = 0;
      let teamBackNet = 0;
      let teamToParNet = 0;
      let holesCompleted = 0;

      const holeDetails = course.holes.map((h, i) => {
        const p1Gross = this.scores.day2[t.p1][i];
        const p2Gross = this.scores.day2[t.p2][i];
        const p1Strokes = this.getDay2StrokesOnHole(t.p1, i + 1);
        const p2Strokes = this.getDay2StrokesOnHole(t.p2, i + 1);

        const p1Net = p1Gross !== null ? p1Gross - p1Strokes : null;
        const p2Net = p2Gross !== null ? p2Gross - p2Strokes : null;

        let bestNet = null;
        let contributor = null;

        if (p1Net !== null && p2Net !== null) {
          if (p1Net < p2Net) {
            bestNet = p1Net;
            contributor = t.p1;
          } else if (p2Net < p1Net) {
            bestNet = p2Net;
            contributor = t.p2;
          } else {
            bestNet = p1Net;
            contributor = "both";
          }
        } else if (p1Net !== null) {
          bestNet = p1Net;
          contributor = t.p1;
        } else if (p2Net !== null) {
          bestNet = p2Net;
          contributor = t.p2;
        }

        if (bestNet !== null) {
          teamTotalNet += bestNet;
          teamToParNet += (bestNet - h.par);
          holesCompleted++;
          if (i < 9) teamFrontNet += bestNet;
          else teamBackNet += bestNet;
        }

        return {
          hole: i + 1,
          par: h.par,
          si: h.si,
          p1Gross,
          p1Net,
          p1Strokes,
          p2Gross,
          p2Net,
          p2Strokes,
          bestNet,
          contributor
        };
      });

      return {
        ...t,
        p1Hcp,
        p2Hcp,
        holesCompleted,
        teamFrontNet,
        teamBackNet,
        teamTotalNet,
        teamToParNet,
        holeDetails
      };
    });

    // Sort by best team net score
    results.sort((a, b) => {
      if (a.holesCompleted === 0 && b.holesCompleted === 0) return 0;
      return a.teamTotalNet - b.teamTotalNet;
    });

    results.forEach((r, idx) => {
      r.rank = idx + 1;
      r.points = this.pointsConfig.day2[idx] || 0;
    });

    return results;
  }

  // Day 3 Match Play Calculations
  getDay3MatchResults() {
    const course = this.courses.talking_rock;
    const matches = [
      { id: "m1", p1: "michael", p2: "stephen", name: "Match 1: Michael vs Stephen" },
      { id: "m2", p1: "evvone", p2: "serena", name: "Match 2: Evvone vs Serena" },
      { id: "m3", p1: "ted", p2: "kerby", name: "Match 3: Ted vs Kerby" }
    ];

    return matches.map(m => {
      const ch1 = this.getCourseHandicap(m.p1, "talking_rock");
      const ch2 = this.getCourseHandicap(m.p2, "talking_rock");
      const strokeDiff = Math.abs(ch1 - ch2);
      const receivesStrokes = ch1 > ch2 ? m.p1 : (ch2 > ch1 ? m.p2 : null);

      let p1HolesWon = 0;
      let p2HolesWon = 0;
      let holesHalved = 0;
      let currentLead = 0; // positive = p1 leads, negative = p2 leads
      let holesPlayed = 0;
      let isFinal = false;
      let finalResultStr = "";
      let winnerId = null;

      const holeDetails = course.holes.map((h, i) => {
        const p1Gross = this.scores.day3[m.p1][i];
        const p2Gross = this.scores.day3[m.p2][i];

        // Determine if player receives stroke on this hole
        let p1Strokes = 0;
        let p2Strokes = 0;
        if (receivesStrokes === m.p1 && h.si <= strokeDiff) p1Strokes = 1;
        if (receivesStrokes === m.p2 && h.si <= strokeDiff) p2Strokes = 1;

        const p1Net = p1Gross !== null ? p1Gross - p1Strokes : null;
        const p2Net = p2Gross !== null ? p2Gross - p2Strokes : null;

        let holeWinner = null;
        if (p1Net !== null && p2Net !== null && !isFinal) {
          holesPlayed++;
          if (p1Net < p2Net) {
            p1HolesWon++;
            currentLead++;
            holeWinner = m.p1;
          } else if (p2Net < p1Net) {
            p2HolesWon++;
            currentLead--;
            holeWinner = m.p2;
          } else {
            holesHalved++;
            holeWinner = "halved";
          }

          // Check if match is mathematically closed out
          const holesRemaining = 18 - (i + 1);
          const leadAbs = Math.abs(currentLead);

          if (leadAbs > holesRemaining && holesRemaining >= 0) {
            isFinal = true;
            winnerId = currentLead > 0 ? m.p1 : m.p2;
            const winnerName = this.players[winnerId].name;
            const holesUp = leadAbs;
            const holesLeft = holesRemaining;
            finalResultStr = holesLeft > 0 ? `${winnerName} wins ${holesUp}&${holesLeft}` : `${winnerName} wins ${holesUp} UP`;
          } else if (holesRemaining === 0) {
            isFinal = true;
            if (currentLead === 0) {
              finalResultStr = "Match Halved (A/S)";
              winnerId = "halve";
            } else {
              winnerId = currentLead > 0 ? m.p1 : m.p2;
              finalResultStr = `${this.players[winnerId].name} wins 1 UP`;
            }
          }
        }

        return {
          hole: i + 1,
          par: h.par,
          si: h.si,
          p1Gross,
          p1Net,
          p1Strokes,
          p2Gross,
          p2Net,
          p2Strokes,
          holeWinner,
          runningLead: currentLead
        };
      });

      // Status text
      let statusText = "All Square (AS)";
      if (isFinal) {
        statusText = finalResultStr;
      } else if (holesPlayed > 0) {
        const remaining = 18 - holesPlayed;
        const lead = Math.abs(currentLead);
        if (currentLead === 0) {
          statusText = `All Square (thru ${holesPlayed})`;
        } else {
          const leader = currentLead > 0 ? this.players[m.p1].name : this.players[m.p2].name;
          if (lead === remaining) {
            statusText = `${leader} Dormie ${lead}`;
          } else {
            statusText = `${leader} ${lead} UP (thru ${holesPlayed})`;
          }
        }
      } else {
        statusText = "Not Started";
      }

      // Calculate Day 3 Points
      let p1Points = 0;
      let p2Points = 0;
      if (isFinal || holesPlayed > 0) {
        if (winnerId === m.p1) {
          p1Points = this.pointsConfig.day3Win;
          p2Points = this.pointsConfig.day3Loss;
        } else if (winnerId === m.p2) {
          p2Points = this.pointsConfig.day3Win;
          p1Points = this.pointsConfig.day3Loss;
        } else if (winnerId === "halve") {
          p1Points = this.pointsConfig.day3Halve;
          p2Points = this.pointsConfig.day3Halve;
        }
      }

      return {
        ...m,
        ch1,
        ch2,
        strokeDiff,
        receivesStrokes,
        holesPlayed,
        p1HolesWon,
        p2HolesWon,
        holesHalved,
        currentLead,
        isFinal,
        winnerId,
        finalResultStr,
        statusText,
        p1Points,
        p2Points,
        holeDetails
      };
    });
  }

  // Overall Standings Aggregation
  getOverallStandings() {
    const day1Results = this.getDay1Results();
    const day2Results = this.getDay2Results();
    const day3Results = this.getDay3MatchResults();

    const standings = Object.values(this.players).map(player => {
      const pid = player.id;
      let day1Points = 0;
      let day2Points = 0;
      let day3Points = 0;
      let day1Rank = "-";
      let day2Rank = "-";
      let day3Result = "TBD";

      // Day 1 Points
      day1Results.forEach(r => {
        if (r.p1 === pid || r.p2 === pid) {
          day1Points = r.points;
          day1Rank = `${r.rank}${r.rank === 1 ? 'st' : r.rank === 2 ? 'nd' : 'rd'}`;
        }
      });

      // Day 2 Points
      day2Results.forEach(r => {
        if (r.p1 === pid || r.p2 === pid) {
          day2Points = r.points;
          day2Rank = `${r.rank}${r.rank === 1 ? 'st' : r.rank === 2 ? 'nd' : 'rd'}`;
        }
      });

      // Day 3 Points
      day3Results.forEach(m => {
        if (m.p1 === pid) {
          day3Points = m.p1Points;
          day3Result = m.winnerId === pid ? "W" : (m.winnerId === "halve" ? "T" : (m.isFinal ? "L" : "In Play"));
        } else if (m.p2 === pid) {
          day3Points = m.p2Points;
          day3Result = m.winnerId === pid ? "W" : (m.winnerId === "halve" ? "T" : (m.isFinal ? "In Play" : "In Play"));
        }
      });

      const totalPoints = day1Points + day2Points + day3Points;

      return {
        player,
        day1Points,
        day1Rank,
        day2Points,
        day2Rank,
        day3Points,
        day3Result,
        totalPoints
      };
    });

    // Sort by Total Points Descending
    standings.sort((a, b) => b.totalPoints - a.totalPoints);
    standings.forEach((s, idx) => {
      s.overallRank = idx + 1;
    });

    return standings;
  }

  // State Persistence
  saveState() {
    try {
      const payload = {
        scores: this.scores,
        players: this.players,
        courses: this.courses,
        useCourseRatingFormula: this.useCourseRatingFormula,
        pointsConfig: this.pointsConfig
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch (e) {
      console.error("Failed to save tournament state:", e);
    }
  }

  loadState() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.scores) this.scores = parsed.scores;
        if (parsed.players) this.players = parsed.players;
        if (parsed.courses) this.courses = parsed.courses;
        if (parsed.useCourseRatingFormula !== undefined) this.useCourseRatingFormula = parsed.useCourseRatingFormula;
        if (parsed.pointsConfig) this.pointsConfig = parsed.pointsConfig;
      }
    } catch (e) {
      console.warn("Could not parse saved tournament data; starting fresh.", e);
    }
  }

  resetAllScores() {
    this.scores = {
      day1: { t1: Array(18).fill(null), t2: Array(18).fill(null), t3: Array(18).fill(null) },
      day2: {
        michael: Array(18).fill(null), serena: Array(18).fill(null),
        stephen: Array(18).fill(null), ted: Array(18).fill(null),
        evvone: Array(18).fill(null), kerby: Array(18).fill(null)
      },
      day3: {
        michael: Array(18).fill(null), stephen: Array(18).fill(null),
        evvone: Array(18).fill(null), serena: Array(18).fill(null),
        ted: Array(18).fill(null), kerby: Array(18).fill(null)
      }
    };
    this.saveState();
  }

  loadDemoScores() {
    // Populate realistic tournament scores for testing
    this.scores.day1 = {
      // Team 1: Michael (12) & Kerby (30) -> Gross 68
      t1: [4, 4, 3, 3, 4, 3, 4, 4, 4, 3, 4, 3, 4, 5, 4, 4, 4, 3],
      // Team 2: Stephen (17) & Serena (27) -> Gross 72
      t2: [5, 4, 4, 3, 4, 3, 5, 4, 4, 3, 4, 3, 4, 5, 4, 5, 4, 4],
      // Team 3: Evvone (23) & Ted (25) -> Gross 74
      t3: [5, 4, 4, 4, 4, 3, 5, 5, 4, 3, 5, 3, 4, 5, 4, 5, 4, 5]
    };

    this.scores.day2 = {
      michael: [5, 4, 3, 4, 4, 4, 3, 5, 4, 5, 4, 3, 5, 4, 3, 5, 3, 4], // 72 gross
      serena:  [6, 5, 4, 5, 5, 5, 4, 6, 5, 6, 5, 4, 6, 5, 4, 6, 4, 5],
      stephen: [5, 5, 3, 4, 5, 4, 3, 6, 4, 5, 4, 3, 5, 5, 3, 6, 4, 4],
      ted:     [6, 5, 4, 5, 5, 5, 4, 6, 5, 6, 5, 4, 6, 5, 4, 6, 4, 5],
      evvone:  [5, 5, 4, 4, 5, 4, 4, 6, 5, 5, 5, 3, 6, 4, 3, 5, 4, 5],
      kerby:   [6, 5, 4, 5, 6, 5, 4, 7, 5, 6, 5, 4, 7, 5, 4, 6, 4, 5]
    };

    this.scores.day3 = {
      michael: [4, 4, 5, 4, 3, 4, 5, 3, 4, 4, 5, 3, 4, 4, 3, 5, 4, 4],
      stephen: [4, 4, 5, 4, 3, 5, 5, 3, 4, 5, 5, 3, 4, 5, 3, 5, 4, 5],
      evvone:  [5, 4, 5, 4, 3, 4, 5, 4, 4, 4, 5, 3, 4, 4, 3, 5, 4, 5],
      serena:  [5, 5, 5, 4, 4, 5, 6, 3, 5, 5, 6, 3, 5, 5, 3, 6, 4, 5],
      ted:     [5, 5, 5, 5, 4, 5, 6, 4, 5, 5, 6, 4, 5, 5, 4, 6, 5, 5],
      kerby:   [6, 5, 6, 5, 3, 5, 6, 4, 5, 5, 6, 4, 5, 6, 4, 6, 4, 5]
    };

    this.saveState();
  }
}

// Global engine instance
const tournament = new TournamentEngine();
