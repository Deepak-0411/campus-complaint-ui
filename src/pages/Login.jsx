import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Form, Input, Button, Typography, message, Alert } from "antd";
import {
  UserOutlined,
  LockOutlined,
  ArrowLeftOutlined,
} from "@ant-design/icons";
import { useAuth } from "../context/AuthContext";
import api from "../api/axios";

const { Title, Text } = Typography;

export default function Login() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form] = Form.useForm();

  const onFinish = async (values) => {
    setLoading(true);
    setError("");
    try {
      // DUMMY DATA - For testing
      const DUMMY_USERS = {
        "admin@college.edu": {
          role: "admin",
          name: "Admin Panel",
          password: "admin123",
        },
        "worker@college.edu": {
          role: "worker",
          name: "Ramesh Kumar",
          password: "worker123",
        },
      };

      const user = DUMMY_USERS[values.email];
      if (user && user.password === values.password) {
        login(
          { email: values.email, role: user.role, name: user.name },
          "dummy-token-" + Date.now(),
        );

        if (user.role === "admin") {
          navigate("/admin");
        } else if (user.role === "worker") {
          navigate("/worker");
        }
      } else {
        setError("Invalid email or password");
      }

      // Uncomment when API is ready:
      // const res = await api.post("/auth/login.php", values);
      // login(res.data.user, res.data.token);
      //
      // if (res.data.user.role === "admin") {
      //   navigate("/admin");
      // } else if (res.data.user.role === "worker") {
      //   navigate("/worker");
      // }
    } catch (err) {
      const msg = err.response?.data?.message || "Invalid email or password";
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.page}>
      {/* Back to home */}
      <div style={styles.backRow}>
        <Button
          icon={<ArrowLeftOutlined />}
          type="text"
          onClick={() => navigate("/")}
          style={styles.backBtn}
        >
          Back to Home
        </Button>
      </div>

      <div style={styles.centerWrap}>
        {/* Branding */}
        <div style={styles.brand}>
          <div style={styles.brandIcon}>🏫</div>
          <Title level={3} style={styles.brandTitle}>
            CampusDesk
          </Title>
          <Text style={styles.brandSub}>
            Staff Portal — Admin & Worker Login
          </Text>
        </div>

        {/* Card */}
        <div style={styles.card}>
          <Title level={4} style={styles.cardTitle}>
            Sign In
          </Title>

          {error && (
            <Alert
              message={error}
              type="error"
              showIcon
              style={{ marginBottom: 20 }}
            />
          )}

          <Alert
            message="Test Credentials"
            description="Admin: admin@college.edu / admin123 | Worker: worker@college.edu / worker123"
            type="info"
            showIcon
            style={{ marginBottom: 20 }}
          />

          <Form
            form={form}
            layout="vertical"
            onFinish={onFinish}
            requiredMark={false}
          >
            <Form.Item
              label="Email"
              name="email"
              rules={[
                { required: true, message: "Please enter your email" },
                { type: "email", message: "Enter a valid email" },
              ]}
            >
              <Input
                prefix={<UserOutlined style={{ color: "#aaa" }} />}
                placeholder="your@email.com"
                size="large"
              />
            </Form.Item>

            <Form.Item
              label="Password"
              name="password"
              rules={[
                { required: true, message: "Please enter your password" },
              ]}
            >
              <Input.Password
                prefix={<LockOutlined style={{ color: "#aaa" }} />}
                placeholder="••••••••"
                size="large"
              />
            </Form.Item>

            <Form.Item style={{ marginBottom: 0, marginTop: 8 }}>
              <Button
                type="primary"
                htmlType="submit"
                loading={loading}
                size="large"
                block
                style={styles.loginBtn}
              >
                Sign In
              </Button>
            </Form.Item>
          </Form>
        </div>

        {/* Role hint */}
        <div style={styles.hint}>
          <Text style={styles.hintText}>
            This portal is only for admin and workers.
          </Text>
          <Text style={styles.hintText}>
            To raise a complaint,{" "}
            <span style={styles.hintLink} onClick={() => navigate("/")}>
              go to the home page
            </span>
            .
          </Text>
        </div>
      </div>
    </div>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    background: "#1a1a2e",
    display: "flex",
    flexDirection: "column",
  },
  backRow: {
    padding: "16px 24px",
  },
  backBtn: {
    color: "#aaa",
  },
  centerWrap: {
    flex: 1,
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    padding: "0 16px 48px",
  },
  brand: {
    textAlign: "center",
    marginBottom: 28,
  },
  brandIcon: {
    fontSize: 40,
    marginBottom: 8,
  },
  brandTitle: {
    color: "#fff",
    fontFamily: "Syne, sans-serif",
    margin: 0,
  },
  brandSub: {
    color: "#888",
    fontSize: 13,
    display: "block",
    marginTop: 4,
  },
  card: {
    background: "#fff",
    borderRadius: 12,
    padding: "32px",
    width: "100%",
    maxWidth: 400,
    boxShadow: "0 8px 40px rgba(0,0,0,0.3)",
  },
  cardTitle: {
    fontFamily: "Syne, sans-serif",
    marginBottom: 24,
    textAlign: "center",
  },
  loginBtn: {
    background: "#1a1a2e",
    border: "none",
    height: 48,
    fontSize: 15,
    fontWeight: 600,
  },
  hint: {
    marginTop: 20,
    textAlign: "center",
  },
  hintText: {
    color: "#666",
    fontSize: 13,
    display: "block",
    lineHeight: 1.8,
  },
  hintLink: {
    color: "#e8b84b",
    cursor: "pointer",
    textDecoration: "underline",
  },
};
