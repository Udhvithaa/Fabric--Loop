
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

function Signup() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: ""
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

    if (form.password !== form.confirmPassword) {
      setMessage("Passwords do not match.");
      return;
    }

    if (form.password.length < 6) {
      setMessage("Password must be at least 6 characters.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(
        "http://localhost:5000/api/auth/register",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            name: form.name,
            email: form.email,
            password: form.password
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Signup failed.");
      }

      setMessage("Account created successfully! Redirecting to login...");

      setTimeout(() => {
        navigate("/login");
      }, 1200);

    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={pageStyle}>
      <form onSubmit={handleSubmit} style={formStyle}>

        <h1 style={headingStyle}>
          Join Fabric Loop!
        </h1>

        <p style={subtitleStyle}>
          Create your account and give clothes a new life.
        </p>

        <input
          type="text"
          name="name"
          placeholder="Full name"
          value={form.name}
          onChange={handleChange}
          required
          style={inputStyle}
        />

        <input
          type="email"
          name="email"
          placeholder="Email address"
          value={form.email}
          onChange={handleChange}
          required
          style={inputStyle}
        />

        <input
          type="password"
          name="password"
          placeholder="Password (minimum 6 characters)"
          value={form.password}
          onChange={handleChange}
          required
          minLength={6}
          style={inputStyle}
        />

        <input
          type="password"
          name="confirmPassword"
          placeholder="Confirm password"
          value={form.confirmPassword}
          onChange={handleChange}
          required
          style={inputStyle}
        />

        {message && (
          <p style={messageStyle}>
            {message}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          style={buttonStyle}
        >
          {loading ? "Creating account..." : "Sign Up"}
        </button>

        <p style={loginTextStyle}>
          Already have an account?{" "}
          <Link to="/login" style={linkStyle}>
            Log in
          </Link>
        </p>

        <Link to="/" style={homeLinkStyle}>
          Back to Home
        </Link>

      </form>
    </div>
  );
}

const pageStyle = {
  minHeight: "100vh",
  background: "#f3f0e8",
  display: "flex",
  justifyContent: "center",
  alignItems: "center",
  padding: "20px",
  boxSizing: "border-box"
};

const formStyle = {
  background: "#ffffff",
  padding: "40px",
  borderRadius: "20px",
  width: "100%",
  maxWidth: "450px",
  boxSizing: "border-box",
  boxShadow: "0 8px 30px rgba(16, 61, 44, 0.08)"
};

const headingStyle = {
  color: "#103d2c",
  textAlign: "center",
  fontSize: "38px",
  fontWeight: "800",
  lineHeight: "1.2",
  margin: "0 0 15px"
};

const subtitleStyle = {
  color: "#52645a",
  textAlign: "center",
  fontSize: "16px",
  fontWeight: "600",
  marginBottom: "25px"
};

const inputStyle = {
  display: "block",
  width: "100%",
  boxSizing: "border-box",
  padding: "14px",
  margin: "15px 0",
  border: "1px solid #c9d4ca",
  borderRadius: "9px",
  fontSize: "15px",
  outline: "none"
};

const buttonStyle = {
  width: "100%",
  padding: "15px",
  background: "#103d2c",
  color: "#ffffff",
  border: "none",
  borderRadius: "9px",
  fontSize: "16px",
  fontWeight: "700",
  cursor: "pointer",
  marginTop: "12px"
};

const messageStyle = {
  color: "#103d2c",
  fontWeight: "600",
  textAlign: "center",
  fontSize: "14px"
};

const loginTextStyle = {
  color: "#52645a",
  textAlign: "center",
  fontWeight: "600",
  marginTop: "22px"
};

const linkStyle = {
  color: "#103d2c",
  fontWeight: "800"
};

const homeLinkStyle = {
  display: "block",
  textAlign: "center",
  color: "#103d2c",
  fontWeight: "700",
  marginTop: "15px"
};

export default Signup;
