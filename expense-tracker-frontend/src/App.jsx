
import Auth from "./components/Auth.jsx";
import { useEffect, useMemo, useState } from "react";
import API from "./services/api";
import BudgetManagement from "./components/BudgetManagement";

import {
    PieChart,
    Pie,
    Cell,
    Tooltip,
    Legend,
    ResponsiveContainer,
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid
} from "recharts";

import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";

import "./App.css";

const CATEGORIES = [
    "Bills", "Education", "Entertainment", "Food",
    "Health", "Other", "Salary", "Shopping", "Travel"
];

const COLORS = [
    "#6366f1", "#14b8a6", "#f59e0b", "#ef4444",
    "#8b5cf6", "#06b6d4", "#ec4899", "#84cc16", "#f97316"
];

const EMPTY_FORM = {
    title: "",
    amount: "",
    type: "EXPENSE",
    category: "Food",
    transactionDate: new Date().toISOString().slice(0, 10),
    description: ""
};

function formatMoney(amount) {
    return Number(amount || 0).toLocaleString("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2
    });
}

function App() {
    const [isAuthenticated, setIsAuthenticated] = useState(
        !!localStorage.getItem("token")
    );

    const [user, setUser] = useState(() => {
        try {
            return JSON.parse(localStorage.getItem("user") || "null");
        } catch {
            return null;
        }
    });

    const [selectedReportMonth, setSelectedReportMonth] = useState(
        `${new Date().getFullYear()}-${String(
            new Date().getMonth() + 1
        ).padStart(2, "0")}`
    );

    const [transactions, setTransactions] = useState([]);
    const [activePage, setActivePage] = useState("Dashboard");

    const [formData, setFormData] = useState(EMPTY_FORM);
    const [editingId, setEditingId] = useState(null);

    const [searchTerm, setSearchTerm] = useState("");
    const [filterType, setFilterType] = useState("ALL");
    const [filterCategory, setFilterCategory] = useState("ALL");
    const [filterDate, setFilterDate] = useState("");

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    // LOGIN SUCCESS
    const handleAuthSuccess = (data) => {
        if (!data || !data.token) {
            alert("Login response did not contain a token. Please check LoginResponse.");
            return;
        }

        localStorage.setItem("token", data.token);
        localStorage.setItem("user", JSON.stringify(data));

        setUser(data);
        setIsAuthenticated(true);
        setActivePage("Dashboard");
    };

    // LOGOUT
    const handleLogout = () => {
        localStorage.removeItem("token");
        localStorage.removeItem("user");

        setIsAuthenticated(false);
        setUser(null);
        setTransactions([]);
        setActivePage("Dashboard");
        setError("");
    };

    // FETCH TRANSACTIONS
    const fetchTransactions = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await API.get("/transactions");

            setTransactions(
                Array.isArray(response.data) ? response.data : []
            );
        } catch (err) {
            console.error("Fetch error:", err);

            if (err.response?.status === 401 || err.response?.status === 403) {
                handleLogout();
                alert("Your session has expired. Please log in again.");
                return;
            }

            setError(
                "Unable to load transactions. Check your backend and authentication."
            );
        } finally {
            setLoading(false);
        }
    };

    // LOAD DASHBOARD AFTER LOGIN
    useEffect(() => {
        if (isAuthenticated) {
            fetchTransactions();
        }
    }, [isAuthenticated]);

    // FORM INPUT HANDLING
    const handleInputChange = (e) => {
        const { name, value } = e.target;

        setFormData((previous) => ({
            ...previous,
            [name]: value
        }));
    };

    // ADD OR UPDATE TRANSACTION
    const handleSubmit = async (e) => {
        e.preventDefault();

        if (
            !formData.title.trim() ||
            !formData.amount ||
            Number(formData.amount) <= 0 ||
            !formData.transactionDate
        ) {
            alert("Please enter a valid title, amount and date.");
            return;
        }

        const transactionData = {
            ...formData,
            title: formData.title.trim(),
            amount: Number(formData.amount),
            type: formData.type.toUpperCase()
        };

        try {
            if (editingId !== null) {
                await API.put(
                    `/transactions/${editingId}`,
                    transactionData
                );
                alert("Transaction updated successfully!");
            } else {
                await API.post("/transactions", transactionData);
                alert("Transaction added successfully!");
            }

            setFormData(EMPTY_FORM);
            setEditingId(null);

            await fetchTransactions();
            setActivePage("Transactions");
        } catch (err) {
            console.error("Save error:", err);
            alert(
                err.response?.data?.message ||
                "Unable to save transaction. Please check your backend."
            );
        }
    };

    // EDIT TRANSACTION
    const handleEdit = (transaction) => {
        setFormData({
            title: transaction.title || "",
            amount: transaction.amount || "",
            type: String(transaction.type || "EXPENSE").toUpperCase(),
            category: transaction.category || "Other",
            transactionDate: String(
                transaction.transactionDate || ""
            ).slice(0, 10),
            description: transaction.description || ""
        });

        setEditingId(transaction.id);
        setActivePage("Add Transaction");

        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    // CANCEL EDIT
    const cancelEdit = () => {
        setFormData(EMPTY_FORM);
        setEditingId(null);
    };

    // DELETE TRANSACTION
    const handleDelete = async (id) => {
        const confirmed = window.confirm(
            "Are you sure you want to delete this transaction?"
        );

        if (!confirmed) return;

        try {
            await API.delete(`/transactions/${id}`);
            alert("Transaction deleted successfully!");
            await fetchTransactions();
        } catch (err) {
            console.error("Delete error:", err);
            alert("Unable to delete transaction.");
        }
    };

    // FILTER TRANSACTIONS
    const filteredTransactions = useMemo(() => {
        return transactions.filter((item) => {
            const search = searchTerm.toLowerCase();

            const matchesSearch =
                String(item.title || "").toLowerCase().includes(search) ||
                String(item.description || "").toLowerCase().includes(search);

            const matchesType =
                filterType === "ALL" ||
                String(item.type || "").toUpperCase() === filterType;

            const matchesCategory =
                filterCategory === "ALL" ||
                item.category === filterCategory;

            const matchesDate =
                !filterDate ||
                String(item.transactionDate || "").slice(0, 10) === filterDate;

            return matchesSearch && matchesType && matchesCategory && matchesDate;
        });
    }, [transactions, searchTerm, filterType, filterCategory, filterDate]);

    // MONTHLY REPORT DATA
    const reportTransactions = useMemo(() => {
        return transactions.filter((item) =>
            String(item.transactionDate || "").startsWith(selectedReportMonth)
        );
    }, [transactions, selectedReportMonth]);

    const reportIncome = reportTransactions
        .filter((item) => String(item.type).toUpperCase() === "INCOME")
        .reduce((total, item) => total + Number(item.amount || 0), 0);

    const reportExpenses = reportTransactions
        .filter((item) => String(item.type).toUpperCase() === "EXPENSE")
        .reduce((total, item) => total + Number(item.amount || 0), 0);

    const reportSavings = reportIncome - reportExpenses;

    const reportSavingsRate = reportIncome > 0
        ? ((reportSavings / reportIncome) * 100).toFixed(1)
        : "0.0";

    const reportCategoryData = reportTransactions
        .filter((item) => String(item.type).toUpperCase() === "EXPENSE")
        .reduce((result, item) => {
            const category = item.category || "Other";
            result[category] = (result[category] || 0) + Number(item.amount || 0);
            return result;
        }, {});

    const reportHighestCategory = Object.entries(reportCategoryData)
        .sort((a, b) => b[1] - a[1])[0];

    // RESET FILTERS
    const resetFilters = () => {
        setSearchTerm("");
        setFilterType("ALL");
        setFilterCategory("ALL");
        setFilterDate("");
    };

    // DASHBOARD CALCULATIONS
    const totalIncome = transactions
        .filter((item) => String(item.type).toUpperCase() === "INCOME")
        .reduce((total, item) => total + Number(item.amount || 0), 0);

    const totalExpenses = transactions
        .filter((item) => String(item.type).toUpperCase() === "EXPENSE")
        .reduce((total, item) => total + Number(item.amount || 0), 0);

    const netBalance = totalIncome - totalExpenses;

    const savingsRate = totalIncome > 0
        ? ((netBalance / totalIncome) * 100).toFixed(1)
        : "0.0";

    // CATEGORY ANALYTICS
    const categoryData = useMemo(() => {
        const categoryTotals = {};

        transactions
            .filter((item) => String(item.type).toUpperCase() === "EXPENSE")
            .forEach((item) => {
                const category = item.category || "Other";
                categoryTotals[category] =
                    (categoryTotals[category] || 0) + Number(item.amount || 0);
            });

        return Object.entries(categoryTotals).map(([name, value]) => ({
            name,
            value
        }));
    }, [transactions]);

    const highestCategory = categoryData.length > 0
        ? [...categoryData].sort((a, b) => b.value - a.value)[0]
        : null;

    // MONTHLY ANALYTICS
    const monthlyData = useMemo(() => {
        const monthlyTotals = {};

        transactions.forEach((item) => {
            const date = String(item.transactionDate || "");
            const month = date.slice(0, 7);

            if (!month) return;

            if (!monthlyTotals[month]) {
                monthlyTotals[month] = { month, income: 0, expenses: 0 };
            }

            if (String(item.type).toUpperCase() === "INCOME") {
                monthlyTotals[month].income += Number(item.amount || 0);
            } else {
                monthlyTotals[month].expenses += Number(item.amount || 0);
            }
        });

        return Object.values(monthlyTotals)
            .sort((a, b) => a.month.localeCompare(b.month))
            .map((item) => ({
                ...item,
                month: new Date(`${item.month}-01T00:00:00`).toLocaleDateString(
                    "en-IN",
                    { month: "short", year: "2-digit" }
                )
            }));
    }, [transactions]);

    // EXPORT FILTERED TRANSACTIONS TO CSV
    const exportTransactions = () => {
        if (filteredTransactions.length === 0) {
            alert("No transactions available to export!");
            return;
        }

        const headers = [
            "Title", "Amount", "Type", "Category", "Date", "Description"
        ];

        const rows = filteredTransactions.map((item) => [
            item.title, item.amount, item.type, item.category,
            item.transactionDate, item.description || ""
        ]);

        const csvContent = [headers, ...rows]
            .map((row) => row.map((value) =>
                `"${String(value ?? "").replace(/"/g, '""')}"`
            ).join(","))
            .join("\r\n");

        const blob = new Blob(["\uFEFF" + csvContent], {
            type: "text/csv;charset=utf-8;"
        });

        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = "SpendWise_Transactions.csv";
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    };

    // EXPORT FINANCIAL REPORT AS PDF
    const exportPDF = () => {
        if (filteredTransactions.length === 0) {
            alert("No transactions available to export!");
            return;
        }

        const doc = new jsPDF();

        const pdfIncome = filteredTransactions
            .filter((item) => String(item.type || "").toUpperCase() === "INCOME")
            .reduce((total, item) => total + Number(item.amount || 0), 0);

        const pdfExpenses = filteredTransactions
            .filter((item) => String(item.type || "").toUpperCase() === "EXPENSE")
            .reduce((total, item) => total + Number(item.amount || 0), 0);

        const pdfBalance = pdfIncome - pdfExpenses;
        const pdfSavingsRate = pdfIncome > 0
            ? ((pdfBalance / pdfIncome) * 100).toFixed(1)
            : "0.0";

        doc.setFontSize(22);
        doc.setFont("helvetica", "bold");
        doc.text("SpendWise Financial Report", 14, 20);

        doc.setFontSize(10);
        doc.setFont("helvetica", "normal");
        doc.text(`Generated on: ${new Date().toLocaleDateString("en-IN")}`, 14, 29);

        doc.setFontSize(14);
        doc.setFont("helvetica", "bold");
        doc.text("Financial Summary", 14, 42);

        doc.setFontSize(11);
        doc.setFont("helvetica", "normal");
        doc.text(`Total Income: Rs. ${pdfIncome.toFixed(2)}`, 14, 52);
        doc.text(`Total Expenses: Rs. ${pdfExpenses.toFixed(2)}`, 14, 60);
        doc.text(`Net Balance: Rs. ${pdfBalance.toFixed(2)}`, 14, 68);
        doc.text(`Savings Rate: ${pdfSavingsRate}%`, 14, 76);

        doc.setFontSize(14);
        doc.setFont("helvetica", "bold");
        doc.text("Transaction History", 14, 90);

        const tableRows = filteredTransactions.map((item) => [
            item.title || "",
            `Rs. ${Number(item.amount || 0).toFixed(2)}`,
            item.type || "",
            item.category || "",
            String(item.transactionDate || "").slice(0, 10),
            item.description || ""
        ]);

        autoTable(doc, {
            startY: 96,
            head: [["Title", "Amount", "Type", "Category", "Date", "Description"]],
            body: tableRows,
            theme: "grid",
            styles: { fontSize: 8, cellPadding: 3, overflow: "linebreak" },
            headStyles: { fillColor: [81, 70, 229], textColor: 255 },
            margin: { left: 14, right: 14 }
        });

        const pageCount = doc.internal.getNumberOfPages();

        for (let i = 1; i <= pageCount; i++) {
            doc.setPage(i);
            doc.setFontSize(8);
            doc.text(
                `SpendWise | Page ${i} of ${pageCount}`,
                14,
                doc.internal.pageSize.height - 10
            );
        }

        doc.save("SpendWise_Financial_Report.pdf");
    };

    // EXPORT MONTHLY REPORT AS CSV
    const exportMonthlyCSV = () => {
        if (reportTransactions.length === 0) {
            alert("No transactions found for this month!");
            return;
        }

        const headers = [
            "Title", "Amount", "Type", "Category", "Date", "Description"
        ];

        const rows = reportTransactions.map((item) => [
            item.title, item.amount, item.type, item.category,
            item.transactionDate, item.description || ""
        ]);

        const csvContent = [headers, ...rows]
            .map((row) => row.map((value) =>
                `"${String(value ?? "").replace(/"/g, '""')}"`
            ).join(","))
            .join("\r\n");

        const blob = new Blob(["\uFEFF" + csvContent], {
            type: "text/csv;charset=utf-8;"
        });

        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `SpendWise_${selectedReportMonth}.csv`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    };

    // EXPORT MONTHLY REPORT AS PDF
    const exportMonthlyPDF = () => {
        if (reportTransactions.length === 0) {
            alert("No transactions found for this month!");
            return;
        }

        const doc = new jsPDF();

        doc.setFontSize(20);
        doc.text("SpendWise Monthly Report", 14, 20);

        doc.setFontSize(12);
        doc.text(`Month: ${selectedReportMonth}`, 14, 30);
        doc.text(`Total Income: Rs. ${reportIncome.toFixed(2)}`, 14, 42);
        doc.text(`Total Expenses: Rs. ${reportExpenses.toFixed(2)}`, 14, 50);
        doc.text(`Net Savings: Rs. ${reportSavings.toFixed(2)}`, 14, 58);
        doc.text(`Savings Rate: ${reportSavingsRate}%`, 14, 66);
        doc.text(
            `Highest Spending: ${reportHighestCategory ? reportHighestCategory[0] : "No data"}`,
            14,
            74
        );

        const rows = reportTransactions.map((item) => [
            item.title || "",
            `Rs. ${Number(item.amount || 0).toFixed(2)}`,
            item.type || "",
            item.category || "",
            String(item.transactionDate || "").slice(0, 10)
        ]);

        autoTable(doc, {
            startY: 85,
            head: [["Title", "Amount", "Type", "Category", "Date"]],
            body: rows,
            theme: "grid",
            styles: { fontSize: 8, cellPadding: 3 },
            headStyles: { fillColor: [81, 70, 229] }
        });

        doc.save(`SpendWise_${selectedReportMonth}_Report.pdf`);
    };

    // SHOW LOGIN IF NOT AUTHENTICATED
    if (!isAuthenticated) {
        return <Auth onAuthSuccess={handleAuthSuccess} />;
    }

    const menuItems = [
        "Dashboard",
        "Analytics",
        "Budgets",
        "Transactions",
        "Monthly Report",
        "Add Transaction"
    ];

    return (
        <div className="app-container">
            {/* SIDEBAR */}
            <aside className="sidebar">
                <h2 className="logo">SpendWise</h2>
                <p className="sidebar-subtitle">Personal Finance Manager</p>

                <nav className="sidebar-nav">
                    {menuItems.map((item) => (
                        <button
                            key={item}
                            className={activePage === item ? "nav-link active" : "nav-link"}
                            onClick={() => {
                                setActivePage(item);
                                if (item === "Add Transaction") cancelEdit();
                            }}
                        >
                            {item === "Dashboard" && "▦ "}
                            {item === "Analytics" && "◷ "}
                            {item === "Budgets" && "◎ "}
                            {item === "Transactions" && "▤ "}
                            {item === "Add Transaction" && "+ "}
                            {item === "Monthly Report" && "▣ "}
                            {item}
                        </button>
                    ))}
                </nav>

                <div className="sidebar-user">
                    <p>{user?.name || user?.email || "Logged in"}</p>
                    <button className="nav-link" onClick={handleLogout}>
                        Logout
                    </button>
                </div>
            </aside>

            {/* MAIN CONTENT */}
            <main className="main-content">
                <header className="top-header">
                    <div>
                        <h1>{activePage}</h1>
                        <p>Manage your personal finances with SpendWise.</p>
                    </div>
                </header>

                {error && <div className="error-message">{error}</div>}

                {loading && (
                    <p className="loading-message">Loading transactions...</p>
                )}

                {/* DASHBOARD */}
                {activePage === "Dashboard" && (
                    <section>
                        <div className="summary-grid">
                            <div className="summary-card income-card">
                                <p>Total Income</p>
                                <h2>{formatMoney(totalIncome)}</h2>
                            </div>
                            <div className="summary-card expense-card">
                                <p>Total Expenses</p>
                                <h2>{formatMoney(totalExpenses)}</h2>
                            </div>
                            <div className="summary-card balance-card">
                                <p>Net Balance</p>
                                <h2>{formatMoney(netBalance)}</h2>
                            </div>
                            <div className="summary-card savings-card">
                                <p>Savings Rate</p>
                                <h2>{savingsRate}%</h2>
                            </div>
                        </div>

                        <div className="content-card">
                            <div className="section-heading">
                                <div>
                                    <h2>Recent Transactions</h2>
                                    <p>Your latest financial activities.</p>
                                </div>
                                <button
                                    className="secondary-button"
                                    onClick={() => setActivePage("Transactions")}
                                >
                                    View All
                                </button>
                            </div>

                            <TransactionTable
                                transactions={[...transactions]
                                    .sort((a, b) =>
                                        String(b.transactionDate || "").localeCompare(
                                            String(a.transactionDate || "")
                                        )
                                    )
                                    .slice(0, 5)}
                                onEdit={handleEdit}
                                onDelete={handleDelete}
                            />
                        </div>
                    </section>
                )}

                {/* ANALYTICS */}
                {activePage === "Analytics" && (
                    <section>
                        <div className="summary-grid">
                            <div className="summary-card income-card">
                                <p>Total Income</p>
                                <h2>{formatMoney(totalIncome)}</h2>
                            </div>
                            <div className="summary-card expense-card">
                                <p>Total Expenses</p>
                                <h2>{formatMoney(totalExpenses)}</h2>
                            </div>
                            <div className="summary-card balance-card">
                                <p>Total Transactions</p>
                                <h2>{transactions.length}</h2>
                            </div>
                            <div className="summary-card savings-card">
                                <p>Highest Spending</p>
                                <h2>{highestCategory ? highestCategory.name : "No data"}</h2>
                            </div>
                        </div>

                        <div className="analytics-grid">
                            <div className="content-card chart-card">
                                <h2>Expenses by Category</h2>

                                {categoryData.length > 0 ? (
                                    <ResponsiveContainer width="100%" height={300}>
                                        <PieChart>
                                            <Pie
                                                data={categoryData}
                                                dataKey="value"
                                                nameKey="name"
                                                cx="50%"
                                                cy="50%"
                                                outerRadius={100}
                                                label
                                            >
                                                {categoryData.map((entry, index) => (
                                                    <Cell
                                                        key={entry.name}
                                                        fill={COLORS[index % COLORS.length]}
                                                    />
                                                ))}
                                            </Pie>
                                            <Tooltip formatter={(value) => formatMoney(value)} />
                                            <Legend />
                                        </PieChart>
                                    </ResponsiveContainer>
                                ) : <p>No expense data available.</p>}
                            </div>

                            <div className="content-card chart-card">
                                <h2>Monthly Income vs Expenses</h2>

                                {monthlyData.length > 0 ? (
                                    <ResponsiveContainer width="100%" height={300}>
                                        <BarChart data={monthlyData}>
                                            <CartesianGrid strokeDasharray="3 3" />
                                            <XAxis dataKey="month" />
                                            <YAxis />
                                            <Tooltip formatter={(value) => formatMoney(value)} />
                                            <Legend />
                                            <Bar dataKey="income" name="Income" fill="#14b8a6" />
                                            <Bar dataKey="expenses" name="Expenses" fill="#ef4444" />
                                        </BarChart>
                                    </ResponsiveContainer>
                                ) : <p>No monthly data available.</p>}
                            </div>
                        </div>
                    </section>
                )}

                {/* BUDGETS */}
                {activePage === "Budgets" && (
                    <BudgetManagement transactions={transactions} />
                )}

                {/* MONTHLY REPORT */}
                {activePage === "Monthly Report" && (
                    <section>
                        <div className="content-card">
                            <div className="section-heading">
                                <div>
                                    <h2>Monthly Financial Report</h2>
                                    <p>View your financial performance month by month.</p>
                                </div>
                                <div className="form-group">
                                    <label>Select Month</label>
                                    <input
                                        type="month"
                                        value={selectedReportMonth}
                                        onChange={(e) => setSelectedReportMonth(e.target.value)}
                                    />
                                </div>
                            </div>

                            <div className="summary-grid">
                                <div className="summary-card income-card">
                                    <p>Monthly Income</p>
                                    <h2>{formatMoney(reportIncome)}</h2>
                                </div>
                                <div className="summary-card expense-card">
                                    <p>Monthly Expenses</p>
                                    <h2>{formatMoney(reportExpenses)}</h2>
                                </div>
                                <div className="summary-card balance-card">
                                    <p>Net Savings</p>
                                    <h2>{formatMoney(reportSavings)}</h2>
                                </div>
                                <div className="summary-card savings-card">
                                    <p>Savings Rate</p>
                                    <h2>{reportSavingsRate}%</h2>
                                </div>
                            </div>

                            <div className="content-card monthly-insight">
                                <h3>Monthly Insights</h3>
                                <p>Total Transactions: <strong>{reportTransactions.length}</strong></p>
                                <p>
                                    Highest Spending Category: <strong>
                                        {reportHighestCategory ? reportHighestCategory[0] : "No expenses"}
                                    </strong>
                                </p>
                                <p>
                                    Amount Spent in Highest Category: <strong>
                                        {formatMoney(reportHighestCategory ? reportHighestCategory[1] : 0)}
                                    </strong>
                                </p>
                            </div>

                            <div className="transaction-toolbar">
                                <h3>Monthly Transactions</h3>
                                <div className="export-section">
                                    <button className="primary-button" onClick={exportMonthlyCSV}>
                                        ↓ Export Monthly CSV
                                    </button>
                                    <button className="primary-button" onClick={exportMonthlyPDF}>
                                        ↓ Download Monthly PDF
                                    </button>
                                </div>
                            </div>

                            <TransactionTable
                                transactions={reportTransactions}
                                onEdit={handleEdit}
                                onDelete={handleDelete}
                            />
                        </div>
                    </section>
                )}

                {/* ADD TRANSACTION */}
                {activePage === "Add Transaction" && (
                    <section className="content-card form-card">
                        <h2>
                            {editingId !== null ? "Update Transaction" : "Add New Transaction"}
                        </h2>

                        <form onSubmit={handleSubmit}>
                            <div className="form-group">
                                <label>Transaction Title</label>
                                <input
                                    type="text"
                                    name="title"
                                    placeholder="Enter transaction title"
                                    value={formData.title}
                                    onChange={handleInputChange}
                                    required
                                />
                            </div>

                            <div className="form-group">
                                <label>Amount (₹)</label>
                                <input
                                    type="number"
                                    name="amount"
                                    placeholder="Enter amount"
                                    min="0.01"
                                    step="0.01"
                                    value={formData.amount}
                                    onChange={handleInputChange}
                                    required
                                />
                            </div>

                            <div className="form-group">
                                <label>Transaction Type</label>
                                <select name="type" value={formData.type} onChange={handleInputChange}>
                                    <option value="INCOME">Income</option>
                                    <option value="EXPENSE">Expense</option>
                                </select>
                            </div>

                            <div className="form-group">
                                <label>Category</label>
                                <select name="category" value={formData.category} onChange={handleInputChange}>
                                    {CATEGORIES.map((category) => (
                                        <option key={category} value={category}>{category}</option>
                                    ))}
                                </select>
                            </div>

                            <div className="form-group">
                                <label>Transaction Date</label>
                                <input
                                    type="date"
                                    name="transactionDate"
                                    value={formData.transactionDate}
                                    onChange={handleInputChange}
                                    required
                                />
                            </div>

                            <div className="form-group">
                                <label>Description</label>
                                <textarea
                                    name="description"
                                    placeholder="Enter description"
                                    value={formData.description}
                                    onChange={handleInputChange}
                                />
                            </div>

                            <div className="form-buttons">
                                <button type="submit" className="primary-button">
                                    {editingId !== null ? "Update Transaction" : "Add Transaction"}
                                </button>

                                {editingId !== null && (
                                    <button type="button" className="secondary-button" onClick={cancelEdit}>
                                        Cancel
                                    </button>
                                )}
                            </div>
                        </form>
                    </section>
                )}

                {/* TRANSACTION HISTORY */}
                {activePage === "Transactions" && (
                    <section className="content-card">
                        <div className="section-heading">
                            <div>
                                <h2>Transaction History</h2>
                                <p>Search, filter and manage all your transactions.</p>
                            </div>
                            <button
                                className="primary-button"
                                onClick={() => {
                                    cancelEdit();
                                    setActivePage("Add Transaction");
                                }}
                            >
                                + Add Transaction
                            </button>
                        </div>

                        <div className="filter-section">
                            <div className="form-group">
                                <label>Search Transactions</label>
                                <input
                                    type="text"
                                    placeholder="Search by title or description..."
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                />
                            </div>

                            <div className="form-group">
                                <label>Transaction Type</label>
                                <select value={filterType} onChange={(e) => setFilterType(e.target.value)}>
                                    <option value="ALL">All Types</option>
                                    <option value="INCOME">Income</option>
                                    <option value="EXPENSE">Expense</option>
                                </select>
                            </div>

                            <div className="form-group">
                                <label>Category</label>
                                <select value={filterCategory} onChange={(e) => setFilterCategory(e.target.value)}>
                                    <option value="ALL">All Categories</option>
                                    {CATEGORIES.map((category) => (
                                        <option key={category} value={category}>{category}</option>
                                    ))}
                                </select>
                            </div>

                            <div className="form-group">
                                <label>Transaction Date</label>
                                <input
                                    type="date"
                                    value={filterDate}
                                    onChange={(e) => setFilterDate(e.target.value)}
                                />
                            </div>

                            <button className="secondary-button reset-button" onClick={resetFilters}>
                                Reset Filters
                            </button>
                        </div>

                        <div className="transaction-toolbar">
                            <p>
                                Showing {filteredTransactions.length} of {transactions.length} transactions
                            </p>
                            <div className="export-section">
                                <button type="button" className="primary-button" onClick={exportTransactions}>
                                    ↓ Export CSV
                                </button>
                                <button type="button" className="primary-button" onClick={exportPDF}>
                                    ↓ Download PDF Report
                                </button>
                            </div>
                        </div>

                        <TransactionTable
                            transactions={filteredTransactions}
                            onEdit={handleEdit}
                            onDelete={handleDelete}
                        />
                    </section>
                )}
            </main>
        </div>
    );
}

// REUSABLE TRANSACTION TABLE
function TransactionTable({ transactions, onEdit, onDelete }) {
    if (transactions.length === 0) {
        return (
            <div className="empty-state">
                <h3>No transactions found</h3>
                <p>Add a transaction or change your filters.</p>
            </div>
        );
    }

    return (
        <div className="table-container">
            <table className="transaction-table">
                <thead>
                    <tr>
                        <th>Title</th>
                        <th>Category</th>
                        <th>Date</th>
                        <th>Type</th>
                        <th>Amount</th>
                        <th>Action</th>
                    </tr>
                </thead>

                <tbody>
                    {transactions.map((item) => (
                        <tr key={item.id}>
                            <td><strong>{item.title}</strong></td>
                            <td>{item.category || "Other"}</td>
                            <td>
                                {item.transactionDate
                                    ? String(item.transactionDate).slice(0, 10)
                                    : "-"}
                            </td>
                            <td>
                                <span className={
                                    String(item.type).toUpperCase() === "INCOME"
                                        ? "income-badge"
                                        : "expense-badge"
                                }>
                                    {item.type}
                                </span>
                            </td>
                            <td><strong>{formatMoney(item.amount)}</strong></td>
                            <td>
                                <div className="action-buttons">
                                    <button
                                        type="button"
                                        className="edit-button"
                                        onClick={() => onEdit(item)}
                                    >
                                        Edit
                                    </button>
                                    <button
                                        type="button"
                                        className="delete-button"
                                        onClick={() => onDelete(item.id)}
                                    >
                                        Delete
                                    </button>
                                </div>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

export default App;
