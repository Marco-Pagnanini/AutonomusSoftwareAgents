# ASA simulator

Local experiment manager for [Deliveroo.js](https://github.com/unitn-ASA/Deliveroo.js), built for the Autonomous Software Agents course at the University of Trento. Pick two agents, choose the maps and run many matches in parallel. ASA then shows who wins, by how much and why.

Matches run on the real game. Each one launches the unmodified Deliveroo.js backend 3.0.7 on its own port. ASA starts the agents, records what happens and draws it with its own React viewer.

![A recorded match in the 3D viewer](docs/screenshots/match-3d.webp)

**Contents:** [Quick start](#quick-start) · [Screens](#screens) · [Reading the results](#reading-the-results) · [Add your own agent](#add-your-own-agent) · [Storage and limits](#storage-and-limits) · [Development](#development)

## Quick start

You need macOS, Node 22.14 or newer in the Node 22 series and pnpm 10.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open <http://127.0.0.1:5173> and leave the terminal running.

> [!WARNING]
> Use a trusted network. ASA itself binds to loopback, but the upstream game server listens on all interfaces.

Your first simulation:

1. Click **New Simulation** and pick two agents. Greedy and Random are included.
2. Select one or more maps, then start with one or two parallel matches.
3. Click **Start simulation** and open a match to watch it live or replay it.
4. Open the **Report** tab to export the results.

## Screens

The screenshots show Greedy against Random on the nine included maps, with one 180-second match per map.

### Choose an agent

The start page lists the available agents. Older versions stay in the archive, for reviewing past results only.

![Start page with the agent picker](docs/screenshots/launch.webp)

### Dashboard

Everything about one agent: wins, draws, losses, average points and results by map and by opponent. Change agent from the menu in the sidebar, or click the ASA logo to return to the start page.

![Dashboard of the Greedy agent](docs/screenshots/dashboard.webp)

### New simulation

Choose the two agents, the comparison mode, the maps, the number of comparisons **per map** and the match duration. The total number of matches and the minimum play time update as you go.

![New simulation form](docs/screenshots/new-simulation.webp)

### Inside a simulation

| Overview | Matches |
| --- | --- |
| ![Simulation overview](docs/screenshots/overview.webp) | ![Match list with final scores](docs/screenshots/matches.webp) |
| Win rate, average points and the latest matches. | Every match with its map and score. Filter by map or status. |

| Statistics | Report |
| --- | --- |
| ![Simulation statistics](docs/screenshots/statistics.webp) | ![Report with export buttons](docs/screenshots/report.webp) |
| Win rate over time, outcomes, score distribution and time spent on each tile. | Set a title and author, then export PDF, CSV or JSON. The chart exports as SVG or PNG. |

### Match viewer

Watch a match live or replay it at 1×, 2× or 4×. Drag the timeline to any moment. The 3D view at the top of this page can be rotated and zoomed. The 2D view shows the same moment from above.

![The same match in 2D](docs/screenshots/match-2d.webp)

### Brain

Shows what an agent knew, which options it had and which one it chose, one decision at a time. Greedy and Random publish these decisions. External agents currently provide game states only.

![Brain graph of a single decision](docs/screenshots/match-brain.webp)

The **Brain** page in the sidebar opens this view for any recorded or live match.

![Brain page with the match selectors](docs/screenshots/brain-picker.webp)

### Maps and agents

| Maps | Agents |
| --- | --- |
| ![Map library](docs/screenshots/maps.webp) | ![Agent list](docs/screenshots/agents.webp) |
| Nine maps are included. **Import JSON** adds a complete Deliveroo.js game with a unique title. Open **JSON** on an included map for an example, and keep the tile spacing intact. | The current versions, plus the command for registering your own. |

### Analytics and reports

| Analytics | Reports |
| --- | --- |
| ![Leaderboard of all agents](docs/screenshots/analytics.webp) | ![List of simulation reports](docs/screenshots/reports.webp) |
| Leaderboard of all agent versions, with win rate by map. | One summary per simulation, with a link to its full report. |

### Themes, settings and mobile

| Dark theme | Settings | Mobile |
| --- | --- | --- |
| ![Dashboard in the dark theme](docs/screenshots/dashboard-dark.webp) | ![Settings page](docs/screenshots/settings.webp) | <img src="docs/screenshots/mobile.webp" alt="Dashboard at phone width" width="200"> |
| Switch with the icon next to the logo. | Four palettes and the default number of parallel matches. | The layout adapts to narrow windows. |

## Reading the results

**Comparison modes**

| Mode | How it is played | What it tells you |
| --- | --- | --- |
| Head-to-head | Both agents share one match and compete for the same parcels. | Who wins when they get in each other's way. |
| Independent | Each agent plays alone on the same map, in its own match. The two scores are then compared. | How well each agent performs without an opponent. |

**Metrics**

- **Points** are the total value of the parcels delivered before time runs out.
- **Win rate** counts draws in the total, so 8 wins and 1 draw in 9 matches is 89%.
- **95% confidence interval** is the plausible range for the true win rate. More matches make it narrower.
- **Lead over opponent** is the average difference in points.

Failed matches and incomplete pairs are excluded.

Average points mix maps with very different scores, so check the table by map as well. Deliveroo.js places agents and parcels at random and has no fixed seed. A single match per map can be down to luck, so use many comparisons before drawing conclusions.

## Add your own agent

> [!CAUTION]
> Register only code you trust. It runs with your user account and environment.

1. Put the agent in its own folder, without secrets, and install its dependencies there.
2. Make its JS or TS entry file connect using the `HOST`, `TOKEN` and `NAME` environment variables.
3. From the ASA folder, run:

   ```sh
   pnpm agent "Example BDI" ../my-agent index.ts
   ```

4. In ASA, open **Agents** and click **Refresh agents**.

Repeat steps 3 and 4 after each edit to create a new version. ASA copies JS, TS, JSON, TXT, Markdown, PDDL and YAML files. Hidden files are excluded and `node_modules` stays linked, so dependency changes or remote model updates can affect later runs. The included agents get a new version when their source changes.

## Storage and limits

- **Data:** agent versions, compressed replays and the SQLite database live in `.asa/`, which Git ignores.
- **Pausing a simulation:** matches already running are allowed to finish. After a server restart, resume the simulation to rerun interrupted matches from the beginning.
- **Pausing one match:** this suspends its local processes on macOS or Linux. Remote calls continue, and long pauses can disrupt connections.
- **Start time:** external agents may act as soon as they connect.
- **Resources:** the game state is sampled about every 50 ms and active replays stay in memory. Check memory use before starting large batches.
- **Viewer:** it draws terrain, players, crates and parcels. Special plugin effects may not appear.

## Development

| Command | Purpose |
| --- | --- |
| `pnpm dev` | Start the server and the web app. |
| `pnpm test` | Run the tests, including real local matches. |
| `pnpm build` | Check TypeScript and bundle the web app. The server runs separately. |

```text
server/             Scheduling, match processes, SQLite storage and the two included agents
src/pages/          One file per page
src/layout/         Shared page layouts
src/ui/base/        Simple controls
src/ui/composite/   Boards, graphs, setup and reports
src/api.ts          Connects Socket.IO to TanStack Query
src/token.css       Theme colours
docs/simulatore.md  Original design notes, in Italian
```

Built with TypeScript, React, React Router, TanStack Query, Ant Design, Three.js, Recharts, Fastify, Socket.IO and SQLite.
