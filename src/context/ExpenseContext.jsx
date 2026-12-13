import { createContext, useCallback, useContext, useEffect, useState } from 'react';

export const CATEGORIES = ['Food', 'Travel', 'Bills', 'Shopping', 'Other'];
export const INCOME_CATEGORIES = ['Salary', 'Freelance', 'Other'];
export const CATEGORY_COLORS = {
  Food: '#d9a441', Travel: '#2f6f8f', Bills: '#b4442e', Shopping: '#6b4f7a',
  Other: '#8a8a7a', Salary: '#0f766e', Freelance: '#3f8f5f',
};
export const CURRENCY = '₹';
export const today = () => new Date().toLocaleDateString('en-CA');
export const fmt = (n) =>
  (n < 0 ? '-' : '') +
  CURRENCY + Math.abs(n).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const STORAGE_KEY = 'expense-tracker:transactions';
const ExpenseContext = createContext(null);

export function ExpenseProvider({ children }) {
  const [transactions, setTransactions] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY)) ?? [];
    } catch {
      return [];
    }
  });
  const [toasts, setToasts] = useState([]);

  // Persist every change to LocalStorage
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
  }, [transactions]);

  const notify = useCallback((message, action) => {
    setToasts((prev) => [...prev, { id: `${Date.now()}-${Math.random()}`, message, action }]);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const value = {
    transactions,
    toasts,
    notify,
    dismissToast,
    addTransaction: (data) =>
      setTransactions((prev) => [
        { ...data, id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}` },
        ...prev,
      ]),
    updateTransaction: (id, data) =>
      setTransactions((prev) => prev.map((t) => (t.id === id ? { ...t, ...data } : t))),
    deleteTransaction: (id) => setTransactions((prev) => prev.filter((t) => t.id !== id)),
    restoreTransaction: (t) => setTransactions((prev) => [t, ...prev]),
  };

  return <ExpenseContext.Provider value={value}>{children}</ExpenseContext.Provider>;
}

export function useExpenses() {
  const ctx = useContext(ExpenseContext);
  if (!ctx) throw new Error('useExpenses must be used inside <ExpenseProvider>');
  return ctx;
}
