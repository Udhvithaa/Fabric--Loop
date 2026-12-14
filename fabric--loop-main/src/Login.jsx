
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

function Login() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage("");
    setLoading(true);

    try {
      const response = await fetch("http://localhost:5000/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Login failed.");
      }

      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));

      setMessage("Login successful!");

      setTimeout(() => {
        navigate("/");
      }, 800);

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
          Welcome Back!
        </h1>

        <p style={subtitleStyle}>
          Log in to your Fabric Loop account.
        </p>

        <input
          type="email"
          placeholder="Email address"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          style={inputStyle}
        />

        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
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
          {loading ? "Logging in..." : "Log In"}
        </button>

        <p style={signupTextStyle}>
          Don't have an account?{" "}
          <Link to="/signup" style={linkStyle}>
            Sign up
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
  padding: "45px 40px",
  borderRadius: "20px",
  width: "100%",
  maxWidth: "450px",
  boxSizing: "border-box",
  boxShadow: "0 8px 30px rgba(16, 61, 44, 0.08)"
};

const headingStyle = {
  color: "#103d2c",
  textAlign: "center",
  fontSize: "42px",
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
  textAlign: "center"
};

const signupTextStyle = {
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

export default Login;
