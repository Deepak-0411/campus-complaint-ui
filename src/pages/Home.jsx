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
  CheckCircleFilled,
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
      formData.append("complainant_name", values.complainant_name);
      formData.append("complainant_email", values.complainant_email || "");
      formData.append("complainant_phone", values.complainant_phone || "");
      formData.append("category", values.category);
      formData.append("location", values.location);
      formData.append("description", values.description);
      formData.append("priority", values.priority || "medium");

      images.forEach((img) => {
        formData.append("images[]", img.file);
      });

      const res = await api.post("/complaints/create.php", formData);
      setTrackingNo(res.data.tracking_no);
      setModalOpen(true);
      form.resetFields();
      setImages([]);
    } catch (err) {
      message.error(err.response?.data?.message || "Something went wrong. Please try again.");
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
          uid: file.uid || Date.now(),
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
                <Input placeholder="e.g. Rahul Sharma" size="large" style={styles.input} />
              </Form.Item>

              <Form.Item
                label="Phone"
                name="complainant_phone"
                rules={[
                  { required: true, message: "Please enter your phone number" },
                  {
                    pattern: /^[6-9]\d{9}$/,
                    message: "Enter a valid 10-digit Indian mobile number",
                  },
                ]}
                style={{ flex: 1 }}
              >
                <Input placeholder="e.g. 9876543210" size="large" style={styles.input} maxLength={10} />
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
              <Input placeholder="your@email.com" size="large" style={styles.input} />
            </Form.Item>

            <div style={styles.row}>
              <Form.Item
                label="Category"
                name="category"
                rules={[{ required: true, message: "Select a category" }]}
                style={{ flex: 1 }}
              >
                <Select placeholder="Select issue type" size="large" style={styles.input}>
                  {CATEGORIES.map((c) => (
                    <Option key={c.value} value={c.value}>
                      <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                        {c.icon}
                        {c.label}
                      </span>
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
                <Select placeholder="Where is the issue?" size="large" style={styles.input}>
                  {LOCATIONS.map((l) => (
                    <Option key={l} value={l}>
                      {l}
                    </Option>
                  ))}
                </Select>
              </Form.Item>
            </div>

            <Form.Item label="Priority" name="priority" initialValue="medium">
              <Select size="large" style={styles.input}>
                <Option value="low">
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                    <span style={{ width: 8, height: 8, borderRadius: "50%", background: "#10b981", display: "inline-block" }} />
                    Low
                  </span>
                </Option>
                <Option value="medium">
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                    <span style={{ width: 8, height: 8, borderRadius: "50%", background: "#f59e0b", display: "inline-block" }} />
                    Medium
                  </span>
                </Option>
                <Option value="high">
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                    <span style={{ width: 8, height: 8, borderRadius: "50%", background: "#ef4444", display: "inline-block" }} />
                    High
                  </span>
                </Option>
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
                style={{ borderRadius: 8 }}
              />
            </Form.Item>

            <Form.Item label="Upload Images (optional)">
              <Upload
                multiple
                beforeUpload={handleImageUpload}
                onRemove={(file) => removeImage(file.uid)}
                listType="picture-card"
                accept="image/jpeg,image/png,image/gif,image/webp"
                maxCount={5}
                fileList={images.map((img) => ({
                  uid: img.uid,
                  name: img.name,
                  status: "done",
                  thumbUrl: img.preview,
                }))}
                showUploadList={{ showPreviewIcon: false }}
              >
                {images.length < 5 && (
                  <div>
                    <UploadOutlined />
                    <div style={{ marginTop: 8, fontSize: 12 }}>Upload</div>
                  </div>
                )}
              </Upload>
              <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                Max 5 images · JPEG, PNG, GIF, WEBP · 5 MB each
              </Typography.Text>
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
          <CheckCircleFilled style={{ fontSize: 48, color: "#10b981", marginBottom: 16 }} />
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
            <Text strong style={{ fontSize: 22, letterSpacing: 2, fontFamily: "monospace" }}>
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
    background: "#f4f6fb",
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
    border: "1px solid rgba(255,255,255,0.35)",
    color: "#fff",
    borderRadius: 8,
  },
  hero: {
    background: "linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)",
    textAlign: "center",
    padding: "60px 24px 80px",
  },
  heroTitle: {
    color: "#fff",
    fontFamily: "Syne, sans-serif",
    fontSize: 38,
    marginBottom: 12,
  },
  heroSub: {
    color: "#b0b8cc",
    fontSize: 15,
    display: "block",
  },
  cardWrap: {
    maxWidth: 780,
    margin: "-40px auto 48px",
    padding: "0 16px",
  },
  card: {
    background: "#ffffff",
    borderRadius: 10,
    padding: "32px",
    boxShadow: "0 4px 24px rgba(0,0,0,0.08)",
  },
  row: {
    display: "flex",
    gap: 16,
  },
  input: {
    borderRadius: 8,
  },
  submitBtn: {
    background: "#1a1a2e",
    border: "none",
    height: 48,
    fontSize: 15,
    fontWeight: 600,
    borderRadius: 8,
  },
  modalBody: {
    textAlign: "center",
    padding: "16px 8px",
  },
  trackBox: {
    background: "#f4f6fb",
    borderRadius: 8,
    padding: "14px 20px",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
    border: "1px dashed #c8d0e0",
  },
  modalActions: {
    marginTop: 4,
  },
  trackNowBtn: {
    background: "#1a1a2e",
    color: "#fff",
    border: "none",
    fontWeight: 600,
    borderRadius: 8,
    height: 44,
  },
};
