import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Form,
  Input,
  Select,
  Button,
  Modal,
  Typography,
  message,
  Upload,
} from "antd";
import {
  WifiOutlined,
  BulbOutlined,
  DropboxOutlined,
  ClearOutlined,
  ToolOutlined,
  FileTextOutlined,
  CopyOutlined,
  SearchOutlined,
  UploadOutlined,
} from "@ant-design/icons";
import api from "../api/axios";

const { Title, Text } = Typography;
const { TextArea } = Input;
const { Option } = Select;

const CATEGORIES = [
  { value: "internet", label: "Internet Issue", icon: <WifiOutlined /> },
  { value: "electricity", label: "Electricity", icon: <BulbOutlined /> },
  { value: "water", label: "Water Leakage", icon: <DropboxOutlined /> },
  { value: "cleaning", label: "Cleaning Required", icon: <ClearOutlined /> },
  { value: "maintenance", label: "Maintenance", icon: <ToolOutlined /> },
  { value: "other", label: "Other", icon: <FileTextOutlined /> },
];

const LOCATIONS = [
  "Hostel A",
  "Hostel B",
  "Hostel C",
  "Main Building",
  "Admin Block",
  "Library",
  "Cafeteria",
  "Sports Complex",
  "Parking Area",
];

export default function Home() {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [trackingNo, setTrackingNo] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [images, setImages] = useState([]);
  const navigate = useNavigate();

  const onFinish = async (values) => {
    setLoading(true);
    try {
      const formData = new FormData();
      Object.entries(values).forEach(([key, val]) => {
        if (val !== undefined && val !== null) formData.append(key, val);
      });
      images.forEach((img) => formData.append("images[]", img.file));

      const res = await api.post("/complaints/create.php", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setTrackingNo(res.data.tracking_no);
      setModalOpen(true);
      form.resetFields();
      setImages([]);
    } catch (err) {
      message.error("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleImageUpload = (file) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      setImages((prev) => [
        ...prev,
        {
          uid: Date.now(),
          name: file.name,
          file,
          preview: e.target.result,
        },
      ]);
    };
    reader.readAsDataURL(file);
    return false;
  };

  const removeImage = (uid) => {
    setImages(images.filter((img) => img.uid !== uid));
  };

  const copyTracking = () => {
    navigator.clipboard.writeText(trackingNo);
    message.success("Copied!");
  };

  return (
    <div style={styles.page}>
      {/* Header */}
      <div style={styles.header}>
        <div style={styles.headerInner}>
          <div>
            <Title level={3} style={styles.logo}>
              CampusDesk
            </Title>
            <Text style={styles.logoSub}>University Complaint Portal</Text>
          </div>
          <Button
            icon={<SearchOutlined />}
            onClick={() => navigate("/track")}
            style={styles.trackBtn}
          >
            Track Complaint
          </Button>
        </div>
      </div>

      {/* Hero */}
      <div style={styles.hero}>
        <Title style={styles.heroTitle}>Report a Campus Issue</Title>
        <Text style={styles.heroSub}>
          No login needed. Fill the form below and get a tracking number
          instantly.
        </Text>
      </div>

      {/* Form Card */}
      <div style={styles.cardWrap}>
        <div style={styles.card}>
          <Title
            level={4}
            style={{ marginBottom: 24, fontFamily: "Syne, sans-serif" }}
          >
            Raise a Complaint
          </Title>

          <Form
            form={form}
            layout="vertical"
            onFinish={onFinish}
            requiredMark={false}
          >
            <div style={styles.row}>
              <Form.Item
                label="Your Name"
                name="complainant_name"
                rules={[{ required: true, message: "Please enter your name" }]}
                style={{ flex: 1 }}
              >
                <Input placeholder="e.g. Rahul Sharma" size="large" />
              </Form.Item>

              <Form.Item
                label="Phone"
                name="complainant_phone"
                rules={[
                  { required: true, message: "Please enter your phone number" },
                ]}
                style={{ flex: 1 }}
              >
                <Input placeholder="e.g. 9876543210" size="large" />
              </Form.Item>
            </div>

            <Form.Item
              label="Email"
              name="complainant_email"
              rules={[
                { required: true, message: "Please enter your email" },
                { type: "email", message: "Enter a valid email" },
              ]}
            >
              <Input placeholder="your@email.com" size="large" />
            </Form.Item>

            <div style={styles.row}>
              <Form.Item
                label="Category"
                name="category"
                rules={[{ required: true, message: "Select a category" }]}
                style={{ flex: 1 }}
              >
                <Select placeholder="Select issue type" size="large">
                  {CATEGORIES.map((c) => (
                    <Option key={c.value} value={c.value}>
                      {c.icon} &nbsp;{c.label}
                    </Option>
                  ))}
                </Select>
              </Form.Item>

              <Form.Item
                label="Location"
                name="location"
                rules={[{ required: true, message: "Select a location" }]}
                style={{ flex: 1 }}
              >
                <Select placeholder="Where is the issue?" size="large">
                  {LOCATIONS.map((l) => (
                    <Option key={l} value={l}>
                      {l}
                    </Option>
                  ))}
                </Select>
              </Form.Item>
            </div>

            <Form.Item label="Priority" name="priority" initialValue="medium">
              <Select size="large">
                <Option value="low">🟢 Low</Option>
                <Option value="medium">🟡 Medium</Option>
                <Option value="high">🔴 High</Option>
              </Select>
            </Form.Item>

            <Form.Item
              label="Description"
              name="description"
              rules={[{ required: true, message: "Please describe the issue" }]}
            >
              <TextArea
                rows={4}
                placeholder="Describe the issue in detail..."
                size="large"
              />
            </Form.Item>

            <Form.Item label="Upload Images (optional)">
              <Upload
                multiple
                beforeUpload={handleImageUpload}
                listType="picture-card"
                accept="image/*"
                maxCount={5}
              >
                <Button icon={<UploadOutlined />} size="large">
                  Upload Images
                </Button>
              </Upload>
              {images.length > 0 && (
                <div style={{ marginTop: 16 }}>
                  <Typography.Text type="secondary">
                    {images.length} image(s) selected
                  </Typography.Text>
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns:
                        "repeat(auto-fill, minmax(80px, 1fr))",
                      gap: 8,
                      marginTop: 8,
                    }}
                  >
                    {images.map((img) => (
                      <div
                        key={img.uid}
                        style={{
                          position: "relative",
                          borderRadius: 4,
                          overflow: "hidden",
                          border: "1px solid #ddd",
                        }}
                      >
                        <img
                          src={img.preview}
                          alt="preview"
                          style={{
                            width: "100%",
                            height: "80px",
                            objectFit: "cover",
                          }}
                        />
                        <Button
                          size="small"
                          danger
                          type="text"
                          onClick={() => removeImage(img.uid)}
                          style={{
                            position: "absolute",
                            top: 0,
                            right: 0,
                            padding: "2px 4px",
                          }}
                        >
                          ✕
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </Form.Item>

            <Form.Item style={{ marginBottom: 0 }}>
              <Button
                type="primary"
                htmlType="submit"
                loading={loading}
                size="large"
                block
                style={styles.submitBtn}
              >
                Submit Complaint
              </Button>
            </Form.Item>
          </Form>
        </div>
      </div>

      {/* Success Modal */}
      <Modal
        open={modalOpen}
        footer={null}
        closable={false}
        centered
        width={420}
      >
        <div style={styles.modalBody}>
          <div style={styles.modalIcon}>✅</div>
          <Title
            level={4}
            style={{ fontFamily: "Syne, sans-serif", marginBottom: 8 }}
          >
            Complaint Submitted!
          </Title>
          <Text type="secondary" style={{ display: "block", marginBottom: 24 }}>
            Save your tracking number to check the status anytime.
          </Text>

          <div style={styles.trackBox}>
            <Text strong style={{ fontSize: 22, letterSpacing: 2 }}>
              {trackingNo}
            </Text>
            <Button
              icon={<CopyOutlined />}
              type="text"
              onClick={copyTracking}
              style={{ color: "#555" }}
            />
          </div>

          <div style={styles.modalActions}>
            <Button
              block
              size="large"
              onClick={() => {
                setModalOpen(false);
                navigate(`/track?no=${trackingNo}`);
              }}
              style={styles.trackNowBtn}
            >
              Track Now
            </Button>
            <Button
              block
              size="large"
              type="text"
              onClick={() => setModalOpen(false)}
              style={{ marginTop: 8 }}
            >
              Raise Another
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    background: "#f5f5f0",
  },
  header: {
    background: "#1a1a2e",
    padding: "0 24px",
  },
  headerInner: {
    maxWidth: 780,
    margin: "0 auto",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    padding: "14px 0",
  },
  logo: {
    color: "#fff",
    margin: 0,
    fontFamily: "Syne, sans-serif",
    fontSize: 20,
  },
  logoSub: {
    color: "#aaa",
    fontSize: 11,
    display: "block",
    marginTop: -2,
  },
  trackBtn: {
    background: "transparent",
    border: "1px solid #444",
    color: "#ddd",
  },
  hero: {
    background: "#1a1a2e",
    textAlign: "center",
    padding: "48px 24px 64px",
  },
  heroTitle: {
    color: "#fff",
    fontFamily: "Syne, sans-serif",
    fontSize: 36,
    marginBottom: 10,
  },
  heroSub: {
    color: "#aaa",
    fontSize: 15,
  },
  cardWrap: {
    maxWidth: 780,
    margin: "-32px auto 48px",
    padding: "0 16px",
  },
  card: {
    background: "#fff",
    borderRadius: 12,
    padding: "32px",
    boxShadow: "0 4px 24px rgba(0,0,0,0.08)",
  },
  row: {
    display: "flex",
    gap: 16,
  },
  submitBtn: {
    background: "#1a1a2e",
    border: "none",
    height: 48,
    fontSize: 15,
    fontWeight: 600,
  },
  modalBody: {
    textAlign: "center",
    padding: "16px 8px",
  },
  modalIcon: {
    fontSize: 40,
    marginBottom: 12,
  },
  trackBox: {
    background: "#f5f5f0",
    borderRadius: 8,
    padding: "14px 20px",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
    border: "1px dashed #ccc",
  },
  modalActions: {
    marginTop: 4,
  },
  trackNowBtn: {
    background: "#1a1a2e",
    color: "#fff",
    border: "none",
    fontWeight: 600,
  },
};
