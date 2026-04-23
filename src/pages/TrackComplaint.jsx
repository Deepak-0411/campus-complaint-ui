import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  Input,
  Button,
  Typography,
  Timeline,
  Spin,
  Empty,
  Divider,
  Rate,
  Form,
  Upload,
  message,
} from "antd";
import {
  SearchOutlined,
  ArrowLeftOutlined,
  ClockCircleOutlined,
  CheckCircleOutlined,
  SyncOutlined,
  UserOutlined,
  WifiOutlined,
  BulbOutlined,
  DropboxOutlined,
  ClearOutlined,
  ToolOutlined,
  FileTextOutlined,
  UploadOutlined,
  SendOutlined,
} from "@ant-design/icons";
import api from "../api/axios";
import dayjs from "dayjs";

const { Title, Text } = Typography;
const { TextArea } = Input;

// ── Design tokens ──────────────────────────────────────────────
const STATUS_CONFIG = {
  pending: {
    bg: "#fef3c7", color: "#92400e", border: "#fde68a",
    label: "Pending", icon: <ClockCircleOutlined />, dot: "#f59e0b",
  },
  assigned: {
    bg: "#dbeafe", color: "#1e40af", border: "#bfdbfe",
    label: "Assigned", icon: <UserOutlined />, dot: "#3b82f6",
  },
  in_progress: {
    bg: "#ede9fe", color: "#5b21b6", border: "#ddd6fe",
    label: "In Progress", icon: <SyncOutlined />, dot: "#8b5cf6",
  },
  resolved: {
    bg: "#d1fae5", color: "#065f46", border: "#a7f3d0",
    label: "Resolved", icon: <CheckCircleOutlined />, dot: "#10b981",
  },
};

const PRIORITY_COLORS = { low: "#10b981", medium: "#f59e0b", high: "#ef4444" };

const CATEGORY_MAP = {
  internet:    { label: "Internet Issue",  icon: <WifiOutlined /> },
  electricity: { label: "Electricity",     icon: <BulbOutlined /> },
  water:       { label: "Water Leakage",   icon: <DropboxOutlined /> },
  cleaning:    { label: "Cleaning",        icon: <ClearOutlined /> },
  maintenance: { label: "Maintenance",     icon: <ToolOutlined /> },
  other:       { label: "Other",           icon: <FileTextOutlined /> },
};

// ── Helpers ────────────────────────────────────────────────────
function SectionLabel({ children }) {
  return (
    <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: 1, color: "#94a3b8", marginBottom: 10, textTransform: "uppercase" }}>
      {children}
    </div>
  );
}

function InfoItem({ label, value }) {
  return (
    <div style={{ marginBottom: 14 }}>
      <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: 1, color: "#94a3b8", marginBottom: 3, textTransform: "uppercase" }}>
        {label}
      </div>
      <div style={{ fontSize: 14, color: "#1a1a2e", fontWeight: 500 }}>{value}</div>
    </div>
  );
}

function FeedbackCard({ title, feedback, accentColor }) {
  return (
    <div style={{ background: "#f8faff", borderRadius: 8, padding: "14px 16px", borderLeft: `3px solid ${accentColor}`, marginBottom: 12 }}>
      <div style={{ fontSize: 11, fontWeight: 700, color: accentColor, marginBottom: 8, textTransform: "uppercase", letterSpacing: 0.5 }}>
        {title}
      </div>
      <Rate disabled value={feedback.rating} style={{ fontSize: 15 }} />
      {feedback.comment && (
        <p style={{ margin: "8px 0 4px", fontStyle: "italic", color: "#475569", lineHeight: 1.6 }}>
          "{feedback.comment}"
        </p>
      )}
      {feedback.images && feedback.images.length > 0 && (
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 10 }}>
          {feedback.images.map((img, i) => (
            <a key={i} href={img} target="_blank" rel="noreferrer">
              <img src={img} alt={`feedback-img-${i}`} style={{ width: 72, height: 72, objectFit: "cover", borderRadius: 6, border: "1px solid #e2e8f0" }} />
            </a>
          ))}
        </div>
      )}
      <div style={{ fontSize: 12, color: "#94a3b8", marginTop: 8 }}>
        — {feedback.worker_name || feedback.given_by_name},{" "}
        {dayjs(feedback.created_at).format("DD MMM YYYY")}
      </div>
    </div>
  );
}

// ── Main component ─────────────────────────────────────────────
export default function TrackComplaint() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const [form] = Form.useForm();

  const [loading, setLoading] = useState(false);
  const [complaint, setComplaint] = useState(null);
  const [logs, setLogs] = useState([]);
  const [workerFeedback, setWorkerFeedback] = useState(null);
  const [userFeedback, setUserFeedback] = useState(null);
  const [searched, setSearched] = useState(false);

  // User feedback form state
  const [feedbackImages, setFeedbackImages] = useState([]);
  const [feedbackSubmitting, setFeedbackSubmitting] = useState(false);
  const [feedbackDone, setFeedbackDone] = useState(false);

  // The input box mirrors the URL param
  const inputNo = searchParams.get("no") || "";

  // Run search whenever the URL param changes
  useEffect(() => {
    if (inputNo) {
      runSearch(inputNo);
    } else {
      setComplaint(null);
      setLogs([]);
      setWorkerFeedback(null);
      setUserFeedback(null);
      setSearched(false);
      setFeedbackDone(false);
      form.resetFields();
      setFeedbackImages([]);
    }
  }, [inputNo]);

  const fetchFeedback = async (complaintId) => {
    try {
      const fb = await api.get(`/feedback/get.php?complaint_id=${complaintId}`);
      setWorkerFeedback(fb.data.worker_feedback || null);
      setUserFeedback(fb.data.user_feedback || null);
      if (fb.data.user_feedback) setFeedbackDone(true);
    } catch (_) {
      setWorkerFeedback(null);
      setUserFeedback(null);
    }
  };

  const runSearch = async (no) => {
    setLoading(true);
    setSearched(true);
    setComplaint(null);
    setLogs([]);
    setWorkerFeedback(null);
    setUserFeedback(null);
    setFeedbackDone(false);
    form.resetFields();
    setFeedbackImages([]);
    try {
      const res = await api.get(`/complaints/track.php?tracking_no=${no}`);
      setComplaint(res.data.complaint);
      setLogs(res.data.logs || []);
      if (res.data.complaint.status === "resolved") {
        await fetchFeedback(res.data.complaint.id);
      }
    } catch (err) {
      setComplaint(null);
    } finally {
      setLoading(false);
    }
  };

  // Called when user clicks Search or presses Enter
  const handleSearch = () => {
    const no = inputNo.trim().toUpperCase();
    if (!no) return message.warning("Enter a tracking number");
    // Update URL — this triggers the useEffect above
    setSearchParams({ no });
  };

  // Called on every keystroke in the input
  const handleInputChange = (e) => {
    const val = e.target.value.toUpperCase();
    if (val) {
      setSearchParams({ no: val }, { replace: true });
    } else {
      setSearchParams({}, { replace: true });
    }
  };

  const handleFeedbackSubmit = async (values) => {
    setFeedbackSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("tracking_no", complaint.tracking_no);
      formData.append("rating", values.rating);
      formData.append("comment", values.comment || "");
      formData.append("given_by_name", complaint.complainant_name);
      feedbackImages.forEach((img) => formData.append("images[]", img.file));

      await api.post("/feedback/submit.php", formData);
      message.success("Thank you for your feedback!");
      setFeedbackDone(true);
      form.resetFields();
      setFeedbackImages([]);
      await fetchFeedback(complaint.id);
    } catch (err) {
      message.error(err.response?.data?.message || "Failed to submit feedback");
    } finally {
      setFeedbackSubmitting(false);
    }
  };

  const handleImageUpload = (file) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      setFeedbackImages((prev) => [...prev, { uid: file.uid || Date.now(), name: file.name, file, preview: e.target.result }]);
    };
    reader.readAsDataURL(file);
    return false;
  };

  const statusCfg = complaint ? STATUS_CONFIG[complaint.status] : null;

  return (
    <div style={styles.page}>
      {/* Header */}
      <div style={styles.header}>
        <div style={styles.headerInner}>
          <Button icon={<ArrowLeftOutlined />} type="text" onClick={() => navigate("/")} style={{ color: "#b0b8cc" }}>
            Back
          </Button>
          <Title level={4} style={styles.headerTitle}>CampusDesk</Title>
          <div style={{ width: 80 }} />
        </div>
      </div>

      {/* Search Section */}
      <div style={styles.searchSection}>
        <Title level={3} style={styles.searchTitle}>Track Your Complaint</Title>
        <Text style={styles.searchSub}>Enter the tracking number you received after submission</Text>
        <div style={styles.searchRow}>
          <Input
            size="large"
            placeholder="e.g. CMP-2024-00001"
            value={inputNo}
            onChange={handleInputChange}
            onPressEnter={handleSearch}
            style={styles.searchInput}
          />
          <Button type="primary" size="large" icon={<SearchOutlined />} onClick={handleSearch} loading={loading} style={styles.searchBtn}>
            Search
          </Button>
        </div>
      </div>

      {/* Results */}
      <div style={styles.resultWrap}>
        {loading && <div style={styles.centered}><Spin size="large" /></div>}

        {!loading && searched && !complaint && (
          <div style={styles.centered}>
            <Empty description="No complaint found with this tracking number" />
          </div>
        )}

        {!loading && complaint && statusCfg && (
          <div style={styles.resultCard}>
            {/* Tracking + Status */}
            <div style={styles.topRow}>
              <div>
                <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: 1, color: "#94a3b8", marginBottom: 4, textTransform: "uppercase" }}>
                  Tracking Number
                </div>
                <Title level={4} style={{ margin: 0, fontFamily: "Syne, sans-serif", letterSpacing: 1 }}>
                  {complaint.tracking_no}
                </Title>
              </div>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "6px 14px", borderRadius: 20, fontSize: 13, fontWeight: 700, background: statusCfg.bg, color: statusCfg.color, border: `1px solid ${statusCfg.border}` }}>
                {statusCfg.icon} {statusCfg.label}
              </span>
            </div>

            <Divider style={{ margin: "18px 0" }} />

            {/* Info Grid */}
            <div style={styles.infoGrid}>
              <InfoItem label="Complainant" value={complaint.complainant_name} />
              <InfoItem label="Category" value={
                <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                  {CATEGORY_MAP[complaint.category]?.icon}
                  {CATEGORY_MAP[complaint.category]?.label || complaint.category}
                </span>
              } />
              <InfoItem label="Location" value={complaint.location} />
              <InfoItem label="Priority" value={
                <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                  <span style={{ width: 8, height: 8, borderRadius: "50%", background: PRIORITY_COLORS[complaint.priority] || "#999", display: "inline-block" }} />
                  {complaint.priority ? complaint.priority.charAt(0).toUpperCase() + complaint.priority.slice(1) : "—"}
                </span>
              } />
              <InfoItem label="Submitted" value={dayjs(complaint.created_at).format("DD MMM YYYY, hh:mm A")} />
              {complaint.assigned_worker_name && (
                <InfoItem label="Assigned To" value={complaint.assigned_worker_name} />
              )}
            </div>

            <Divider style={{ margin: "18px 0" }} />

            {/* Description */}
            <div style={{ marginBottom: 24 }}>
              <SectionLabel>Description</SectionLabel>
              <Text style={{ display: "block", lineHeight: 1.7, color: "#334155" }}>{complaint.description}</Text>
            </div>

            {/* Complaint images */}
            {complaint.images && complaint.images.length > 0 && (
              <>
                <SectionLabel>Attached Images</SectionLabel>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 24 }}>
                  {complaint.images.map((img, i) => (
                    <a key={i} href={img} target="_blank" rel="noreferrer">
                      <img src={img} alt={`img-${i}`} style={{ width: 80, height: 80, objectFit: "cover", borderRadius: 6, border: "1px solid #e2e8f0" }} />
                    </a>
                  ))}
                </div>
              </>
            )}

            {/* Status Timeline */}
            {logs.length > 0 && (
              <>
                <SectionLabel>Status History</SectionLabel>
                <Timeline
                  style={{ marginBottom: 8 }}
                  items={logs.map((log, i) => {
                    const cfg = STATUS_CONFIG[log.new_status];
                    return {
                      color: cfg?.dot || (i === logs.length - 1 ? "#10b981" : "#3b82f6"),
                      children: (
                        <div key={log.id} style={{ paddingBottom: 4 }}>
                          <Text strong style={{ textTransform: "capitalize", color: "#1a1a2e" }}>
                            {log.new_status?.replace(/_/g, " ")}
                          </Text>
                          {log.note && (
                            <Text type="secondary" style={{ display: "block", fontSize: 13, marginTop: 2 }}>{log.note}</Text>
                          )}
                          <Text type="secondary" style={{ fontSize: 12 }}>
                            {dayjs(log.changed_at).format("DD MMM YYYY, hh:mm A")}
                          </Text>
                        </div>
                      ),
                    };
                  })}
                />
              </>
            )}

            {/* Feedback section — only when resolved */}
            {complaint.status === "resolved" && (
              <>
                <Divider style={{ margin: "18px 0" }} />
                <SectionLabel>Feedback</SectionLabel>

                {/* User feedback — show if submitted */}
                {userFeedback && (
                  <FeedbackCard title="Your Feedback" feedback={userFeedback} accentColor="#10b981" />
                )}

                {/* User feedback form — show if not yet submitted */}
                {!feedbackDone && (
                  <div style={{ background: "#f8faff", borderRadius: 8, padding: "20px", border: "1px solid #e2e8f0", marginTop: 8 }}>
                    <div style={{ fontSize: 13, fontWeight: 600, color: "#1a1a2e", marginBottom: 16 }}>
                      Share your experience
                    </div>
                    <Form form={form} layout="vertical" onFinish={handleFeedbackSubmit} requiredMark={false}>
                      <Form.Item
                        label="Rating"
                        name="rating"
                        rules={[{ required: true, message: "Please give a rating" }]}
                      >
                        <Rate />
                      </Form.Item>

                      <Form.Item label="Comment (optional)" name="comment">
                        <TextArea rows={3} placeholder="How was the resolution? Any feedback?" style={{ borderRadius: 8 }} />
                      </Form.Item>

                      <Form.Item label="Upload Images (optional)">
                        <Upload
                          multiple
                          beforeUpload={handleImageUpload}
                          onRemove={(file) => setFeedbackImages((prev) => prev.filter((f) => f.uid !== file.uid))}
                          listType="picture-card"
                          accept="image/jpeg,image/png,image/gif,image/webp"
                          maxCount={5}
                          fileList={feedbackImages.map((img) => ({
                            uid: img.uid,
                            name: img.name,
                            status: "done",
                            thumbUrl: img.preview,
                          }))}
                          showUploadList={{ showPreviewIcon: false }}
                        >
                          {feedbackImages.length < 5 && (
                            <div>
                              <UploadOutlined />
                              <div style={{ marginTop: 8, fontSize: 12 }}>Upload</div>
                            </div>
                          )}
                        </Upload>
                        <Text type="secondary" style={{ fontSize: 12 }}>Max 5 images · 5 MB each</Text>
                      </Form.Item>

                      <Form.Item style={{ marginBottom: 0 }}>
                        <Button
                          type="primary"
                          htmlType="submit"
                          loading={feedbackSubmitting}
                          icon={<SendOutlined />}
                          style={{ background: "#1a1a2e", border: "none", borderRadius: 8, height: 42, fontWeight: 600 }}
                        >
                          Submit Feedback
                        </Button>
                      </Form.Item>
                    </Form>
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

const styles = {
  page: { minHeight: "100vh", background: "#f4f6fb" },
  header: { background: "#1a1a2e", padding: "0 24px" },
  headerInner: {
    maxWidth: 700, margin: "0 auto", display: "flex",
    justifyContent: "space-between", alignItems: "center", padding: "14px 0",
  },
  headerTitle: { color: "#fff", margin: 0, fontFamily: "Syne, sans-serif" },
  searchSection: {
    background: "linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)",
    textAlign: "center", padding: "48px 24px 68px",
  },
  searchTitle: { color: "#fff", fontFamily: "Syne, sans-serif", marginBottom: 8 },
  searchSub: { color: "#b0b8cc", display: "block", marginBottom: 28, fontSize: 14 },
  searchRow: { display: "flex", gap: 10, maxWidth: 520, margin: "0 auto" },
  searchInput: { flex: 1, fontFamily: "monospace", fontSize: 15, letterSpacing: 1, borderRadius: 8 },
  searchBtn: { background: "#4f6ef7", border: "none", borderRadius: 8, fontWeight: 600, minWidth: 100 },
  resultWrap: { maxWidth: 700, margin: "-32px auto 48px", padding: "0 16px" },
  centered: { display: "flex", justifyContent: "center", padding: "60px 0" },
  resultCard: { background: "#fff", borderRadius: 10, padding: "28px", boxShadow: "0 4px 24px rgba(0,0,0,0.08)" },
  topRow: { display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 12 },
  infoGrid: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: "4px 24px" },
};
