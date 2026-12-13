import { useEffect, useRef, useState } from 'react';
import {
  Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import { CATEGORIES, CATEGORY_COLORS, fmt } from '../context/ExpenseContext.jsx';

const total = (list) => list.reduce((sum, t) => sum + Number(t.amount), 0);

// Counts smoothly to a new value; jumps straight there if motion is reduced
function AnimatedAmount({ value }) {
  const [shown, setShown] = useState(value);
  const current = useRef(value);

  useEffect(() => {
    const from = current.current;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce || from === value) {
      current.current = value;
      setShown(value);
      return;
    }
    const start = performance.now();
    let frame;
    const step = (now) => {
      const p = Math.min((now - start) / 600, 1);
      const v = from + (value - from) * (1 - Math.pow(1 - p, 3));
      current.current = v;
      setShown(v);
      if (p < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [value]);

  return fmt(shown);
}

function ChartCard({ title, hasData, children }) {
  return (
    <div className="rounded-lg border border-ink/10 bg-white p-5">
      <h3 className="mb-2 font-display text-lg">{title}</h3>
      {hasData ? (
        <ResponsiveContainer width="100%" height={230}>
          {children}
        </ResponsiveContainer>
      ) : (
        <p className="py-16 text-center text-sm text-ink/60">No expenses this month yet.</p>
      )}
    </div>
  );
}

export default function Dashboard({ transactions, activeTag, onSelectCategory }) {
  const income = total(transactions.filter((t) => t.type === 'income'));
  const expenses = total(transactions.filter((t) => t.type === 'expense'));
  const balance = income - expenses;

  const byCategory = CATEGORIES.map((name) => ({
    name,
    value: total(transactions.filter((t) => t.type === 'expense' && t.category === name)),
  })).filter((d) => d.value > 0);

  // Segments outside the active filter fade back
  const opacityFor = (name) => (activeTag === 'All' || activeTag === name ? 1 : 0.3);
  const handlePick = (d) => onSelectCategory((d.payload ?? d).name);

  const cards = [
    { label: 'Total income', value: income, tone: 'text-income' },
    { label: 'Total expenses', value: expenses, tone: 'text-expense' },
    { label: 'Monthly balance', value: balance, tone: 'text-ink' },
  ];

  return (
    <section className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-3">
        {cards.map((c) => (
          <div key={c.label} className="rounded-lg border border-ink/10 bg-white p-4">
            <p className="text-sm text-ink/60">{c.label}</p>
            <p className={`mt-1 text-2xl font-semibold ${c.tone}`}>
              <AnimatedAmount value={c.value} />
            </p>
          </div>
        ))}
      </div>

      {byCategory.length > 0 && (
        <p className="text-sm text-ink/60">Click a category in the charts to filter the list.</p>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <ChartCard title="Spending by category" hasData={byCategory.length > 0}>
          <BarChart data={byCategory}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#1b2a4133" />
            <XAxis dataKey="name" />
            <YAxis />
            <Tooltip formatter={(v) => fmt(v)} />
            <Bar dataKey="value" radius={[4, 4, 0, 0]} onClick={handlePick}>
              {byCategory.map((d) => (
                <Cell key={d.name} fill={CATEGORY_COLORS[d.name]} fillOpacity={opacityFor(d.name)} cursor="pointer" />
              ))}
            </Bar>
          </BarChart>
        </ChartCard>

        <ChartCard title="Share of spending" hasData={byCategory.length > 0}>
          <PieChart>
            <Pie data={byCategory} dataKey="value" nameKey="name" innerRadius={45} outerRadius={80}
              paddingAngle={2} onClick={handlePick}>
              {byCategory.map((d) => (
                <Cell key={d.name} fill={CATEGORY_COLORS[d.name]} fillOpacity={opacityFor(d.name)} cursor="pointer" />
              ))}
            </Pie>
            <Tooltip formatter={(v) => fmt(v)} />
            <Legend />
          </PieChart>
        </ChartCard>
      </div>
    </section>
  );
}
