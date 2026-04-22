import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  Input,
  Button,
  Typography,
  Tag,
  Timeline,
  Spin,
  Empty,
  Divider,
  Rate,
  message,
} from "antd";
import {
  SearchOutlined,
  ArrowLeftOutlined,
  ClockCircleOutlined,
  CheckCircleOutlined,
  SyncOutlined,
  UserOutlined,
  StarOutlined,
} from "@ant-design/icons";
import api from "../api/axios";
import dayjs from "dayjs";

const { Title, Text } = Typography;

const STATUS_CONFIG = {
  pending: {
    color: "default",
    label: "Pending",
    icon: <ClockCircleOutlined />,
  },
  assigned: { color: "blue", label: "Assigned", icon: <UserOutlined /> },
  in_progress: {
    color: "orange",
    label: "In Progress",
    icon: <SyncOutlined spin />,
  },
  resolved: {
    color: "green",
    label: "Resolved",
    icon: <CheckCircleOutlined />,
  },
};

const CATEGORY_LABELS = {
  internet: "Internet Issue",
  electricity: "Electricity",
  water: "Water Leakage",
  cleaning: "Cleaning",
  maintenance: "Maintenance",
  other: "Other",
};

export default function TrackComplaint() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [inputNo, setInputNo] = useState(searchParams.get("no") || "");
  const [loading, setLoading] = useState(false);
  const [complaint, setComplaint] = useState(null);
  const [logs, setLogs] = useState([]);
  const [feedback, setFeedback] = useState(null);
  const [searched, setSearched] = useState(false);

  // auto search if tracking_no came from URL
  useEffect(() => {
    if (searchParams.get("no")) handleSearch();
  }, []);

  const handleSearch = async () => {
    const no = inputNo.trim();
    if (!no) return message.warning("Enter a tracking number");
    setLoading(true);
    setSearched(true);
    setComplaint(null);
    setLogs([]);
    setFeedback(null);
    try {
      const res = await api.get(`/complaints/track.php?tracking_no=${no}`);
      setComplaint(res.data.complaint);
      setLogs(res.data.logs || []);

      // fetch feedback if resolved
      if (res.data.complaint.status === "resolved") {
        try {
          const fb = await api.get(
            `/feedback/get.php?complaint_id=${res.data.complaint.id}`,
          );
          setFeedback(fb.data.feedback || null);
        } catch (_) {}
      }
    } catch (err) {
      setComplaint(null);
    } finally {
      setLoading(false);
    }
  };

  const statusCfg = complaint ? STATUS_CONFIG[complaint.status] : null;

  return (
    <div style={styles.page}>
      {/* Header */}
      <div style={styles.header}>
        <div style={styles.headerInner}>
          <Button
            icon={<ArrowLeftOutlined />}
            type="text"
            onClick={() => navigate("/")}
            style={{ color: "#fff" }}
          >
            Back
          </Button>
          <Title level={4} style={styles.headerTitle}>
            CampusDesk
          </Title>
          <div style={{ width: 80 }} />
        </div>
      </div>

      {/* Search Bar */}
      <div style={styles.searchSection}>
        <Title level={3} style={styles.searchTitle}>
          Track Your Complaint
        </Title>
        <Text style={styles.searchSub}>
          Enter the tracking number you received after submission
        </Text>
        <div style={styles.searchRow}>
          <Input
            size="large"
            placeholder="e.g. CMP-2024-00001"
            value={inputNo}
            onChange={(e) => setInputNo(e.target.value.toUpperCase())}
            onPressEnter={handleSearch}
            style={styles.searchInput}
          />
          <Button
            type="primary"
            size="large"
            icon={<SearchOutlined />}
            onClick={handleSearch}
            loading={loading}
            style={styles.searchBtn}
          >
            Search
          </Button>
        </div>
      </div>

      {/* Results */}
      <div style={styles.resultWrap}>
        {loading && (
          <div style={styles.centered}>
            <Spin size="large" />
          </div>
        )}

        {!loading && searched && !complaint && (
          <div style={styles.centered}>
            <Empty description="No complaint found with this tracking number" />
          </div>
        )}

        {!loading && complaint && (
          <div style={styles.resultCard}>
            {/* Top row — tracking no + status */}
            <div style={styles.topRow}>
              <div>
                <Text type="secondary" style={{ fontSize: 12 }}>
                  TRACKING NUMBER
                </Text>
                <Title
                  level={4}
                  style={{
                    margin: 0,
                    fontFamily: "Syne, sans-serif",
                    letterSpacing: 1,
                  }}
                >
                  {complaint.tracking_no}
                </Title>
              </div>
              <Tag
                icon={statusCfg.icon}
                color={statusCfg.color}
                style={styles.statusTag}
              >
                {statusCfg.label}
              </Tag>
            </div>

            <Divider style={{ margin: "16px 0" }} />

            {/* Info Grid */}
            <div style={styles.infoGrid}>
              <InfoItem
                label="Complainant"
                value={complaint.complainant_name}
              />
              <InfoItem
                label="Category"
                value={
                  CATEGORY_LABELS[complaint.category] || complaint.category
                }
              />
              <InfoItem label="Location" value={complaint.location} />
              <InfoItem
                label="Priority"
                value={
                  <Tag
                    color={
                      complaint.priority === "high"
                        ? "red"
                        : complaint.priority === "medium"
                          ? "gold"
                          : "default"
                    }
                  >
                    {complaint.priority?.toUpperCase()}
                  </Tag>
                }
              />
              <InfoItem
                label="Submitted"
                value={dayjs(complaint.created_at).format(
                  "DD MMM YYYY, hh:mm A",
                )}
              />
              {complaint.assigned_worker_name && (
                <InfoItem
                  label="Assigned To"
                  value={complaint.assigned_worker_name}
                />
              )}
            </div>

            <Divider style={{ margin: "16px 0" }} />

            {/* Description */}
            <div style={{ marginBottom: 24 }}>
              <Text type="secondary" style={styles.sectionLabel}>
                DESCRIPTION
              </Text>
              <Text style={{ display: "block", marginTop: 6, lineHeight: 1.7 }}>
                {complaint.description}
              </Text>
            </div>

            {/* Timeline */}
            {logs.length > 0 && (
              <>
                <Text type="secondary" style={styles.sectionLabel}>
                  STATUS HISTORY
                </Text>
                <div style={{ marginTop: 14 }}>
                  <Timeline
                    items={logs.map((log, i) => ({
                      color: i === logs.length - 1 ? "green" : "blue",
                      children: (
                        <div key={log.id}>
                          <Text strong style={{ textTransform: "capitalize" }}>
                            {log.new_status?.replace("_", " ")}
                          </Text>
                          {log.note && (
                            <Text
                              type="secondary"
                              style={{ display: "block", fontSize: 13 }}
                            >
                              {log.note}
                            </Text>
                          )}
                          <Text type="secondary" style={{ fontSize: 12 }}>
                            {dayjs(log.changed_at).format(
                              "DD MMM YYYY, hh:mm A",
                            )}
                          </Text>
                        </div>
                      ),
                    }))}
                  />
                </div>
              </>
            )}

            {/* Feedback Section */}
            {feedback && (
              <>
                <Divider style={{ margin: "16px 0" }} />
                <Text type="secondary" style={styles.sectionLabel}>
                  WORKER FEEDBACK
                </Text>
                <div style={styles.feedbackBox}>
                  <Rate
                    disabled
                    value={feedback.rating}
                    style={{ fontSize: 16 }}
                  />
                  {feedback.comment && (
                    <Text
                      style={{
                        display: "block",
                        marginTop: 8,
                        fontStyle: "italic",
                        color: "#555",
                      }}
                    >
                      "{feedback.comment}"
                    </Text>
                  )}
                  <Text
                    type="secondary"
                    style={{ fontSize: 12, display: "block", marginTop: 4 }}
                  >
                    — {feedback.worker_name},{" "}
                    {dayjs(feedback.created_at).format("DD MMM YYYY")}
                  </Text>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function InfoItem({ label, value }) {
  return (
    <div style={{ marginBottom: 12 }}>
      <Text
        type="secondary"
        style={{ fontSize: 11, display: "block", marginBottom: 2 }}
      >
        {label.toUpperCase()}
      </Text>
      <Text strong>{value}</Text>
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
    maxWidth: 700,
    margin: "0 auto",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    padding: "14px 0",
  },
  headerTitle: {
    color: "#fff",
    margin: 0,
    fontFamily: "Syne, sans-serif",
  },
  searchSection: {
    background: "#1a1a2e",
    textAlign: "center",
    padding: "40px 24px 56px",
  },
  searchTitle: {
    color: "#fff",
    fontFamily: "Syne, sans-serif",
    marginBottom: 8,
  },
  searchSub: {
    color: "#aaa",
    display: "block",
    marginBottom: 24,
  },
  searchRow: {
    display: "flex",
    gap: 10,
    maxWidth: 520,
    margin: "0 auto",
  },
  searchInput: {
    flex: 1,
    fontFamily: "monospace",
    fontSize: 15,
    letterSpacing: 1,
  },
  searchBtn: {
    background: "#e8b84b",
    border: "none",
    color: "#1a1a2e",
    fontWeight: 700,
  },
  resultWrap: {
    maxWidth: 700,
    margin: "-28px auto 48px",
    padding: "0 16px",
  },
  centered: {
    display: "flex",
    justifyContent: "center",
    padding: "60px 0",
  },
  resultCard: {
    background: "#fff",
    borderRadius: 12,
    padding: "28px",
    boxShadow: "0 4px 24px rgba(0,0,0,0.08)",
  },
  topRow: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  statusTag: {
    fontSize: 13,
    padding: "4px 12px",
    borderRadius: 20,
  },
  infoGrid: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: "4px 24px",
  },
  sectionLabel: {
    fontSize: 11,
    letterSpacing: 1,
    fontWeight: 600,
  },
  feedbackBox: {
    background: "#f9f9f6",
    borderRadius: 8,
    padding: "14px 16px",
    marginTop: 10,
    borderLeft: "3px solid #e8b84b",
  },
};
