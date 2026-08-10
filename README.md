# BC 3-Day Golf Tour Championship App

An interactive, responsive on-course scoring application engineered specifically for a 6-player, 3-day 18-hole golf tournament in British Columbia.

---

## Tournament Schedule & Venues

| Day | Course | Location | Format | Par / Yardage |
|:---|:---|:---|:---|:---|
| **Day 1** | **Sagebrush Golf Club** | Quilchena, BC (Nicola Lake) | **2-Person Scramble** | Par 72 • 6,636y (Denim) |
| **Day 2** | **Tobiano Golf Course** | Kamloops, BC (Kamloops Lake) | **Four-Ball Best Ball** | Par 72 • 6,592y (Spur) |
| **Day 3** | **Talking Rock Golf Resort** | Chase, BC (Quaaout Lodge) | **1v1 Singles Match Play** | Par 72 • 6,634y (Gold) |

---

## Players & Official Handicaps

| Player | Gender | Handicap Index | Default Tees (Day 1 / 2 / 3) |
|:---|:---:|:---:|:---|
| **Michael** | M | **12.0** | Denim / Spur / Gold |
| **Stephen** | M | **17.0** | Denim / Spur / Gold |
| **Ted** | M | **25.0** | Denim / Spur / Gold |
| **Kerby** | M | **30.0** | Denim / Spur / Gold |
| **Serena** | F | **27.0** | Bone / Lake / Red |
| **Evvone** | F | **23.0** | Bone / Lake / Red |

---

## How It Works

### Day 1: Scramble (Sagebrush)
- **Teams**:
  - Team 1: Michael (12) & Kerby (30)
  - Team 2: Stephen (17) & Serena (27)
  - Team 3: Evvone (23) & Ted (25)
- **Handicap Formula**: $35\% \times \text{Lower Course Handicap} + 15\% \times \text{Higher Course Handicap}$.
- **Scoring**: Hole-by-hole team gross score entry; stroke pops on Sagebrush Stroke Indexes 1–18; net rank awards tournament points.

### Day 2: Four-Ball Best Ball (Tobiano)
- **Teams**:
  - Team 1: Michael (12) & Serena (27)
  - Team 2: Stephen (17) & Ted (25)
  - Team 3: Evvone (23) & Kerby (30)
- **Handicap Allowance**: USGA standard: $85\%$ Course Handicap for Men, $95\%$ Course Handicap for Women.
- **Scoring**: Individual hole scores entered for both players; the engine automatically computes net scores and selects the team's best net ball on every hole.

### Day 3: 1v1 Singles Match Play (Talking Rock)
- **Matches**:
  - Match 1: **Michael (12)** vs. **Stephen (17)** — Stephen receives 5 strokes on SI 1–5.
  - Match 2: **Evvone (23)** vs. **Serena (27)** — Serena receives 4 strokes on SI 1–4.
  - Match 3: **Ted (25)** vs. **Kerby (30)** — Kerby receives 6 strokes on SI 1–6.
- **Scoring**: Live match play status engine (`1 UP`, `AS`, `Dormie 2`, `Won 3&2`), 18-hole momentum progress track, and match victory points.

---

## Quick Start Instructions

To run the local web server:

```bash
cd /usr/local/google/home/taistephen/.gemini/jetski/scratch/golf-tournament-app
python3 serve.py
```

Then open in your browser:
- **Desktop/Local**: [http://localhost:8080/](http://localhost:8080/)
- **Mobile/Tablet**: Open the network IP shown in the terminal on your phone's browser when connected to WiFi.

Alternatively, open `index.html` directly in any web browser.

---

## Features
- 📱 **Mobile Touch-Optimized**: High contrast sunlight-ready green/gold clubhouse theme.
- 💾 **Auto-Save**: All scores auto-save to `localStorage` on every keystroke.
- 📦 **Data Portability**: Full JSON export / import to backup or sync scores across devices.
- 🎯 **Visual Scoring**: Birdie rings, eagle double rings, bogey squares, and stroke dots.
- 🏆 **Live Overall Standings**: Real-time points accumulation and championship podium.
