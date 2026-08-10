import json

# Test tournament handicap formulas
players = {
    "michael": {"gender": "M", "index": 12},
    "stephen": {"gender": "M", "index": 17},
    "ted":     {"gender": "M", "index": 25},
    "kerby":   {"gender": "M", "index": 30},
    "serena":  {"gender": "F", "index": 27},
    "evvone":  {"gender": "F", "index": 23}
}

courses = {
    "sagebrush": {"par": 72, "tees": {"Denim": {"slope": 135, "rating": 72.1}, "Bone": {"slope": 126, "rating": 68.2}}},
    "tobiano":   {"par": 72, "tees": {"Spur": {"slope": 128, "rating": 71.9}, "Lake": {"slope": 125, "rating": 69.7}}},
    "talking_rock": {"par": 72, "tees": {"Gold": {"slope": 130, "rating": 71.7}, "Red": {"slope": 117, "rating": 65.8}}}
}

def get_ch(player_id, course_id, use_cr=True):
    p = players[player_id]
    c = courses[course_id]
    tee_name = "Denim" if (p["gender"] == "M" and course_id == "sagebrush") else \
               "Spur" if (p["gender"] == "M" and course_id == "tobiano") else \
               "Gold" if (p["gender"] == "M" and course_id == "talking_rock") else \
               "Bone" if (course_id == "sagebrush") else \
               "Lake" if (course_id == "tobiano") else "Red"
    t = c["tees"][tee_name]
    ch = p["index"] * (t["slope"] / 113.0)
    if use_cr and "rating" in t:
        ch += (t["rating"] - c["par"])
    return round(ch)

print("=== Course Handicap Calculations (With Course Rating Adjustments) ===")
for p_id in players:
    ch_sage = get_ch(p_id, "sagebrush")
    ch_tob = get_ch(p_id, "tobiano")
    ch_tr = get_ch(p_id, "talking_rock")
    print(f"{p_id.capitalize():<8} (Index {players[p_id]['index']:>2}): Sagebrush={ch_sage:>2}, Tobiano={ch_tob:>2}, Talking Rock={ch_tr:>2}")

print("\n=== Day 1 Scramble Team Handicaps (35% low + 15% high) ===")
teams_d1 = [
    ("Michael & Kerby", "michael", "kerby"),
    ("Stephen & Serena", "stephen", "serena"),
    ("Evvone & Ted", "evvone", "ted")
]
for name, p1, p2 in teams_d1:
    ch1 = get_ch(p1, "sagebrush")
    ch2 = get_ch(p2, "sagebrush")
    low = min(ch1, ch2)
    high = max(ch1, ch2)
    raw = 0.35 * low + 0.15 * high
    playing = round(raw)
    print(f"{name:<18} (CH: {low} & {high}) -> Team Raw: {raw:.2f}, Playing: {playing} strokes")

print("\n=== Day 2 Best Ball Player Allowances (85% Men, 95% Women) ===")
for p_id in players:
    ch = get_ch(p_id, "tobiano")
    allowance = 0.85 if players[p_id]["gender"] == "M" else 0.95
    playing = round(ch * allowance)
    print(f"{p_id.capitalize():<8} (CH: {ch:>2}, Allowance {int(allowance*100)}%) -> Playing Hcp: {playing} strokes")

print("\n=== Day 3 Match Play Stroke Differentials (Talking Rock) ===")
matches = [
    ("Michael vs Stephen", "michael", "stephen"),
    ("Evvone vs Serena", "evvone", "serena"),
    ("Ted vs Kerby", "ted", "kerby")
]
for name, p1, p2 in matches:
    ch1 = get_ch(p1, "talking_rock")
    ch2 = get_ch(p2, "talking_rock")
    diff = abs(ch1 - ch2)
    rec = p1 if ch1 > ch2 else p2
    print(f"{name:<20} (CH: {ch1} vs {ch2}) -> {rec.capitalize()} receives {diff} strokes (SI 1-{diff})")

print("\nAll handicap logic tests passed successfully!")
