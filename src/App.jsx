
import { useEffect, useMemo, useReducer, useState } from "react";
import "./App.css";
const API_URL = "https://react-expense-tracker-7hy8.onrender.com/api/transactions";


function transactionReducer(state, action) {
  switch (action.type) {
    case "SET":
      return action.payload;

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
  []
);

const [loading, setLoading] = useState(true);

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
  async function fetchTransactions() {
    try {
      const response = await fetch(API_URL);

      if (!response.ok) {
        throw new Error("Failed to fetch transactions");
      }

      const data = await response.json();

      dispatch({
        type: "SET",
        payload: data.map((item) => ({
          ...item,
          id: item._id,
          date: item.date.slice(0, 10),
          amount: Number(item.amount),
        })),
      });
    } catch (error) {
      console.error("Error loading transactions:", error);
      alert("Unable to connect to backend. Check whether the server is running.");
    } finally {
      setLoading(false);
    }
  }

  fetchTransactions();
}, []);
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

  async function handleSubmit(event) {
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
  title: form.title.trim(),
  amount,
  type: form.type,
  category: form.category,
  date: form.date,
};

try {
  const response = await fetch(
    editingId ? `${API_URL}/${editingId}` : API_URL,
    {
      method: editingId ? "PUT" : "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(transaction),
    }
  );

  if (!response.ok) {
    throw new Error("Failed to save transaction");
  }

  const data = await response.json();

  const savedTransaction = {
    ...data,
    id: data._id,
    date: data.date.slice(0, 10),
    amount: Number(data.amount),
  };

  dispatch({
    type: editingId ? "EDIT" : "ADD",
    payload: savedTransaction,
  });
} catch (error) {
  console.error(error);
  alert("Unable to save transaction. Please check your backend.");
  return;
}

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

  async function handleDelete(id) {
  if (window.confirm("Delete this transaction?")) {
    try {
      const response = await fetch(`${API_URL}/${id}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        throw new Error("Failed to delete transaction");
      }

      dispatch({ type: "DELETE", payload: id });
    } catch (error) {
      console.error(error);
      alert("Unable to delete transaction.");
    }
  }
}

  return (
    <main className="app">
      {loading ? (
  <p className="empty">Loading transactions...</p>
) : (
  <>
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
      </>
)}
</main>
  );
}

export default App;
