
import { useEffect, useMemo, useReducer, useState } from "react";
import "./App.css";

const starterTransactions = [
  {
    id: crypto.randomUUID(),
    title: "Bus pass",
    amount: 450,
    type: "expense",
    category: "Travel",
    date: "2026-12-01",
  },
];

function transactionReducer(state, action) {
  switch (action.type) {
    case "ADD":
      return [...state, action.payload];

    case "EDIT":
      return state.map((item) =>
        item.id === action.payload.id ? action.payload : item
      );

    case "DELETE":
      return state.filter((item) => item.id !== action.payload);

    default:
      return state;
  }
}

function App() {
  const [transactions, dispatch] = useReducer(
    transactionReducer,
    [],
    () => {
      try {
        const saved = localStorage.getItem("react-expenses");
        return saved ? JSON.parse(saved) : starterTransactions;
      } catch {
        return starterTransactions;
      }
    }
  );

  const [form, setForm] = useState({
    title: "",
    amount: "",
    type: "expense",
    category: "Food",
    date: new Date().toISOString().slice(0, 10),
  });

  const [editingId, setEditingId] = useState(null);
  const [monthFilter, setMonthFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");

  useEffect(() => {
    localStorage.setItem("react-expenses", JSON.stringify(transactions));
  }, [transactions]);

  const totals = useMemo(() => {
    const income = transactions
      .filter((item) => item.type === "income")
      .reduce((sum, item) => sum + item.amount, 0);

    const expense = transactions
      .filter((item) => item.type === "expense")
      .reduce((sum, item) => sum + item.amount, 0);

    return { income, expense, balance: income - expense };
  }, [transactions]);

  const filteredTransactions = useMemo(() => {
    return transactions.filter((item) => {
      const matchesMonth =
        !monthFilter || item.date.startsWith(monthFilter);

      const matchesCategory =
        categoryFilter === "All" || item.category === categoryFilter;

      return matchesMonth && matchesCategory;
    });
  }, [transactions, monthFilter, categoryFilter]);

  const categoryTotals = useMemo(() => {
    return transactions
      .filter((item) => item.type === "expense")
      .reduce((result, item) => {
        result[item.category] =
          (result[item.category] || 0) + item.amount;
        return result;
      }, {});
  }, [transactions]);

  const maxCategoryAmount = Math.max(
    1,
    ...Object.values(categoryTotals)
  );

  function handleSubmit(event) {
    event.preventDefault();

    const amount = Number(form.amount);

    if (!form.title.trim()) {
      alert("Please enter a transaction title.");
      return;
    }

    if (!Number.isFinite(amount) || amount <= 0) {
      alert("Please enter a valid amount greater than zero.");
      return;
    }

    if (!form.category || !form.date) {
      alert("Please select a category and date.");
      return;
    }

    const transaction = {
      ...form,
      title: form.title.trim(),
      amount,
      id: editingId || crypto.randomUUID(),
    };

    dispatch({
      type: editingId ? "EDIT" : "ADD",
      payload: transaction,
    });

    setForm({
      title: "",
      amount: "",
      type: "expense",
      category: "Food",
      date: new Date().toISOString().slice(0, 10),
    });

    setEditingId(null);
  }

  function handleEdit(item) {
    setForm({
      title: item.title,
      amount: String(item.amount),
      type: item.type,
      category: item.category,
      date: item.date,
    });

    setEditingId(item.id);
  }

  function handleDelete(id) {
    if (window.confirm("Delete this transaction?")) {
      dispatch({ type: "DELETE", payload: id });
    }
  }

  return (
    <main className="app">
      <header className="header">
        <h1>Expense Tracker</h1>
        <p>Manage your income and expenses easily.</p>
      </header>

      <section className="summary">
        <div className="summary-card">
          <span>Total Income</span>
          <h2>₹{totals.income.toFixed(2)}</h2>
        </div>

        <div className="summary-card">
          <span>Total Expenses</span>
          <h2>₹{totals.expense.toFixed(2)}</h2>
        </div>

        <div className="summary-card">
          <span>Balance</span>
          <h2>₹{totals.balance.toFixed(2)}</h2>
        </div>
      </section>

      <section className="panel">
        <h2>{editingId ? "Edit Transaction" : "Add Transaction"}</h2>

        <form onSubmit={handleSubmit} className="transaction-form">
          <input
            type="text"
            placeholder="Transaction title"
            value={form.title}
            onChange={(event) =>
              setForm({ ...form, title: event.target.value })
            }
          />

          <input
            type="number"
            placeholder="Amount"
            min="0.01"
            step="0.01"
            value={form.amount}
            onChange={(event) =>
              setForm({ ...form, amount: event.target.value })
            }
          />

          <select
            value={form.type}
            onChange={(event) =>
              setForm({ ...form, type: event.target.value })
            }
          >
            <option value="expense">Expense</option>
            <option value="income">Income</option>
          </select>

          <select
            value={form.category}
            onChange={(event) =>
              setForm({ ...form, category: event.target.value })
            }
          >
            <option>Food</option>
            <option>Travel</option>
            <option>Shopping</option>
            <option>Bills</option>
            <option>Salary</option>
            <option>Other</option>
          </select>

          <input
            type="date"
            value={form.date}
            onChange={(event) =>
              setForm({ ...form, date: event.target.value })
            }
          />

          <button type="submit">
            {editingId ? "Update Transaction" : "Add Transaction"}
          </button>

          {editingId && (
            <button
              type="button"
              className="cancel-button"
              onClick={() => {
                setEditingId(null);
                setForm({
                  title: "",
                  amount: "",
                  type: "expense",
                  category: "Food",
                  date: new Date().toISOString().slice(0, 10),
                });
              }}
            >
              Cancel Edit
            </button>
          )}
        </form>
      </section>

      <section className="panel">
        <h2>Transaction History</h2>

        <div className="filters">
          <label>
            Filter by month
            <input
              type="month"
              value={monthFilter}
              onChange={(event) => setMonthFilter(event.target.value)}
            />
          </label>

          <label>
            Filter by category
            <select
              value={categoryFilter}
              onChange={(event) =>
                setCategoryFilter(event.target.value)
              }
            >
              <option>All</option>
              <option>Food</option>
              <option>Travel</option>
              <option>Shopping</option>
              <option>Bills</option>
              <option>Salary</option>
              <option>Other</option>
            </select>
          </label>
        </div>

        {filteredTransactions.length === 0 ? (
          <p className="empty">No transactions found.</p>
        ) : (
          <div className="transaction-list">
            {filteredTransactions.map((item) => (
              <div className="transaction-row" key={item.id}>
                <div>
                  <strong>{item.title}</strong>
                  <p>
                    {item.category} · {item.date} · {item.type}
                  </p>
                </div>

                <strong className={item.type}>
                  {item.type === "income" ? "+" : "-"}₹
                  {item.amount.toFixed(2)}
                </strong>

                <div className="row-actions">
                  <button onClick={() => handleEdit(item)}>Edit</button>
                  <button
                    className="delete-button"
                    onClick={() => handleDelete(item.id)}
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="panel">
        <h2>Expense by Category</h2>

        {Object.entries(categoryTotals).length === 0 ? (
          <p className="empty">No expense data available yet.</p>
        ) : (
          Object.entries(categoryTotals).map(([category, amount]) => (
            <div className="chart-item" key={category}>
              <div className="chart-label">
                <span>{category}</span>
                <strong>₹{amount.toFixed(2)}</strong>
              </div>

              <div className="chart-track">
                <div
                  className="chart-bar"
                  style={{
                    width: `${(amount / maxCategoryAmount) * 100}%`,
                  }}
                />
              </div>
            </div>
          ))
        )}
      </section>
    </main>
  );
}

export default App;
