
import { useEffect, useState } from "react";
import API from "../services/api";
import "./BudgetManagement.css";

function BudgetManagement({ transactions = [] }) {
    const [budgets, setBudgets] = useState([]);
    const [month, setMonth] = useState(
        new Date().toISOString().slice(0, 7)
    );
    const [category, setCategory] = useState("Food");
    const [monthlyLimit, setMonthlyLimit] = useState("");
    const [editingId, setEditingId] = useState(null);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const categories = [
        "Food",
        "Shopping",
        "Entertainment",
        "Travel",
        "Bills",
        "Health",
        "Education",
        "Other"
    ];

    useEffect(() => {
        fetchBudgets();
    }, [month]);

    const fetchBudgets = async () => {
        setLoading(true);
        try {
            const response = await API.get("/budgets", {
                params: { month }
            });
            setBudgets(response.data);
            setError("");
        } catch (err) {
            setError(
                err.response?.data?.detail ||
                "Could not load budgets. Check that the backend is running."
            );
        } finally {
            setLoading(false);
        }
    };

    const getSpent = (budgetCategory) => {
        return transactions
            .filter((transaction) =>
                transaction.type === "EXPENSE" &&
                transaction.category === budgetCategory &&
                transaction.transactionDate?.startsWith(month)
            )
            .reduce(
                (total, transaction) =>
                    total + Number(transaction.amount || 0),
                0
            );
    };

    const formatMoney = (amount) =>
        Number(amount).toLocaleString("en-IN", {
            style: "currency",
            currency: "INR",
            maximumFractionDigits: 2
        });

    const handleSubmit = async (event) => {
        event.preventDefault();
        setError("");

        const budgetData = {
            category,
            monthlyLimit: Number(monthlyLimit),
            month
        };

        try {
            if (editingId !== null) {
                await API.put(`/budgets/${editingId}`, budgetData);
            } else {
                await API.post("/budgets", budgetData);
            }

            resetForm();
            await fetchBudgets();
        } catch (err) {
            setError(
                err.response?.data?.detail ||
                err.response?.data?.message ||
                "Unable to save budget. Check for duplicate categories."
            );
        }
    };

    const resetForm = () => {
        setCategory("Food");
        setMonthlyLimit("");
        setEditingId(null);
    };

    const handleEdit = (budget) => {
        setEditingId(budget.id);
        setCategory(budget.category);
        setMonthlyLimit(String(budget.monthlyLimit));
    };

    const handleDelete = async (id) => {
        if (!window.confirm("Are you sure you want to delete this budget?")) {
            return;
        }

        try {
            await API.delete(`/budgets/${id}`);
            await fetchBudgets();
            if (editingId === id) resetForm();
        } catch (err) {
            setError("Unable to delete budget.");
        }
    };

    const totalBudget = budgets.reduce(
        (sum, budget) => sum + Number(budget.monthlyLimit),
        0
    );

    const totalSpent = budgets.reduce(
        (sum, budget) => sum + getSpent(budget.category),
        0
    );

    const remaining = totalBudget - totalSpent;

    return (
        <section className="budget-section" id="budgets">
            <div className="budget-heading">
                <div>
                    <h2>Budget Management</h2>
                    <p>Plan and control your monthly expenses.</p>
                </div>

                <input
                    type="month"
                    value={month}
                    onChange={(event) => setMonth(event.target.value)}
                />
            </div>

            {error && (
                <div className="budget-error">
                    {error}
                </div>
            )}

            <div className="budget-summary">
                <div className="budget-summary-card">
                    <span>Total Budget</span>
                    <h3>{formatMoney(totalBudget)}</h3>
                </div>

                <div className="budget-summary-card">
                    <span>Total Spent</span>
                    <h3>{formatMoney(totalSpent)}</h3>
                </div>

                <div className="budget-summary-card">
                    <span>Remaining</span>
                    <h3 className={remaining < 0 ? "negative" : ""}>
                        {formatMoney(remaining)}
                    </h3>
                </div>
            </div>

            <form className="budget-form" onSubmit={handleSubmit}>
                <h3>
                    {editingId !== null ? "Edit Budget" : "Create Monthly Budget"}
                </h3>

                <div className="budget-form-fields">
                    <select
                        value={category}
                        onChange={(event) => setCategory(event.target.value)}
                    >
                        {categories.map((item) => (
                            <option key={item} value={item}>
                                {item}
                            </option>
                        ))}
                    </select>

                    <input
                        type="number"
                        min="0.01"
                        step="0.01"
                        placeholder="Enter monthly limit"
                        value={monthlyLimit}
                        onChange={(event) =>
                            setMonthlyLimit(event.target.value)
                        }
                        required
                    />

                    <button type="submit">
                        {editingId !== null ? "Update Budget" : "Add Budget"}
                    </button>

                    {editingId !== null && (
                        <button
                            type="button"
                            className="budget-cancel"
                            onClick={resetForm}
                        >
                            Cancel
                        </button>
                    )}
                </div>
            </form>

            <div className="budget-list">
                <h3>Category Budgets</h3>

                {loading ? (
                    <p>Loading budgets...</p>
                ) : budgets.length === 0 ? (
                    <p className="budget-empty">
                        No budgets created for {month}. Add your first budget above.
                    </p>
                ) : (
                    budgets.map((budget) => {
                        const spent = getSpent(budget.category);
                        const limit = Number(budget.monthlyLimit);
                        const percentage = (spent / limit) * 100;
                        const progressWidth = Math.min(percentage, 100);

                        return (
                            <div className="budget-card" key={budget.id}>
                                <div className="budget-card-heading">
                                    <div>
                                        <h4>{budget.category}</h4>
                                        <p>
                                            {formatMoney(spent)} spent of{" "}
                                            {formatMoney(limit)}
                                        </p>
                                    </div>

                                    <strong>
                                        {percentage.toFixed(1)}%
                                    </strong>
                                </div>

                                <div className="budget-progress">
                                    <div
                                        className={
                                            percentage >= 100
                                                ? "budget-progress-fill over"
                                                : percentage >= 80
                                                ? "budget-progress-fill warning"
                                                : "budget-progress-fill"
                                        }
                                        style={{ width: `${progressWidth}%` }}
                                    />
                                </div>

                                <p className="budget-status">
                                    {percentage >= 100
                                        ? `Exceeded by ${formatMoney(spent - limit)}`
                                        : `${formatMoney(limit - spent)} remaining`}
                                </p>

                                <div className="budget-actions">
                                    <button
                                        type="button"
                                        onClick={() => handleEdit(budget)}
                                    >
                                        Edit
                                    </button>

                                    <button
                                        type="button"
                                        className="budget-delete"
                                        onClick={() => handleDelete(budget.id)}
                                    >
                                        Delete
                                    </button>
                                </div>
                            </div>
                        );
                    })
                )}
            </div>
        </section>
    );
}

export default BudgetManagement;
