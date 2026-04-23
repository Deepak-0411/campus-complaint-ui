import { useState, useEffect } from "react";
import {
  Table,
  Button,
  Modal,
  Form,
  Select,
  Typography,
  Space,
  Input,
  message,
  Layout,
  Rate,
  Tooltip,
  Drawer,
  Grid,
  Upload,
  Divider,
  Spin,
} from "antd";
import {
  LogoutOutlined,
  UserOutlined,
  CheckCircleOutlined,
  EditOutlined,
  PictureOutlined,
  WifiOutlined,
  BulbOutlined,
  DropboxOutlined,
  ClearOutlined,
  ToolOutlined,
  FileTextOutlined,
  PhoneOutlined,
  MailOutlined,
  SyncOutlined,
  ArrowRightOutlined,
  UploadOutlined,
} from "@ant-design/icons";
import { useAuth } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";
import dayjs from "dayjs";

const { Title, Text } = Typography;
const { Header, Content } = Layout;
const { TextArea } = Input;
const { useBreakpoint } = Grid;

// ── Design tokens ──────────────────────────────────────────────
const STATUS_MAP = {
  assigned:    { label: "Assigned",    nextStatus: "in_progress", bg: "#dbeafe", color: "#1e40af", border: "#bfdbfe" },
  in_progress: { label: "In Progress", nextStatus: "resolved",    bg: "#ede9fe", color: "#5b21b6", border: "#ddd6fe" },
  resolved:    { label: "Resolved",    nextStatus: null,           bg: "#d1fae5", color: "#065f46", border: "#a7f3d0" },
};

const PRIORITY_COLORS = { low: "#10b981", medium: "#f59e0b", high: "#ef4444" };

const CATEGORY_MAP = {
  internet:    { label: "Internet",      icon: <WifiOutlined /> },
  electricity: { label: "Electricity",   icon: <BulbOutlined /> },
  water:       { label: "Water Leakage", icon: <DropboxOutlined /> },
  cleaning:    { label: "Cleaning",      icon: <ClearOutlined /> },
  maintenance: { label: "Maintenance",   icon: <ToolOutlined /> },
  other:       { label: "Other",         icon: <FileTextOutlined /> },
};

// ── Helpers ────────────────────────────────────────────────────
function StatusBadge({ status }) {
  const cfg = STATUS_MAP[status] || { label: status, bg: "#f0f0f0", color: "#555", border: "#ddd" };
  return (
    <span
      style={{
        display: "inline-block",
        padding: "2px 10px",
        borderRadius: 8,
        fontSize: 12,
        fontWeight: 600,
        background: cfg.bg,
        color: cfg.color,
        border: `1px solid ${cfg.border}`,
        whiteSpace: "nowrap",
      }}
    >
      {cfg.label}
    </span>
  );
}

function PriorityCell({ priority }) {
  const color = PRIORITY_COLORS[priority] || "#999";
  return (
    <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
      <span
        style={{
          width: 8,
          height: 8,
          borderRadius: "50%",
          background: color,
          display: "inline-block",
          flexShrink: 0,
        }}
      />
      {priority ? priority.charAt(0).toUpperCase() + priority.slice(1) : "—"}
    </span>
  );
}

function StatCard({ label, value, color, icon }) {
  return (
    <div
      style={{
        background: "#fff",
        borderRadius: 10,
        padding: "16px 20px",
        boxShadow: "0 1px 6px rgba(0,0,0,0.07)",
        display: "flex",
        alignItems: "center",
        gap: 14,
        flex: 1,
        minWidth: 120,
      }}
    >
      <div
        style={{
          width: 40,
          height: 40,
          borderRadius: 10,
          background: color + "1a",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: 18,
          color: color,
          flexShrink: 0,
        }}
      >
        {icon}
      </div>
      <div>
        <div style={{ fontSize: 22, fontWeight: 700, lineHeight: 1.2, color: "#1a1a2e" }}>{value}</div>
        <div style={{ fontSize: 12, color: "#888", marginTop: 2 }}>{label}</div>
      </div>
    </div>
  );
}

function DrawerInfoRow({ label, children }) {
  return (
    <div style={{ marginBottom: 18 }}>
      <div
        style={{
          fontSize: 10,
          fontWeight: 700,
          letterSpacing: 1,
          color: "#94a3b8",
          marginBottom: 4,
          textTransform: "uppercase",
        }}
      >
        {label}
      </div>
      <div style={{ fontSize: 14, color: "#1a1a2e" }}>{children}</div>
    </div>
  );
}

// ── Main component ─────────────────────────────────────────────
export default function WorkerDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const screens = useBreakpoint();
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedTask, setSelectedTask] = useState(null);
  const [detailsDrawer, setDetailsDrawer] = useState(false);
  const [drawerFeedback, setDrawerFeedback] = useState(null);
  const [drawerFeedbackLoading, setDrawerFeedbackLoading] = useState(false);
  const [statusModal, setStatusModal] = useState(false);
  const [form] = Form.useForm();
  const [filter, setFilter] = useState("all");
  const [feedbackImages, setFeedbackImages] = useState([]);

  useEffect(() => {
    fetchTasks();
  }, []);

  const fetchTasks = async () => {
    try {
      setLoading(true);
      const res = await api.get("/complaints/worker_tasks.php");
      setTasks(res.data.data || []);
    } catch (err) {
      message.error("Failed to load tasks");
    } finally {
      setLoading(false);
    }
  };

  const handleViewDetails = async (task) => {
    setSelectedTask(task);
    setDrawerFeedback(null);
    setDetailsDrawer(true);
    if (task.status === "resolved") {
      setDrawerFeedbackLoading(true);
      try {
        const res = await api.get(`/feedback/get.php?complaint_id=${task.id}`);
        setDrawerFeedback(res.data.worker_feedback || null);
      } catch (_) {
        setDrawerFeedback(null);
      } finally {
        setDrawerFeedbackLoading(false);
      }
    }
  };

  const handleStatusUpdate = (task) => {
    setSelectedTask(task);
    form.resetFields();
    setFeedbackImages([]);
    setStatusModal(true);
  };

  const handleStatusSubmit = async (values) => {
    try {
      const nextStatus = STATUS_MAP[selectedTask.status]?.nextStatus;
      if (!nextStatus) return;

      const complaintId = selectedTask.complaint_id || selectedTask.id;

      await api.put("/complaints/worker_update.php", {
        complaint_id: complaintId,
        status: nextStatus,
        note: values.note || "",
      });

      if (nextStatus === "resolved") {
        const formData = new FormData();
        formData.append("complaint_id", complaintId);
        formData.append("rating", values.rating || 1);
        formData.append("comment", values.feedback_comment || "");
        feedbackImages.forEach((img) => formData.append("images[]", img.file));
        await api.post("/feedback/submit.php", formData);
      }

      message.success("Status updated successfully!");
      setStatusModal(false);
      setFeedbackImages([]);
      fetchTasks();
    } catch (err) {
      message.error(err.response?.data?.message || "Failed to update status");
    }
  };

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const filteredTasks =
    filter === "all" ? tasks : tasks.filter((t) => t.status === filter);

  const activeCount   = tasks.filter((t) => t.status === "assigned" || t.status === "in_progress").length;
  const resolvedCount = tasks.filter((t) => t.status === "resolved").length;

  const columns = [
    {
      title: "Tracking #",
      dataIndex: "tracking_no",
      key: "tracking_no",
      width: 130,
      render: (text) => (
        <Text strong style={{ fontFamily: "monospace", fontSize: 13 }}>{text}</Text>
      ),
    },
    {
      title: "Category",
      dataIndex: "category",
      key: "category",
      render: (cat) => {
        const cfg = CATEGORY_MAP[cat];
        return (
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              padding: "2px 10px",
              borderRadius: 8,
              background: "#f4f6fb",
              color: "#1a1a2e",
              fontSize: 12,
              fontWeight: 500,
              border: "1px solid #e2e8f0",
            }}
          >
            {cfg?.icon}
            {cfg?.label || cat}
          </span>
        );
      },
      responsive: ["sm"],
    },
    {
      title: "Complainant",
      dataIndex: "complainant_name",
      key: "complainant_name",
      responsive: ["md"],
    },
    {
      title: "Location",
      dataIndex: "location",
      key: "location",
      render: (loc) => <Text type="secondary">{loc}</Text>,
      responsive: ["lg"],
    },
    {
      title: "Priority",
      dataIndex: "priority",
      key: "priority",
      render: (pri) => <PriorityCell priority={pri} />,
      responsive: ["md"],
    },
    {
      title: "Status",
      dataIndex: "status",
      key: "status",
      render: (status) => <StatusBadge status={status} />,
    },
    {
      title: "Assigned",
      dataIndex: "assigned_at",
      key: "assigned_at",
      render: (date) => (
        <Text type="secondary" style={{ fontSize: 12 }}>
          {dayjs(date).format("DD MMM")}
        </Text>
      ),
      responsive: ["lg"],
    },
    {
      title: "Images",
      dataIndex: "images",
      key: "images",
      render: (images) =>
        images && images.length > 0 ? (
          <Button
            size="small"
            icon={<PictureOutlined />}
            style={{
              borderRadius: 6,
              border: "1px solid #d0d7e3",
              color: "#4f6ef7",
              background: "#fff",
            }}
          >
            {images.length}
          </Button>
        ) : (
          <Text type="secondary">—</Text>
        ),
      responsive: ["md"],
    },
    {
      title: "Action",
      key: "action",
      render: (_, record) => (
        <Space wrap size={4}>
          <Tooltip title="View Details">
            <Button
              size="small"
              onClick={() => handleViewDetails(record)}
              style={{ borderRadius: 6, borderColor: "#d0d7e3" }}
            >
              Details
            </Button>
          </Tooltip>
          {record.status !== "resolved" && (
            <Tooltip title="Update Status">
              <Button
                type="primary"
                size="small"
                icon={<CheckCircleOutlined />}
                onClick={() => handleStatusUpdate(record)}
                style={{ borderRadius: 6, background: "#4f6ef7", border: "none" }}
              >
                {screens.sm ? "Update" : ""}
              </Button>
            </Tooltip>
          )}
        </Space>
      ),
    },
  ];

  return (
    <Layout style={{ minHeight: "100vh", background: "#f4f6fb" }}>
      {/* Header */}
      <Header
        style={{
          background: "#1a1a2e",
          padding: screens.xs ? "0 12px" : "0 32px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          height: 60,
          lineHeight: "60px",
        }}
      >
        <Title
          level={4}
          style={{
            color: "#fff",
            margin: 0,
            fontFamily: "Syne, sans-serif",
            fontSize: screens.xs ? 15 : 18,
          }}
        >
          {screens.xs ? "My Tasks" : "CampusDesk — My Tasks"}
        </Title>
        <Space size={screens.xs ? "small" : "middle"} align="center">
          {screens.sm && (
            <span style={{ color: "#b0b8cc", fontSize: 13 }}>
              <UserOutlined style={{ marginRight: 6 }} />
              {user?.name}
            </span>
          )}
          <Button
            icon={<LogoutOutlined />}
            onClick={handleLogout}
            style={{
              background: "transparent",
              color: "#b0b8cc",
              border: "1px solid rgba(255,255,255,0.15)",
              borderRadius: 6,
            }}
            size="small"
          >
            {screens.sm ? "Logout" : ""}
          </Button>
        </Space>
      </Header>

      <Content style={{ padding: screens.xs ? "16px 12px" : "24px 32px" }}>
        {/* Stat Cards */}
        <div style={{ display: "flex", gap: 12, marginBottom: 20, flexWrap: "wrap" }}>
          <StatCard
            label="Total Tasks"
            value={tasks.length}
            color="#4f6ef7"
            icon={<FileTextOutlined />}
          />
          <StatCard
            label="Active"
            value={activeCount}
            color="#8b5cf6"
            icon={<SyncOutlined />}
          />
          <StatCard
            label="Resolved"
            value={resolvedCount}
            color="#10b981"
            icon={<CheckCircleOutlined />}
          />
        </div>

        {/* Table Card */}
        <div
          style={{
            background: "#fff",
            borderRadius: 10,
            padding: screens.xs ? "12px" : "24px",
            boxShadow: "0 1px 6px rgba(0,0,0,0.07)",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: 20,
              flexWrap: "wrap",
              gap: 12,
            }}
          >
            <div>
              <Title level={5} style={{ margin: 0, fontFamily: "Syne, sans-serif" }}>
                Assigned Tasks
              </Title>
              <Text type="secondary" style={{ fontSize: 12 }}>
                {filteredTasks.length} shown · {activeCount} active
              </Text>
            </div>
            <Select
              value={filter}
              onChange={setFilter}
              style={{ width: screens.xs ? "100%" : 160 }}
              options={[
                { label: "All Tasks", value: "all" },
                { label: "Assigned", value: "assigned" },
                { label: "In Progress", value: "in_progress" },
                { label: "Resolved", value: "resolved" },
              ]}
            />
          </div>

          <Table
            columns={columns}
            dataSource={filteredTasks}
            rowKey="id"
            loading={loading}
            pagination={{ pageSize: screens.xs ? 5 : 10 }}
            scroll={{ x: screens.xs ? 280 : 1100 }}
            size={screens.xs ? "small" : "middle"}
          />
        </div>
      </Content>

      {/* Details Drawer */}
      <Drawer
        title={
          <span style={{ fontFamily: "Syne, sans-serif", fontSize: 15 }}>
            {selectedTask?.tracking_no}
          </span>
        }
        onClose={() => setDetailsDrawer(false)}
        open={detailsDrawer}
        width={screens.xs ? "100%" : 480}
        placement={screens.xs ? "bottom" : "right"}
        styles={{ body: { padding: "24px" } }}
      >
        {selectedTask && (
          <>
            <DrawerInfoRow label="Category">
              <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                {CATEGORY_MAP[selectedTask.category]?.icon}
                <strong>{CATEGORY_MAP[selectedTask.category]?.label || selectedTask.category}</strong>
              </span>
            </DrawerInfoRow>

            <DrawerInfoRow label="Location">
              <strong>{selectedTask.location}</strong>
            </DrawerInfoRow>

            <DrawerInfoRow label="Priority">
              <PriorityCell priority={selectedTask.priority} />
            </DrawerInfoRow>

            <DrawerInfoRow label="Status">
              <StatusBadge status={selectedTask.status} />
            </DrawerInfoRow>

            <DrawerInfoRow label="Complainant">
              <strong style={{ display: "block" }}>{selectedTask.complainant_name}</strong>
              {selectedTask.complainant_phone && (
                <span style={{ color: "#64748b", fontSize: 13 }}>
                  <PhoneOutlined style={{ marginRight: 6 }} />
                  {selectedTask.complainant_phone}
                </span>
              )}
              {selectedTask.complainant_email && (
                <span style={{ color: "#64748b", fontSize: 13, display: "block", marginTop: 2 }}>
                  <MailOutlined style={{ marginRight: 6 }} />
                  {selectedTask.complainant_email}
                </span>
              )}
            </DrawerInfoRow>

            <DrawerInfoRow label="Description">
              <p style={{ margin: 0, lineHeight: 1.7, color: "#334155" }}>
                {selectedTask.description}
              </p>
            </DrawerInfoRow>

            {selectedTask.images && selectedTask.images.length > 0 && (
              <DrawerInfoRow label={`Images (${selectedTask.images.length})`}>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fill, minmax(80px, 1fr))",
                    gap: 8,
                    marginTop: 6,
                  }}
                >
                  {selectedTask.images.map((img, idx) => (
                    <div
                      key={idx}
                      style={{
                        borderRadius: 6,
                        overflow: "hidden",
                        border: "1px solid #e2e8f0",
                        cursor: "pointer",
                      }}
                    >
                      <img
                        src={img}
                        alt={`Task Image ${idx + 1}`}
                        style={{ width: "100%", height: 80, objectFit: "cover", display: "block" }}
                      />
                    </div>
                  ))}
                </div>
              </DrawerInfoRow>
            )}

            {selectedTask.status === "resolved" && (
              <>
                <Divider style={{ margin: "8px 0 20px" }} />
                <DrawerInfoRow label="Your Feedback">
                  {drawerFeedbackLoading ? (
                    <Spin size="small" />
                  ) : drawerFeedback ? (
                    <div
                      style={{
                        background: "#f8faff",
                        borderRadius: 8,
                        padding: "14px 16px",
                        borderLeft: "3px solid #4f6ef7",
                      }}
                    >
                      <Rate disabled value={drawerFeedback.rating} style={{ fontSize: 15 }} />
                      {drawerFeedback.comment && (
                        <p style={{ margin: "8px 0 4px", fontStyle: "italic", color: "#475569", lineHeight: 1.6, fontSize: 13 }}>
                          "{drawerFeedback.comment}"
                        </p>
                      )}
                      {drawerFeedback.images && drawerFeedback.images.length > 0 && (
                        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 10 }}>
                          {drawerFeedback.images.map((img, i) => (
                            <a key={i} href={img} target="_blank" rel="noreferrer">
                              <img
                                src={img}
                                alt={`feedback-${i}`}
                                style={{ width: 64, height: 64, objectFit: "cover", borderRadius: 6, border: "1px solid #e2e8f0" }}
                              />
                            </a>
                          ))}
                        </div>
                      )}
                      <span style={{ fontSize: 12, color: "#94a3b8", display: "block", marginTop: 8 }}>
                        {dayjs(drawerFeedback.created_at).format("DD MMM YYYY, hh:mm A")}
                      </span>
                    </div>
                  ) : (
                    <Text type="secondary" style={{ fontSize: 13 }}>No feedback submitted</Text>
                  )}
                </DrawerInfoRow>
              </>
            )}

            {selectedTask.status !== "resolved" && (
              <Button
                type="primary"
                block
                size="large"
                icon={<EditOutlined />}
                onClick={() => {
                  setDetailsDrawer(false);
                  handleStatusUpdate(selectedTask);
                }}
                style={{
                  background: "#1a1a2e",
                  border: "none",
                  borderRadius: 8,
                  height: 46,
                  marginTop: 8,
                  fontWeight: 600,
                }}
              >
                Update Status
              </Button>
            )}
          </>
        )}
      </Drawer>

      {/* Status Update Modal */}
      <Modal
        title={
          <span style={{ fontFamily: "Syne, sans-serif" }}>Update Task Status</span>
        }
        open={statusModal}
        onCancel={() => setStatusModal(false)}
        width={screens.xs ? "90vw" : 480}
        footer={[
          <Button key="cancel" onClick={() => setStatusModal(false)} style={{ borderRadius: 6 }}>
            Cancel
          </Button>,
          <Button
            key="submit"
            type="primary"
            onClick={() => form.submit()}
            style={{ background: "#1a1a2e", border: "none", borderRadius: 6 }}
          >
            {selectedTask?.status === "in_progress"
              ? "Mark Resolved"
              : "Mark In Progress"}
          </Button>,
        ]}
      >
        {selectedTask && (
          <>
            {/* Transition indicator */}
            <div
              style={{
                background: "#f4f6fb",
                borderRadius: 8,
                padding: "12px 16px",
                marginBottom: 20,
                display: "flex",
                alignItems: "center",
                gap: 10,
              }}
            >
              <StatusBadge status={selectedTask.status} />
              <ArrowRightOutlined style={{ color: "#94a3b8" }} />
              <StatusBadge status={STATUS_MAP[selectedTask.status]?.nextStatus} />
            </div>

            <Text type="secondary" style={{ display: "block", marginBottom: 16, fontSize: 13 }}>
              <strong>{selectedTask.tracking_no}</strong>
            </Text>

            <Form form={form} layout="vertical" onFinish={handleStatusSubmit}>
              <Form.Item label="Work Note (optional)" name="note">
                <TextArea
                  rows={3}
                  placeholder="What have you done? Any progress?"
                  style={{ borderRadius: 8 }}
                />
              </Form.Item>

              {selectedTask.status === "in_progress" && (
                <>
                  <Form.Item
                    label="Your Rating"
                    name="rating"
                    initialValue={5}
                    rules={[{ required: true, message: "Please give a rating" }]}
                  >
                    <Rate />
                  </Form.Item>

                  <Form.Item label="Feedback Comment (optional)" name="feedback_comment">
                    <TextArea
                      rows={2}
                      placeholder="Add any comments about the work done..."
                      style={{ borderRadius: 8 }}
                    />
                  </Form.Item>

                  <Form.Item label="Upload Images (optional)">
                    <Upload
                      multiple
                      beforeUpload={(file) => {
                        const reader = new FileReader();
                        reader.onload = (e) => {
                          setFeedbackImages((prev) => [
                            ...prev,
                            { uid: file.uid || Date.now(), name: file.name, file, preview: e.target.result },
                          ]);
                        };
                        reader.readAsDataURL(file);
                        return false;
                      }}
                      onRemove={(file) =>
                        setFeedbackImages((prev) => prev.filter((f) => f.uid !== file.uid))
                      }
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
                </>
              )}
            </Form>
          </>
        )}
      </Modal>
    </Layout>
  );
}
