import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useTheme } from '@/app/providers/ThemeContext';

function useChartTheme() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  return {
    isDark,
    grid: isDark ? '#373D36' : '#D0D8B2',
    tick: isDark ? '#A7ADA3' : '#4E5846',
    tooltip: {
      backgroundColor: isDark ? '#292D28' : '#FFFDF5',
      borderColor: isDark ? '#373D36' : '#D0D8B2',
      borderRadius: '6px',
      color: isDark ? '#EAE7DE' : '#1B2117',
      fontSize: '12px',
      fontFamily: 'JetBrains Mono, monospace',
    },
    overall: isDark ? '#D5F36A' : '#385012',
    technical: isDark ? '#C77B55' : '#C46C45',
    aptitude: isDark ? '#B7D7A8' : '#4E8040',
    coding: isDark ? '#52685A' : '#8FA92A',
    targetBar: isDark ? '#373D36' : '#E8F0C9',
    primaryBar: isDark ? '#D5F36A' : '#84A81C',
    radarStroke: isDark ? '#D5F36A' : '#385012',
    radarFill: isDark ? '#D5F36A' : '#DDF477',
    pie: isDark
      ? ['#D5F36A', '#C77B55', '#52685A', '#B7D7A8', '#E4B76B']
      : ['#84A81C', '#C46C45', '#68A357', '#E3AE48', '#DDF477'],
  };
}

export function TrendLineChart({
  data,
}: {
  data: Array<{ label: string; overall: number; aptitude: number; technical: number; coding: number }>;
}) {
  const c = useChartTheme();
  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 16, left: -14, bottom: 0 }}>
          <CartesianGrid stroke={c.grid} strokeDasharray="3 3" strokeOpacity={0.65} />
          <XAxis dataKey="label" tick={{ fill: c.tick, fontSize: 11 }} axisLine={false} tickLine={false} />
          <YAxis domain={[0, 100]} tick={{ fill: c.tick, fontSize: 11 }} axisLine={false} tickLine={false} />
          <Tooltip contentStyle={c.tooltip} />
          <Legend wrapperStyle={{ fontSize: '12px', color: c.tick }} />
          <Line type="monotone" dataKey="overall" name="Overall" stroke={c.overall} strokeWidth={2.5} dot={{ r: 3 }} />
          <Line type="monotone" dataKey="technical" name="Technical" stroke={c.technical} strokeWidth={2} dot={false} />
          <Line type="monotone" dataKey="aptitude" name="Aptitude" stroke={c.aptitude} strokeWidth={2} dot={false} />
          <Line type="monotone" dataKey="coding" name="Coding" stroke={c.coding} strokeWidth={2} dot={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ModuleComparisonBarChart({
  data,
}: {
  data: Array<{ module: string; score: number; target: number }>;
}) {
  const c = useChartTheme();
  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 16, left: -14, bottom: 0 }}>
          <CartesianGrid stroke={c.grid} strokeDasharray="3 3" strokeOpacity={0.55} vertical={false} />
          <XAxis dataKey="module" tick={{ fill: c.tick, fontSize: 11 }} axisLine={false} tickLine={false} />
          <YAxis domain={[0, 100]} tick={{ fill: c.tick, fontSize: 11 }} axisLine={false} tickLine={false} />
          <Tooltip contentStyle={c.tooltip} />
          <Bar dataKey="score" name="Current (%)" fill={c.primaryBar} radius={[4, 4, 0, 0]} maxBarSize={36} />
          <Bar dataKey="target" name="Benchmark (%)" fill={c.targetBar} radius={[4, 4, 0, 0]} maxBarSize={36} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function CompetencyRadarChart({ data }: { data: Array<{ skill: string; value: number }> }) {
  const c = useChartTheme();
  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <RadarChart data={data} outerRadius="72%">
          <PolarGrid stroke={c.grid} />
          <PolarAngleAxis dataKey="skill" tick={{ fill: c.tick, fontSize: 11 }} />
          <PolarRadiusAxis domain={[0, 100]} tick={{ fill: c.tick, fontSize: 10 }} />
          <Tooltip contentStyle={c.tooltip} />
          <Radar name="Readiness" dataKey="value" stroke={c.radarStroke} fill={c.radarFill} fillOpacity={c.isDark ? 0.22 : 0.48} />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ActivityPieChart({ data }: { data: Array<{ name: string; value: number }> }) {
  const c = useChartTheme();
  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie data={data} dataKey="value" nameKey="name" cx="50%" cy="46%" innerRadius={50} outerRadius={80} paddingAngle={3}>
            {data.map((entry, idx) => (
              <Cell key={entry.name} fill={c.pie[idx % c.pie.length]} />
            ))}
          </Pie>
          <Tooltip contentStyle={c.tooltip} />
          <Legend wrapperStyle={{ fontSize: '12px', color: c.tick }} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
