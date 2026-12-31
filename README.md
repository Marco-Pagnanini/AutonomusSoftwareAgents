# ASA simulator

Local experiment manager for [Deliveroo.js](https://github.com/unitn-ASA/Deliveroo.js). Each match launches the unmodified backend 3.0.7 on its own port. The React viewer renders observed states with Three.js or SVG. Replays use recorded frames.

## Run on macOS

Use Node 22.14 or newer in the Node 22 series and pnpm 10.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open [the agent picker](http://127.0.0.1:5173). Leave the terminal running. Use a trusted network because the upstream game server listens on all interfaces. ASA itself binds to loopback.

Choose a saved agent to open its dashboard. Switch versions in the sidebar or click the ASA logo to return to the picker. Archived versions are available for historical analysis only. The dashboard shows results from the selected version’s perspective, with separate head-to-head and independent views. Analytics remains the shared leaderboard.

1. Choose **New Simulation** and select two different agent versions. Greedy and Random are bundled baselines. Try a short run with one or two parallel games first.
2. Select maps, the comparison count **per map** and duration in seconds. Direct comparisons run one duel each. Independent comparisons run A and B separately with the same scenario and different random draws.
3. Open a match to switch between 3D and 2D, seek the timeline or inspect the built-in bots' decisions. The Brain graph displays their instrumented rules and choices. External agents currently provide game states only.
4. Open **Report** for PDF, CSV, JSON, SVG or PNG. Draws count towards the denominator. Failed matches and incomplete pairs are excluded from win rates.

Use **Maps → Import JSON** for a complete Deliveroo.js game with a unique title. For an example, open JSON on a bundled map. Keep tile spacing intact.

## External agents

Register trusted code locally. It runs with your user account and environment. Prepare a dedicated source directory without secrets, install its dependencies there and run the following from the ASA root.

```sh
pnpm agent "Example BDI" ../my-agent index.ts
```

Choose **Refresh agents**. The JS or TS entry must use HOST, TOKEN and NAME from the environment to connect to the assigned server. Repeat registration after edits. Source snapshots include JS, TS, JSON, TXT, Markdown, PDDL and YAML. Hidden files are excluded and node_modules remains linked. Dependency changes or remote model updates can affect subsequent runs. Built-in source is versioned by content on refresh.

## Storage and limits

Local versions, compressed replays and SQLite data live in the ignored .asa directory. Queue pause lets active games finish. After a server restart, resume a paused series to rerun interrupted matches from the beginning. An individual pause suspends local processes on macOS or Linux. Remote calls continue and prolonged pauses can disrupt connections. External agents may act as soon as they connect. No deterministic seed is available.

The runner samples the latest observer state roughly every 50 ms, retains active replays in memory and compresses each completed replay. Check resource use before large batches. The viewer covers terrain, players, crates and parcels. Special plugin effects may not be visible.

## Development

- pnpm test runs Vitest, including real local game processes.
- pnpm build checks TypeScript and bundles the web app. Run the server separately for API access.
- server/ contains scheduling, SQLite persistence, process management and the two baselines.
- src/ui/base/ holds shared controls. src/ui/composite/ holds boards, graphs, setup and reports. src/token.css defines themes.
- src/api.ts bridges Socket.IO and TanStack Query.
- docs/simulatore.md contains the original design notes and upstream source map. Some proposals are still open.
