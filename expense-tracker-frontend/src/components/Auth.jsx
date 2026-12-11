
import { useState } from "react";
import API from "../services/api";
import "./Auth.css";

function Auth({ onAuthSuccess }) {
    const [isLogin, setIsLogin] = useState(true);
    const [form, setForm] = useState({
        name: "",
        email: "",
        password: ""
    });

    const [message, setMessage] = useState("");
    const [loading, setLoading] = useState(false);

    const handleChange = (e) => {
        setForm({
            ...form,
            [e.target.name]: e.target.value
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setMessage("");
        setLoading(true);

        try {
            if (isLogin) {
                const response = await API.post("/auth/login", {
                    email: form.email,
                    password: form.password
                });

                onAuthSuccess(response.data);
            } else {
                await API.post("/auth/register", form);

                setMessage("Registration successful! Please login.");
                setIsLogin(true);

                setForm({
                    name: "",
                    email: form.email,
                    password: ""
                });
            }
        } catch (error) {
            setMessage(
                error.response?.data?.message ||
                "Something went wrong. Please try again."
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="auth-container">
            <div className="auth-card">

                <div className="auth-logo">
                    <span>₹</span>
                    <h1>SpendWise</h1>
                </div>

                <p className="auth-subtitle">
                    Manage your money smarter.
                </p>

                <h2>
                    {isLogin ? "Welcome Back!" : "Create Account"}
                </h2>

                <p className="auth-description">
                    {isLogin
                        ? "Login to continue to your dashboard."
                        : "Register to start managing your expenses."}
                </p>

                {message && (
                    <div className="auth-message">
                        {message}
                    </div>
                )}

                <form onSubmit={handleSubmit}>

                    {!isLogin && (
                        <div className="auth-field">
                            <label>Full Name</label>
                            <input
                                type="text"
                                name="name"
                                placeholder="Enter your name"
                                value={form.name}
                                onChange={handleChange}
                                required
                            />
                        </div>
                    )}

                    <div className="auth-field">
                        <label>Email Address</label>
                        <input
                            type="email"
                            name="email"
                            placeholder="Enter your email"
                            value={form.email}
                            onChange={handleChange}
                            required
                        />
                    </div>

                    <div className="auth-field">
                        <label>Password</label>
                        <input
                            type="password"
                            name="password"
                            placeholder="Enter your password"
                            value={form.password}
                            onChange={handleChange}
                            required
                        />
                    </div>

                    <button
                        type="submit"
                        className="auth-submit"
                        disabled={loading}
                    >
                        {loading
                            ? "Please wait..."
                            : isLogin ? "Login" : "Create Account"}
                    </button>

                </form>

                <div className="auth-switch">
                    {isLogin
                        ? "Don't have an account?"
                        : "Already have an account?"}

                    <button
                        type="button"
                        onClick={() => {
                            setIsLogin(!isLogin);
                            setMessage("");
                        }}
                    >
                        {isLogin ? "Register" : "Login"}
                    </button>
                </div>

            </div>
        </div>
    );
}

export default Auth;
