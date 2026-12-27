// Usage: node build.mjs path/to/football.json   (a clone of github.com/openfootball/football.json)
import assert from "node:assert/strict";
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// file code -> league, country
const LEAGUES = {
  "ar.1": ["Primera Division", "Argentina"], "at.1": ["Bundesliga", "Austria"], "at.2": ["2. Liga", "Austria"], "au.1": ["A-League", "Australia"], "be.1": ["First Division A", "Belgium"],
  "br.1": ["Serie A", "Brazil"], "br.2": ["Serie B", "Brazil"], "ch.1": ["Super League", "Switzerland"], "ch.2": ["Challenge League", "Switzerland"], "cn.1": ["Super League", "China"],
  "co.1": ["Primera A", "Colombia"], "cz.1": ["First League", "Czech Republic"], "de.1": ["Bundesliga", "Germany"], "de.2": ["2. Bundesliga", "Germany"], "de.3": ["3. Liga", "Germany"],
  "dz.1": ["Ligue 1", "Algeria"], "eg.1": ["Premiership", "Egypt"], "en.1": ["Premier League", "England"], "en.2": ["Championship", "England"], "en.3": ["League One", "England"],
  "en.4": ["League Two", "England"], "es.1": ["Primera Division", "Spain"], "es.2": ["Segunda Division", "Spain"], "fr.1": ["Ligue 1", "France"], "fr.2": ["Ligue 2", "France"],
  "gr.1": ["Super League", "Greece"], "hu.1": ["NB I", "Hungary"], "it.1": ["Serie A", "Italy"], "it.2": ["Serie B", "Italy"], "jp.1": ["J1 League", "Japan"], "ma.1": ["Botola Pro 1", "Morocco"],
  "mx.1": ["Liga MX", "Mexico"], "nl.1": ["Eredivisie", "Netherlands"], "pt.1": ["Primeira Liga", "Portugal"], "ru.1": ["Premier League", "Russia"], "ru.2": ["1. Division", "Russia"],
  "sco.1": ["Premiership", "Scotland"], "tr.1": ["Super Lig", "Turkey"], "tr.2": ["1. Lig", "Turkey"], "mls": ["MLS", "USA"] };
// not domestic leagues
const IGNORE = /\.cup$|^uefa\.|^copa\./;
const COLS = ["league", "country", "season", "matches", "home_win_pct", "draw_pct", "away_win_pct", "avg_goals", "over_2_5_pct", "btts_pct", "home_goals_avg", "away_goals_avg"];

const src = process.argv[2];
assert(src, "usage: node build.mjs path/to/football.json");
const rows = [], skipped = [];
for (const dir of readdirSync(src).filter((d) => /^\d{4}(-\d\d)?$/.test(d)).sort()) {
  for (const file of readdirSync(join(src, dir)).sort()) {
    // "-full" variants duplicate the plain files and are not used
    const code = file.match(/^(?!.*-full)(.+)\.json$/)?.[1];
    if (!code || code.includes("clubs") || IGNORE.test(code)) continue;
    assert(LEAGUES[code], `unknown league file: ${dir}/${file}`);
    const matches = JSON.parse(readFileSync(join(src, dir, file), "utf8")).matches ?? [];
    const scores = matches.map((m) => (Array.isArray(m.score) ? m.score : m.score?.ft)).filter((s) => s && Number.isInteger(s[0]) && Number.isInteger(s[1]));
    const clubs = new Set(matches.flatMap((m) => [m.team1, m.team2])).size;
    const n = scores.length, k = n / (clubs * (clubs - 1));
    // finished = every listed match has a score and the total is a whole number of full round-robins
    if (n < 50 || n !== matches.length || !Number.isInteger(k)) { skipped.push(`${dir}/${code} (${n}/${matches.length} scored, ${clubs} clubs)`); continue; }
    let h = 0, d = 0, a = 0, over = 0, btts = 0, hg = 0, ag = 0;
    for (const [x, y] of scores) {
      hg += x; ag += y;
      if (x > y) h++; else if (x < y) a++; else d++;
      if (x + y > 2) over++;
      if (x && y) btts++;
    }
    const pct = (v) => (100 * v / n).toFixed(1), avg = (v) => (v / n).toFixed(2);
    const [league, country] = LEAGUES[code];
    rows.push({ league, country, season: dir.replace("-", "/"), matches: n, home_win_pct: pct(h), draw_pct: pct(d), away_win_pct: pct(a), avg_goals: avg(hg + ag), over_2_5_pct: pct(over), btts_pct: pct(btts), home_goals_avg: avg(hg), away_goals_avg: avg(ag) });
  }
}
rows.sort((a, b) => a.country.localeCompare(b.country) || a.league.localeCompare(b.league) || a.season.localeCompare(b.season));

assert(rows.length > 0, "no rows");
for (const r of rows) {
  const id = `${r.country} ${r.league} ${r.season}`;
  assert(r.matches > 0, id);
  for (const k of COLS.slice(3)) assert(Number.isFinite(Number(r[k])), `${id} ${k}`);
  assert(Math.abs(Number(r.home_win_pct) + Number(r.draw_pct) + Number(r.away_win_pct) - 100) <= 0.2 + 1e-9, `${id} 1X2 sum`);
}
mkdirSync(new URL("data/", import.meta.url), { recursive: true });
writeFileSync(new URL("data/football_league_season_stats.csv", import.meta.url), [COLS, ...rows.map((r) => COLS.map((k) => r[k]))].map((l) => l.join(",")).join("\n") + "\n");
console.log(`skipped ${skipped.length}:\n${skipped.join("\n")}`);
console.log(`ok: ${rows.length} rows, ${new Set(rows.map((r) => `${r.country} ${r.league}`)).size} leagues, self-check passed`);
