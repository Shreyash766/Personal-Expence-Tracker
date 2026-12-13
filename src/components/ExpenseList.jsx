import { CATEGORIES, CATEGORY_COLORS, INCOME_CATEGORIES, fmt, useExpenses } from '../context/ExpenseContext.jsx';

const TAGS = ['All', ...new Set([...CATEGORIES, ...INCOME_CATEGORIES])];

export default function ExpenseList({ transactions, tag, onTagChange, onEdit }) {
  const { deleteTransaction, restoreTransaction, notify } = useExpenses();

  const visible = transactions
    .filter((t) => tag === 'All' || t.category === tag)
    .sort((a, b) => b.date.localeCompare(a.date));

  // Delete right away, with an Undo option in the toast instead of a confirm dialog
  const handleDelete = (t) => {
    deleteTransaction(t.id);
    notify('Entry deleted', { label: 'Undo', run: () => restoreTransaction(t) });
  };

  return (
    <section className="rounded-lg border border-ink/10 bg-white p-5">
      <h2 className="mb-3 font-display text-xl">Transactions</h2>

      <div className="mb-4 flex flex-wrap gap-2">
        {TAGS.map((t) => (
          <button key={t} type="button" onClick={() => onTagChange(t)} aria-pressed={tag === t}
            className={`rounded-full border px-3 py-1 text-sm transition-colors ${
              tag === t ? 'border-ink bg-ink text-paper' : 'border-ink/20 hover:bg-paper'
            }`}>
            {t}
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <p className="py-6 text-center text-sm text-ink/60">
          {tag === 'All' ? 'No entries here yet. Add one from the form.' : `No ${tag} entries this month.`}
        </p>
      ) : (
        <ul className="divide-y divide-ink/10">
          {visible.map((t) => (
            <li key={t.id} className="rise flex items-center justify-between gap-3 py-3">
              <div className="flex min-w-0 items-center gap-3">
                <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: CATEGORY_COLORS[t.category] }} />
                <div className="min-w-0">
                  <p className="truncate font-medium">
                    {t.category}
                    {t.note && <span className="font-normal text-ink/60"> · {t.note}</span>}
                  </p>
                  <p className="text-xs text-ink/60">{t.date}</p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-3 text-sm">
                <span className={`font-semibold ${t.type === 'income' ? 'text-income' : 'text-expense'}`}>
                  {t.type === 'income' ? '+' : '-'}
                  {fmt(t.amount)}
                </span>
                <button type="button" onClick={() => onEdit(t)} className="underline-offset-2 hover:underline">
                  Edit
                </button>
                <button type="button" onClick={() => handleDelete(t)}
                  className="text-expense underline-offset-2 hover:underline">
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
