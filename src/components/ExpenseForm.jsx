import { useEffect, useRef, useState } from 'react';
import { CATEGORIES, INCOME_CATEGORIES, today, useExpenses } from '../context/ExpenseContext.jsx';

const inputCls =
  'w-full rounded-md border border-ink/20 bg-white px-3 py-2 transition-shadow focus:outline-none focus:ring-2 focus:ring-ochre';

const blank = () => ({ type: 'expense', category: 'Food', amount: '', date: today(), note: '' });

export default function ExpenseForm({ editing, onDone }) {
  const { addTransaction, updateTransaction, notify } = useExpenses();
  const [form, setForm] = useState(() => editing ?? blank());
  const formRef = useRef(null);
  const categories = form.type === 'income' ? INCOME_CATEGORIES : CATEGORIES;

  // Opening an entry for editing brings the form into view and focuses the amount
  useEffect(() => {
    if (!editing) return;
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    document.getElementById('amount')?.focus();
  }, [editing]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((f) =>
      name === 'type'
        ? { ...f, type: value, category: value === 'income' ? INCOME_CATEGORIES[0] : CATEGORIES[0] }
        : { ...f, [name]: value }
    );
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const data = { ...form, amount: Number(form.amount) };
    if (!(data.amount > 0)) return;
    if (editing) {
      updateTransaction(editing.id, data);
      notify('Entry updated');
    } else {
      addTransaction(data);
      notify('Entry added');
    }
    setForm(blank());
    onDone?.();
  };

  return (
    <form ref={formRef} onSubmit={handleSubmit} className="space-y-3 rounded-lg border border-ink/10 bg-white p-5">
      <h2 className="font-display text-xl">{editing ? 'Edit entry' : 'New entry'}</h2>

      <div className="grid grid-cols-2 gap-3">
        <select name="type" value={form.type} onChange={handleChange} className={inputCls}>
          <option value="expense">Expense</option>
          <option value="income">Income</option>
        </select>
        <select name="category" value={form.category} onChange={handleChange} className={inputCls}>
          {categories.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <input id="amount" name="amount" type="number" min="0" step="0.01" placeholder="Amount"
          required value={form.amount} onChange={handleChange} className={inputCls} />
        <input name="date" type="date" required value={form.date} onChange={handleChange} className={inputCls} />
      </div>

      <input name="note" placeholder="Note (optional)" value={form.note} onChange={handleChange} className={inputCls} />

      <div className="flex gap-2 pt-1">
        <button type="submit" className="flex-1 rounded-md bg-ink py-2 font-medium text-paper transition-opacity hover:opacity-90">
          {editing ? 'Save changes' : 'Add entry'}
        </button>
        {editing && (
          <button type="button" onClick={onDone} className="rounded-md border border-ink/20 px-4 py-2 hover:bg-paper">
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
