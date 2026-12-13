import { useEffect, useState } from 'react';
import Dashboard from './components/Dashboard.jsx';
import ExpenseForm from './components/ExpenseForm.jsx';
import ExpenseList from './components/ExpenseList.jsx';
import Toasts from './components/Toasts.jsx';
import { useExpenses } from './context/ExpenseContext.jsx';

export default function App() {
  const { transactions } = useExpenses();
  const [month, setMonth] = useState(() => new Date().toLocaleDateString('en-CA').slice(0, 7));
  const [editing, setEditing] = useState(null);
  const [tag, setTag] = useState('All');

  const monthly = transactions.filter((t) => t.date.startsWith(month));

  // Clicking the active category again clears the filter
  const selectCategory = (name) => setTag((prev) => (prev === name ? 'All' : name));

  // Keyboard shortcuts: N starts a new entry, Esc cancels an edit
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setEditing(null);
        return;
      }
      const typing = e.target.matches?.('input, select, textarea');
      if (e.key.toLowerCase() === 'n' && !typing && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        setEditing(null);
        requestAnimationFrame(() => document.getElementById('amount')?.focus());
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className="min-h-screen">
      <header className="bg-ink text-paper">
        <div className="mx-auto flex max-w-6xl flex-wrap items-end justify-between gap-3 px-4 py-5">
          <div>
            <h1 className="font-display text-2xl">Personal Expense Tracker</h1>
            <p className="text-xs text-paper/70">Press N to add an entry</p>
          </div>
          <label className="flex items-center gap-2 text-sm">
            Month
            <input
              type="month"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              className="rounded-md bg-paper px-2 py-1 text-ink focus:outline-none focus:ring-2 focus:ring-ochre"
            />
          </label>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl gap-6 p-4 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Dashboard transactions={monthly} activeTag={tag} onSelectCategory={selectCategory} />
          <ExpenseList transactions={monthly} tag={tag} onTagChange={setTag} onEdit={setEditing} />
        </div>
        <aside className="lg:sticky lg:top-4 lg:self-start">
          <ExpenseForm
            key={editing?.id ?? 'new'}
            editing={editing}
            onDone={() => setEditing(null)}
          />
        </aside>
      </main>

      <Toasts />
    </div>
  );
}
