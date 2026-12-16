import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useFormik } from "formik";
import * as Yup from "yup";
import "./../assets/css/register.css";
import { apiRequest } from "../Common/Api";

const Register = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null);

  const validationSchema = Yup.object({
    name: Yup.string()
      .min(3, "Full Name must be at least 3 characters")
      .required("Full Name is required"),
    email: Yup.string()
      .email("Invalid email address")
      .required("Email is required"),
    password: Yup.string()
      .min(6, "Password must be at least 6 characters")
      .required("Password is required"),
    password_confirmation: Yup.string()
      .oneOf([Yup.ref("password"), null], "Passwords must match")
      .required("Confirm Password is required"),
  });

  const handleRegister = async (values) => {
    setLoading(true);
    setMessage(null);
    try {
      const response = await apiRequest("post", "/register", values);

      // ✅ Store token
      localStorage.setItem("token", response.token);

      // ✅ Store user data
      if (response.user) {
        localStorage.setItem("user", JSON.stringify(response.user));
      }

      setMessage({ type: "success", text: "Registration successful! Redirecting to chat..." });
      setTimeout(() => {
        navigate("/chat");
      }, 2000);
    } catch (error) {
      setMessage({ type: "error", text: error.response?.data?.message || "Registration failed" });
    } finally {
      setLoading(false);
    }
  };

  const formik = useFormik({
    initialValues: {
      name: "",
      email: "",
      password: "",
      password_confirmation: "",
    },
    validationSchema,
    onSubmit: handleRegister,
  });

  return (
    <div className="container">
      <div className="icon">💬</div>
      <h2>Real-Time Chat</h2>
      <p>Create your account to start chatting</p>

      {message && (
        <div className={`message ${message.type === "error" ? "error-msg" : "success-msg"}`}>
          {message.text}
        </div>
      )}

      <form onSubmit={formik.handleSubmit}>
        <div className="form-group">
          <input
            type="text"
            name="name"
            placeholder="Full Name"
            value={formik.values.name}
            onChange={formik.handleChange}
            onBlur={formik.handleBlur}
            required
          />
          {formik.touched.name && formik.errors.name && <div className="error">{formik.errors.name}</div>}
        </div>

        <div className="form-group">
          <input
            type="email"
            name="email"
            placeholder="Email Address"
            value={formik.values.email}
            onChange={formik.handleChange}
            onBlur={formik.handleBlur}
            required
          />
          {formik.touched.email && formik.errors.email && <div className="error">{formik.errors.email}</div>}
        </div>

        <div className="form-group">
          <input
            type="password"
            name="password"
            placeholder="Password"
            value={formik.values.password}
            onChange={formik.handleChange}
            onBlur={formik.handleBlur}
            required
          />
          {formik.touched.password && formik.errors.password && <div className="error">{formik.errors.password}</div>}
        </div>

        <div className="form-group">
          <input
            type="password"
            name="password_confirmation"
            placeholder="Confirm Password"
            value={formik.values.password_confirmation}
            onChange={formik.handleChange}
            onBlur={formik.handleBlur}
            required
          />
          {formik.touched.password_confirmation && formik.errors.password_confirmation && (
            <div className="error">{formik.errors.password_confirmation}</div>
          )}
        </div>

        <button type="submit" className="btn" disabled={loading}>
          {loading ? "Creating Account..." : "Create Account →"}
        </button>
      </form>

      <div className="footer-text">
        Already have an account? <Link to="/login">Sign in</Link>
      </div>
    </div>
  );
};

export default Register;
