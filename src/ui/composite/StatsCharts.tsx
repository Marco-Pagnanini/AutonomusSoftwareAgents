import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { groups, summary, percent, type Result } from '../../statsMath'
const colors = [1, 2, 4, 3, 5].map((i) => 'var(--cb-c' + i + ')')
const axis = { fontSize: 12, fill: 'var(--cb-faint)' }
const tip = {
  background: 'var(--cb-float)',
  borderRadius: 12,
  border: '1px solid var(--cb-line)',
  color: 'var(--cb-text)',
}

export function Figures({ items }: { items: [string, number | string, string, number[]][] }) {
  return (
    <section className="g12" aria-label="Key figures">
      {items.map(([name, value, note, bars], i) => (
        <article key={i} className={'stat-kpi cb-tile s3 land cb-' + ['sky', 'mint', 'lemon', 'coral'][i]}>
          <div>
            <h2 className="cb-muted sm">{name}</h2>
            <p className="fig">{value}</p>
            <p className="cb-faint sm">{note}</p>
          </div>
          <span aria-hidden>
            {bars.map((v, j) => (
              <i key={j} style={{ height: Math.max(3, (v / Math.max(1, ...bars)) * 100) + '%' }} />
            ))}
          </span>
        </article>
      ))}
    </section>
  )
}

export function Gauge({
  title,
  rate,
  lead,
  note,
}: {
  title: string
  rate: number
  lead: string
  note: string
}) {
  return (
    <section className="cb-ocean pad land s4">
      <h2 className="h">{title}</h2>
      <svg viewBox="0 0 240 136" className="stat-gauge" role="img" aria-label={percent(rate)}>
        <defs>
          <linearGradient id="stat-gradient">
            <stop stopColor={colors[1]} />
            <stop offset=".55" stopColor={colors[0]} />
            <stop offset="1" stopColor={colors[2]} />
          </linearGradient>
        </defs>
        {Array.from({ length: 31 }, (_, i) => (
          <path
            key={i}
            d="M10 125h6"
            transform={'rotate(' + i * 6 + ' 120 125)'}
            stroke="var(--cb-primary)"
            opacity=".6"
            strokeWidth="2"
          />
        ))}
        <path
          d="M30 125 A90 90 0 0 1 210 125"
          fill="none"
          stroke="var(--cb-well)"
          strokeWidth="16"
          strokeLinecap="round"
        />
        <path
          d="M30 125 A90 90 0 0 1 210 125"
          fill="none"
          stroke="url(#stat-gradient)"
          strokeWidth="16"
          pathLength="100"
          strokeDasharray={100 * rate + ' 100'}
          strokeLinecap="round"
        />
        <circle
          cx="30"
          cy="125"
          r="9"
          stroke="var(--cb-primary)"
          strokeWidth="3"
          fill="var(--cb-surface)"
          transform={'rotate(' + 180 * rate + ' 120 125)'}
        />
        <text x="120" y="108" fontSize="32" fill="currentColor" textAnchor="middle">
          {percent(rate)}
        </text>
        <text x="120" y="128" fontSize="11" fill="var(--cb-muted)" textAnchor="middle">
          {title === 'Overall progress' ? 'complete' : 'wins'}
        </text>
      </svg>
      <b style={{ marginTop: 'auto' }}>{lead}</b>
      <p className="cb-muted sm">{note}</p>
    </section>
  )
}

export function Ring({ title, values }: { title: string; values: { name: string; value: number }[] }) {
  return (
    <section className="cb-pane pad land s5">
      <h2 className="h">{title}</h2>
      <div className="stat-ring">
        <PieChart width={178} height={178}>
          <Pie
            data={values}
            dataKey="value"
            innerRadius={62}
            outerRadius={85}
            stroke="none"
            paddingAngle={2}
            isAnimationActive={false}
          >
            {values.map((_, i) => (
              <Cell key={i} fill={colors[i % colors.length]} />
            ))}
          </Pie>
          <text
            x="50%"
            y="50%"
            dominantBaseline="middle"
            textAnchor="middle"
            fill="var(--cb-text)"
            fontSize="26"
          >
            {values.reduce((n, r) => n + r.value, 0)}
          </text>
        </PieChart>
        <div>
          {values.map((v, i) => (
            <p className="row sm" key={i}>
              <i className="dot" style={{ background: colors[i % colors.length] }} />
              {v.name}
              <b style={{ marginLeft: 'auto' }}>{v.value}</b>
            </p>
          ))}
        </div>
      </div>
    </section>
  )
}

export function RateChart({ title, agent, rows }: { title: string; agent: string; rows: Result[] }) {
  const data = groups(rows, 12).map((g) => ({ name: g.name, wins: Math.round(summary(g.items).rate * 100) }))
  return (
    <section className="cb-pane pad land s8">
      <header className="row stat-title">
        <h2 className="h">{title}</h2>
        <span className="cb-faint sm">{agent} win rate, oldest to newest</span>
      </header>
      {!rows.length ? (
        <p className="stat-empty">The first results arrive when a comparison ends.</p>
      ) : (
        <ResponsiveContainer width="100%" height={265}>
          <BarChart data={data}>
            <CartesianGrid vertical={false} stroke="var(--cb-line-2)" strokeDasharray="4 4" />
            <XAxis dataKey="name" tick={axis} axisLine={false} tickLine={false} />
            <YAxis
              domain={[0, 100]}
              ticks={[0, 25, 50, 75, 100]}
              unit="%"
              width={44}
              tick={axis}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip contentStyle={tip} cursor={{ fill: 'var(--cb-well)' }} />
            <Bar
              dataKey="wins"
              name="Win rate"
              unit="%"
              fill={colors[1]}
              radius={[10, 10, 0, 0]}
              maxBarSize={56}
              isAnimationActive={false}
            >
              {data.map((_, i) => (
                <Cell key={i} fill={i === data.length - 1 ? colors[0] : colors[1]} />
              ))}
            </Bar>
            <ReferenceLine y={100 * summary(rows).rate} stroke={colors[2]} strokeDasharray="5 4" />
          </BarChart>
        </ResponsiveContainer>
      )}
    </section>
  )
}
