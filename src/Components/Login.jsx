import React, { useEffect, useState } from "react";
import "./../assets/css/login.css";
import { Link, useNavigate } from "react-router-dom";
import { useFormik } from "formik";
import * as Yup from "yup";
import { apiRequest } from "../Common/Api";

const Login = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  const showToast = (type, message) => {
    setToast({ type, message });
  };

  const getErrorMessage = (error) => {
    if (error?.errors && typeof error.errors === "object") {
      const firstError = Object.values(error.errors).flat()[0];
      if (firstError) return firstError;
    }
    return error?.message || "Invalid email or password. Please try again.";
  };

  const validationSchema = Yup.object({
    email: Yup.string()
      .trim()
      .email("Please enter a valid email address")
      .required("Email is required"),
    password: Yup.string()
      .min(6, "Password must be at least 6 characters")
      .required("Password is required"),
  });

  const formik = useFormik({
    initialValues: {
      email: "",
      password: "",
    },
    validationSchema,
    onSubmit: async (values, { setFieldError }) => {
      setLoading(true);
      setToast(null);

      try {
        const payload = {
          email: values.email.trim(),
          password: values.password,
        };
        const response = await apiRequest("post", "/login", payload);

        if (!response?.token) {
          showToast("error", "Login failed: missing authentication token.");
          setLoading(false);
          return;
        }

        showToast("success", "Login successful! Redirecting...");

        setTimeout(() => {
          localStorage.setItem("token", response.token);
          if (response.user) {
            localStorage.setItem("user", JSON.stringify(response.user));
          }
          navigate("/chat", { replace: true });
        }, 700);
      } catch (error) {
        if (error?.errors?.email?.[0]) {
          setFieldError("email", error.errors.email[0]);
        }
        if (error?.errors?.password?.[0]) {
          setFieldError("password", error.errors.password[0]);
        }
        showToast("error", getErrorMessage(error));
        setLoading(false);
      }
    },
  });

  return (
    <>
      {toast && (
        <div className={`toast toast-${toast.type}`} role="alert" aria-live="assertive">
          <span className="toast-icon">{toast.type === "success" ? "✓" : "!"}</span>
          <span className="toast-message">{toast.message}</span>
          <button
            type="button"
            className="toast-close"
            onClick={() => setToast(null)}
            aria-label="Close notification"
          >
            ×
          </button>
        </div>
      )}

      <div className="container">
        <div className="icon">💬</div>
        <h2>Real-Time Chat</h2>
        <p>Welcome back! Please sign in to continue</p>

        <form onSubmit={formik.handleSubmit} noValidate>
          <div className="form-group">
            <input
              type="email"
              name="email"
              placeholder="Email Address"
              className={formik.touched.email && formik.errors.email ? "input-error" : ""}
              value={formik.values.email}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              disabled={loading}
            />
            {formik.touched.email && formik.errors.email && (
              <div className="error">{formik.errors.email}</div>
            )}
          </div>

          <div className="form-group">
            <input
              type="password"
              name="password"
              placeholder="Password"
              className={formik.touched.password && formik.errors.password ? "input-error" : ""}
              value={formik.values.password}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              disabled={loading}
            />
            {formik.touched.password && formik.errors.password && (
              <div className="error">{formik.errors.password}</div>
            )}
          </div>

          <button type="submit" className="btn" disabled={loading}>
            {loading ? "Signing In..." : "Sign In →"}
          </button>
        </form>

        <div className="footer-text">
          Don’t have an account? <Link to="/register">Create Account</Link>
        </div>
      </div>
    </>
  );
};

export default Login;
