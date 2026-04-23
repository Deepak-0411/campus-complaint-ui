import { useState, useEffect } from "react";
import {
  Table,
  Button,
  Modal,
  Form,
  Select,
  Tag,
  Typography,
  Space,
  message,
  Layout,
  Tooltip,
  Grid,
  Drawer,
  Divider,
  Timeline,
  Rate,
  Spin,
} from "antd";
import {
  LogoutOutlined,
  UserOutlined,
  TeamOutlined,
  PictureOutlined,
  FileTextOutlined,
  WifiOutlined,
  BulbOutlined,
  DropboxOutlined,
  ClearOutlined,
  ToolOutlined,
  ClockCircleOutlined,
  SyncOutlined,
  CheckCircleOutlined,
  EyeOutlined,
  PhoneOutlined,
  MailOutlined,
  EnvironmentOutlined,
} from "@ant-design/icons";
import { useAuth } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";
import dayjs from "dayjs";

const { Title, Text } = Typography;
const { Header, Content } = Layout;
const { useBreakpoint } = Grid;

// ── Design tokens ──────────────────────────────────────────────
const STATUS_STYLES = {
  pending:     { background: "#fef3c7", color: "#92400e", border: "#fde68a", label: "Pending" },
  assigned:    { background: "#dbeafe", color: "#1e40af", border: "#bfdbfe", label: "Assigned" },
  in_progress: { background: "#ede9fe", color: "#5b21b6", border: "#ddd6fe", label: "In Progress" },
  resolved:    { background: "#d1fae5", color: "#065f46", border: "#a7f3d0", label: "Resolved" },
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
function StatusTag({ status }) {
  const cfg = STATUS_STYLES[status] || { background: "#f0f0f0", color: "#555", border: "#ddd", label: status };
  return (
    <span
      style={{
        display: "inline-block",
        padding: "2px 10px",
        borderRadius: 8,
        fontSize: 12,
        fontWeight: 600,
        background: cfg.background,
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

// ── Main component ─────────────────────────────────────────────
export default function AdminDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const screens = useBreakpoint();
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [assignModal, setAssignModal] = useState(false);
  const [selectedComplaint, setSelectedComplaint] = useState(null);
  const [workers, setWorkers] = useState([]);
  const [form] = Form.useForm();
  const [filter, setFilter] = useState("all");
  const [imagesModal, setImagesModal] = useState(false);
  const [selectedImages, setSelectedImages] = useState([]);
  const [pagination, setPagination] = useState({ current: 1, total: 0, pageSize: 20 });

  // Details drawer
  const [detailsDrawer, setDetailsDrawer] = useState(false);
  const [detailsComplaint, setDetailsComplaint] = useState(null);
  const [detailsLogs, setDetailsLogs] = useState([]);
  const [detailsWorkerFeedback, setDetailsWorkerFeedback] = useState(null);
  const [detailsUserFeedback, setDetailsUserFeedback] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);

  useEffect(() => {
    fetchComplaints(1, filter);
    fetchWorkers();
  }, []);

  const fetchComplaints = async (page = 1, status = "all") => {
    try {
      setLoading(true);
      const params = new URLSearchParams({ page });
      if (status !== "all") params.append("status", status);
      const res = await api.get(`/complaints/list.php?${params}`);
      setComplaints(res.data.data || []);
      setPagination({
        current: res.data.page || 1,
        total: res.data.total || 0,
        pageSize: res.data.per_page || 20,
      });
    } catch (err) {
      message.error("Failed to load complaints");
    } finally {
      setLoading(false);
    }
  };

  const fetchWorkers = async () => {
    try {
      const res = await api.get("/workers/list.php");
      setWorkers(res.data.workers || []);
    } catch (err) {
      console.error("Failed to load workers");
    }
  };

  const handleViewDetails = async (complaint) => {
    setDetailsComplaint(complaint);
    setDetailsLogs([]);
    setDetailsWorkerFeedback(null);
    setDetailsUserFeedback(null);
    setDetailsDrawer(true);
    setDetailsLoading(true);
    try {
      const res = await api.get(`/complaints/track.php?tracking_no=${complaint.tracking_no}`);
      setDetailsLogs(res.data.logs || []);
      if (res.data.complaint.status === "resolved") {
        try {
          const fb = await api.get(`/feedback/get.php?complaint_id=${complaint.id}`);
          setDetailsWorkerFeedback(fb.data.worker_feedback || null);
          setDetailsUserFeedback(fb.data.user_feedback || null);
        } catch (_) {}
      }
    } catch (err) {
      message.error("Failed to load complaint details");
    } finally {
      setDetailsLoading(false);
    }
  };

  const handleAssignClick = (complaint) => {
    setSelectedComplaint(complaint);
    setAssignModal(true);
    form.resetFields();
    if (complaint.assigned_to) {
      form.setFieldsValue({ worker_id: complaint.assigned_to });
    }
  };

  const handleAssignSubmit = async (values) => {
    try {
      await api.put("/complaints/assign.php", {
        complaint_id: selectedComplaint.id,
        worker_id: values.worker_id,
      });

      const isReassign = !!selectedComplaint.assigned_worker_name;
      message.success(isReassign ? "Complaint reassigned successfully!" : "Complaint assigned successfully!");
      setAssignModal(false);
      fetchComplaints(pagination.current, filter);
    } catch (err) {
      message.error(err.response?.data?.message || "Failed to assign complaint");
    }
  };

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const handleFilterChange = (val) => {
    setFilter(val);
    fetchComplaints(1, val);
  };

  const handleTableChange = (pag) => {
    fetchComplaints(pag.current, filter);
  };

  const filteredComplaints = complaints;

  // Stat counts from current page data + total
  const pendingCount     = complaints.filter((c) => c.status === "pending").length;
  const inProgressCount  = complaints.filter((c) => c.status === "in_progress").length;
  const resolvedCount    = complaints.filter((c) => c.status === "resolved").length;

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
    },
    {
      title: "Complainant",
      dataIndex: "complainant_name",
      key: "complainant_name",
    },
    {
      title: "Phone",
      dataIndex: "complainant_phone",
      key: "complainant_phone",
      render: (phone) => <Text type="secondary">{phone}</Text>,
      responsive: ["lg"],
    },
    {
      title: "Email",
      dataIndex: "complainant_email",
      key: "complainant_email",
      render: (email) => (
        <Text type="secondary" style={{ fontSize: 12 }}>{email}</Text>
      ),
      responsive: ["lg"],
    },
    {
      title: "Location",
      dataIndex: "location",
      key: "location",
      render: (loc) => <Text type="secondary">{loc}</Text>,
    },
    {
      title: "Priority",
      dataIndex: "priority",
      key: "priority",
      render: (pri) => <PriorityCell priority={pri} />,
    },
    {
      title: "Status",
      dataIndex: "status",
      key: "status",
      render: (status) => <StatusTag status={status} />,
    },
    {
      title: "Assigned To",
      dataIndex: "assigned_worker_name",
      key: "assigned_worker_name",
      render: (name) =>
        name ? <Text>{name}</Text> : <Text type="secondary">—</Text>,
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
            onClick={() => {
              setSelectedImages(images);
              setImagesModal(true);
            }}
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
    },
    {
      title: "Submitted",
      dataIndex: "created_at",
      key: "created_at",
      width: 140,
      render: (date) => (
        <Text type="secondary" style={{ fontSize: 12 }}>
          {dayjs(date).format("DD MMM, HH:mm")}
        </Text>
      ),
    },
    {
      title: "Action",
      key: "action",
      width: 160,
      render: (_, record) => {
        const isAssigned = !!record.assigned_worker_name;
        return (
          <Space size={4}>
            <Tooltip title="View full details">
              <Button
                size="small"
                icon={<EyeOutlined />}
                onClick={() => handleViewDetails(record)}
                style={{ borderRadius: 6, borderColor: "#d0d7e3" }}
              >
                View
              </Button>
            </Tooltip>
            {record.status === "resolved" ? (
              <span
                style={{
                  display: "inline-block",
                  padding: "2px 10px",
                  borderRadius: 8,
                  fontSize: 12,
                  fontWeight: 600,
                  background: "#d1fae5",
                  color: "#065f46",
                  border: "1px solid #a7f3d0",
                }}
              >
                Done
              </span>
            ) : (
              <Tooltip title={isAssigned ? "Change assigned worker" : "Assign to worker"}>
                <Button
                  type={isAssigned ? "default" : "primary"}
                  size="small"
                  icon={<TeamOutlined />}
                  onClick={() => handleAssignClick(record)}
                  style={
                    isAssigned
                      ? { borderRadius: 6, borderColor: "#4f6ef7", color: "#4f6ef7" }
                      : { borderRadius: 6, background: "#4f6ef7", border: "none" }
                  }
                >
                  {isAssigned ? "Reassign" : "Assign"}
                </Button>
              </Tooltip>
            )}
          </Space>
        );
      },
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
          {screens.xs ? "CampusDesk" : "CampusDesk — Admin Panel"}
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
        <div
          style={{
            display: "flex",
            gap: 12,
            marginBottom: 20,
            flexWrap: "wrap",
          }}
        >
          <StatCard
            label="Total Complaints"
            value={pagination.total}
            color="#4f6ef7"
            icon={<FileTextOutlined />}
          />
          <StatCard
            label="Pending"
            value={pendingCount}
            color="#f59e0b"
            icon={<ClockCircleOutlined />}
          />
          <StatCard
            label="In Progress"
            value={inProgressCount}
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
          {/* Title & Filter */}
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
                All Complaints
              </Title>
              <Text type="secondary" style={{ fontSize: 12 }}>
                {pagination.total} total · {pendingCount} pending
              </Text>
            </div>
            <Select
              value={filter}
              onChange={handleFilterChange}
              style={{ width: screens.xs ? "100%" : 160, borderRadius: 8 }}
              options={[
                { label: "All Status", value: "all" },
                { label: "Pending", value: "pending" },
                { label: "Assigned", value: "assigned" },
                { label: "In Progress", value: "in_progress" },
                { label: "Resolved", value: "resolved" },
              ]}
            />
          </div>

          {/* Table */}
          <Table
            columns={columns}
            dataSource={filteredComplaints}
            rowKey="id"
            loading={loading}
            pagination={{
              current: pagination.current,
              total: pagination.total,
              pageSize: pagination.pageSize,
              showSizeChanger: false,
            }}
            onChange={handleTableChange}
            scroll={{ x: screens.xs ? 280 : 1400 }}
            size={screens.xs ? "small" : "middle"}
            rowClassName={() => "campus-table-row"}
            style={{ "--row-hover": "#f8faff" }}
          />
        </div>
      </Content>

      {/* Assign / Reassign Modal */}
      <Modal
        title={
          <span style={{ fontFamily: "Syne, sans-serif" }}>
            {selectedComplaint?.assigned_worker_name
              ? "Reassign Complaint"
              : "Assign Complaint to Worker"}
          </span>
        }
        open={assignModal}
        onCancel={() => setAssignModal(false)}
        width={screens.xs ? "90vw" : 480}
        footer={[
          <Button key="cancel" onClick={() => setAssignModal(false)} style={{ borderRadius: 6 }}>
            Cancel
          </Button>,
          <Button
            key="submit"
            type="primary"
            onClick={() => form.submit()}
            style={{ background: "#1a1a2e", border: "none", borderRadius: 6 }}
          >
            {selectedComplaint?.assigned_worker_name ? "Reassign" : "Assign"}
          </Button>,
        ]}
      >
        {selectedComplaint && (
          <>
            <div
              style={{
                background: "#f4f6fb",
                borderRadius: 8,
                padding: "12px 16px",
                marginBottom: 20,
              }}
            >
              <Text type="secondary" style={{ fontSize: 11 }}>COMPLAINT</Text>
              <Text strong style={{ display: "block", fontSize: 15, marginTop: 2 }}>
                {selectedComplaint.tracking_no}
              </Text>
              <Text type="secondary" style={{ fontSize: 12 }}>
                {CATEGORY_MAP[selectedComplaint.category]?.label || selectedComplaint.category}
                {" · "}
                {selectedComplaint.location}
              </Text>
              {selectedComplaint.assigned_worker_name && (
                <div
                  style={{
                    marginTop: 8,
                    padding: "6px 10px",
                    background: "#dbeafe",
                    borderRadius: 6,
                    fontSize: 12,
                    color: "#1e40af",
                  }}
                >
                  Currently assigned to:{" "}
                  <strong>{selectedComplaint.assigned_worker_name}</strong>
                </div>
              )}
            </div>

            <Form form={form} layout="vertical" onFinish={handleAssignSubmit}>
              <Form.Item
                label={selectedComplaint.assigned_worker_name ? "Select New Worker" : "Select Worker"}
                name="worker_id"
                rules={[{ required: true, message: "Please select a worker" }]}
              >
                <Select
                  placeholder="Choose a worker..."
                  style={{ borderRadius: 8 }}
                  options={workers.map((w) => ({
                    label: w.name,
                    value: w.id,
                  }))}
                />
              </Form.Item>
            </Form>
          </>
        )}
      </Modal>

      {/* Details Drawer */}
      <Drawer
        title={
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", paddingRight: 8 }}>
            <span style={{ fontFamily: "Syne, sans-serif", fontSize: 15 }}>
              {detailsComplaint?.tracking_no}
            </span>
            {detailsComplaint && <StatusTag status={detailsComplaint.status} />}
          </div>
        }
        open={detailsDrawer}
        onClose={() => setDetailsDrawer(false)}
        width={screens.xs ? "100%" : 520}
        placement={screens.xs ? "bottom" : "right"}
        styles={{ body: { padding: "24px" } }}
        extra={
          detailsComplaint && detailsComplaint.status !== "resolved" && (
            <Button
              type="primary"
              size="small"
              icon={<TeamOutlined />}
              onClick={() => {
                setDetailsDrawer(false);
                handleAssignClick(detailsComplaint);
              }}
              style={{
                background: detailsComplaint.assigned_worker_name ? "transparent" : "#4f6ef7",
                border: detailsComplaint.assigned_worker_name ? "1px solid #4f6ef7" : "none",
                color: detailsComplaint.assigned_worker_name ? "#4f6ef7" : "#fff",
                borderRadius: 6,
              }}
            >
              {detailsComplaint.assigned_worker_name ? "Reassign" : "Assign"}
            </Button>
          )
        }
      >
        {detailsLoading ? (
          <div style={{ display: "flex", justifyContent: "center", padding: "60px 0" }}>
            <Spin size="large" />
          </div>
        ) : detailsComplaint && (
          <>
            {/* Complainant */}
            <DrawerInfoRow label="Complainant">
              <strong style={{ display: "block", fontSize: 15 }}>{detailsComplaint.complainant_name}</strong>
              {detailsComplaint.complainant_phone && (
                <span style={{ color: "#64748b", fontSize: 13, display: "flex", alignItems: "center", gap: 6, marginTop: 4 }}>
                  <PhoneOutlined /> {detailsComplaint.complainant_phone}
                </span>
              )}
              {detailsComplaint.complainant_email && (
                <span style={{ color: "#64748b", fontSize: 13, display: "flex", alignItems: "center", gap: 6, marginTop: 2 }}>
                  <MailOutlined /> {detailsComplaint.complainant_email}
                </span>
              )}
            </DrawerInfoRow>

            {/* Category + Location side by side */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0 24px" }}>
              <DrawerInfoRow label="Category">
                <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                  {CATEGORY_MAP[detailsComplaint.category]?.icon}
                  <strong>{CATEGORY_MAP[detailsComplaint.category]?.label || detailsComplaint.category}</strong>
                </span>
              </DrawerInfoRow>
              <DrawerInfoRow label="Location">
                <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                  <EnvironmentOutlined style={{ color: "#94a3b8" }} />
                  <strong>{detailsComplaint.location}</strong>
                </span>
              </DrawerInfoRow>
            </div>

            {/* Priority + Submitted side by side */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0 24px" }}>
              <DrawerInfoRow label="Priority">
                <PriorityCell priority={detailsComplaint.priority} />
              </DrawerInfoRow>
              <DrawerInfoRow label="Submitted">
                <span style={{ color: "#475569", fontSize: 13 }}>
                  {dayjs(detailsComplaint.created_at).format("DD MMM YYYY, hh:mm A")}
                </span>
              </DrawerInfoRow>
            </div>

            {/* Assigned worker */}
            <DrawerInfoRow label="Assigned To">
              {detailsComplaint.assigned_worker_name
                ? <strong>{detailsComplaint.assigned_worker_name}</strong>
                : <Text type="secondary">Not assigned yet</Text>
              }
            </DrawerInfoRow>

            <Divider style={{ margin: "4px 0 20px" }} />

            {/* Description */}
            <DrawerInfoRow label="Description">
              <p style={{ margin: 0, lineHeight: 1.7, color: "#334155" }}>
                {detailsComplaint.description}
              </p>
            </DrawerInfoRow>

            {/* Images */}
            {detailsComplaint.images && detailsComplaint.images.length > 0 && (
              <>
                <Divider style={{ margin: "4px 0 20px" }} />
                <DrawerInfoRow label={`Images (${detailsComplaint.images.length})`}>
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(auto-fill, minmax(100px, 1fr))",
                      gap: 8,
                      marginTop: 6,
                    }}
                  >
                    {detailsComplaint.images.map((img, idx) => (
                      <a key={idx} href={img} target="_blank" rel="noreferrer">
                        <div
                          style={{
                            borderRadius: 6,
                            overflow: "hidden",
                            border: "1px solid #e2e8f0",
                          }}
                        >
                          <img
                            src={img}
                            alt={`Image ${idx + 1}`}
                            style={{ width: "100%", height: 80, objectFit: "cover", display: "block" }}
                          />
                        </div>
                      </a>
                    ))}
                  </div>
                </DrawerInfoRow>
              </>
            )}

            {/* Status History */}
            {detailsLogs.length > 0 && (
              <>
                <Divider style={{ margin: "4px 0 20px" }} />
                <DrawerInfoRow label="Status History">
                  <Timeline
                    style={{ marginTop: 8 }}
                    items={detailsLogs.map((log, i) => {
                      const cfg = STATUS_STYLES[log.new_status];
                      return {
                        color: cfg?.border || (i === detailsLogs.length - 1 ? "#10b981" : "#3b82f6"),
                        children: (
                          <div key={log.id} style={{ paddingBottom: 2 }}>
                            <span
                              style={{
                                fontWeight: 600,
                                textTransform: "capitalize",
                                color: cfg?.color || "#1a1a2e",
                              }}
                            >
                              {log.new_status?.replace(/_/g, " ")}
                            </span>
                            {log.changed_by_name && (
                              <span style={{ color: "#94a3b8", fontSize: 12, marginLeft: 6 }}>
                                by {log.changed_by_name}
                              </span>
                            )}
                            {log.note && (
                              <div style={{ color: "#64748b", fontSize: 13, marginTop: 2 }}>
                                {log.note}
                              </div>
                            )}
                            <div style={{ color: "#94a3b8", fontSize: 12, marginTop: 2 }}>
                              {dayjs(log.changed_at).format("DD MMM YYYY, hh:mm A")}
                            </div>
                          </div>
                        ),
                      };
                    })}
                  />
                </DrawerInfoRow>
              </>
            )}

            {/* Feedback */}
            {(detailsWorkerFeedback || detailsUserFeedback) && (
              <>
                <Divider style={{ margin: "4px 0 20px" }} />
                <DrawerInfoRow label="Feedback">
                  {detailsWorkerFeedback && (
                    <div style={{ background: "#f8faff", borderRadius: 8, padding: "14px 16px", borderLeft: "3px solid #4f6ef7", marginBottom: 10 }}>
                      <div style={{ fontSize: 11, fontWeight: 700, color: "#4f6ef7", marginBottom: 8, textTransform: "uppercase", letterSpacing: 0.5 }}>
                        Worker Feedback
                      </div>
                      <Rate disabled value={detailsWorkerFeedback.rating} style={{ fontSize: 14 }} />
                      {detailsWorkerFeedback.comment && (
                        <p style={{ margin: "6px 0 4px", fontStyle: "italic", color: "#475569", fontSize: 13, lineHeight: 1.6 }}>
                          "{detailsWorkerFeedback.comment}"
                        </p>
                      )}
                      {detailsWorkerFeedback.images && detailsWorkerFeedback.images.length > 0 && (
                        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 8 }}>
                          {detailsWorkerFeedback.images.map((img, i) => (
                            <a key={i} href={img} target="_blank" rel="noreferrer">
                              <img src={img} alt={`wfb-${i}`} style={{ width: 60, height: 60, objectFit: "cover", borderRadius: 6, border: "1px solid #e2e8f0" }} />
                            </a>
                          ))}
                        </div>
                      )}
                      <span style={{ fontSize: 12, color: "#94a3b8", display: "block", marginTop: 6 }}>
                        — {detailsWorkerFeedback.worker_name},{" "}
                        {dayjs(detailsWorkerFeedback.created_at).format("DD MMM YYYY")}
                      </span>
                    </div>
                  )}
                  {detailsUserFeedback && (
                    <div style={{ background: "#f0fdf4", borderRadius: 8, padding: "14px 16px", borderLeft: "3px solid #10b981" }}>
                      <div style={{ fontSize: 11, fontWeight: 700, color: "#10b981", marginBottom: 8, textTransform: "uppercase", letterSpacing: 0.5 }}>
                        User Feedback
                      </div>
                      <Rate disabled value={detailsUserFeedback.rating} style={{ fontSize: 14 }} />
                      {detailsUserFeedback.comment && (
                        <p style={{ margin: "6px 0 4px", fontStyle: "italic", color: "#475569", fontSize: 13, lineHeight: 1.6 }}>
                          "{detailsUserFeedback.comment}"
                        </p>
                      )}
                      {detailsUserFeedback.images && detailsUserFeedback.images.length > 0 && (
                        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 8 }}>
                          {detailsUserFeedback.images.map((img, i) => (
                            <a key={i} href={img} target="_blank" rel="noreferrer">
                              <img src={img} alt={`ufb-${i}`} style={{ width: 60, height: 60, objectFit: "cover", borderRadius: 6, border: "1px solid #e2e8f0" }} />
                            </a>
                          ))}
                        </div>
                      )}
                      <span style={{ fontSize: 12, color: "#94a3b8", display: "block", marginTop: 6 }}>
                        — {detailsUserFeedback.given_by_name},{" "}
                        {dayjs(detailsUserFeedback.created_at).format("DD MMM YYYY")}
                      </span>
                    </div>
                  )}
                </DrawerInfoRow>
              </>
            )}
          </>
        )}
      </Drawer>

      {/* Images Modal */}
      <Modal
        title="Complaint Images"
        open={imagesModal}
        onCancel={() => setImagesModal(false)}
        width={screens.xs ? "95vw" : 700}
        footer={[
          <Button key="close" onClick={() => setImagesModal(false)} style={{ borderRadius: 6 }}>
            Close
          </Button>,
        ]}
      >
        {selectedImages.length > 0 ? (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: screens.xs ? "repeat(1, 1fr)" : "repeat(2, 1fr)",
              gap: 16,
            }}
          >
            {selectedImages.map((img, idx) => (
              <div
                key={idx}
                style={{
                  borderRadius: 8,
                  overflow: "hidden",
                  border: "1px solid #e2e8f0",
                }}
              >
                <img
                  src={img}
                  alt={`Complaint Image ${idx + 1}`}
                  style={{ width: "100%", height: "auto", display: "block" }}
                />
              </div>
            ))}
          </div>
        ) : (
          <Text type="secondary">No images available</Text>
        )}
      </Modal>
    </Layout>
  );
}
