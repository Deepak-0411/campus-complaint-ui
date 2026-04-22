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
  Input,
  message,
  Layout,
  Rate,
  Tooltip,
  Drawer,
  Grid,
} from "antd";
import {
  LogoutOutlined,
  UserOutlined,
  CheckCircleOutlined,
  EditOutlined,
  PictureOutlined,
} from "@ant-design/icons";
import { useAuth } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";
import dayjs from "dayjs";

const { Title, Text } = Typography;
const { Header, Content } = Layout;
const { TextArea } = Input;
const { useBreakpoint } = Grid;

const STATUS_MAP = {
  assigned: { color: "blue", label: "Assigned", nextStatus: "in_progress" },
  in_progress: {
    color: "orange",
    label: "In Progress",
    nextStatus: "resolved",
  },
  resolved: { color: "green", label: "Resolved", nextStatus: null },
};

const CATEGORY_MAP = {
  internet: "📡 Internet",
  electricity: "💡 Electricity",
  water: "💧 Water",
  cleaning: "🧹 Cleaning",
  maintenance: "🔧 Maintenance",
  other: "📋 Other",
};

const PRIORITY_MAP = {
  low: { color: "green", emoji: "🟢" },
  medium: { color: "gold", emoji: "🟡" },
  high: { color: "red", emoji: "🔴" },
};

export default function WorkerDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const screens = useBreakpoint();
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedTask, setSelectedTask] = useState(null);
  const [detailsDrawer, setDetailsDrawer] = useState(false);
  const [statusModal, setStatusModal] = useState(false);
  const [form] = Form.useForm();
  const [filter, setFilter] = useState("all");

  // DUMMY DATA
  const DUMMY_TASKS = [
    {
      id: 1,
      complaint_id: 2,
      tracking_no: "CMP-2024-0002",
      category: "water",
      complainant_name: "Priya Singh",
      complainant_phone: "9876543211",
      complainant_email: "priya.singh@college.edu",
      location: "Hostel B",
      priority: "medium",
      status: "assigned",
      description: "Water leakage in bathroom floor 3. The tap is dripping continuously.",
      assigned_at: "2024-04-19 15:45",
      images: [
        "https://via.placeholder.com/200?text=Leakage+1",
        "https://via.placeholder.com/200?text=Leakage+2",
      ],
    },
    {
      id: 2,
      complaint_id: 3,
      tracking_no: "CMP-2024-0003",
      category: "cleaning",
      complainant_name: "Amit Patel",
      complainant_phone: "9765432109",
      complainant_email: "amit.patel@college.edu",
      location: "Library",
      priority: "low",
      status: "in_progress",
      description: "Floors need cleaning near reading area. There's dust and papers scattered.",
      assigned_at: "2024-04-18 09:15",
      images: ["https://via.placeholder.com/200?text=Dirty+Floor"],
    },
    {
      id: 3,
      complaint_id: 5,
      tracking_no: "CMP-2024-0005",
      category: "maintenance",
      complainant_name: "Akshay Sharma",
      complainant_phone: "8765432109",
      complainant_email: "akshay.s@college.edu",
      location: "Admin Block",
      priority: "medium",
      status: "assigned",
      description: "Door lock broken in office B5. The key won't turn properly.",
      assigned_at: "2024-04-21 08:00",
      images: ["https://via.placeholder.com/200?text=Broken+Lock"],
    },
  ];

  useEffect(() => {
    fetchTasks();
  }, []);

  const fetchTasks = async () => {
    try {
      setLoading(true);
      // Using dummy data for now
      setTasks(DUMMY_TASKS);
      // Uncomment when API is ready:
      // const res = await api.get("/worker/tasks.php");
      // setTasks(res.data.tasks || []);
    } catch (err) {
      message.error("Failed to load tasks");
    } finally {
      setLoading(false);
    }
  };

  const handleViewDetails = (task) => {
    setSelectedTask(task);
    setDetailsDrawer(true);
  };

  const handleStatusUpdate = (task) => {
    setSelectedTask(task);
    form.resetFields();
    setStatusModal(true);
  };

  const handleStatusSubmit = async (values) => {
    try {
      const nextStatus = STATUS_MAP[selectedTask.status]?.nextStatus;
      if (!nextStatus) return;

      // Update dummy data
      setTasks(
        tasks.map((t) =>
          t.id === selectedTask.id
            ? { ...t, status: nextStatus }
            : t
        )
      );

      // Uncomment when API is ready:
      // const payload = {
      //   complaint_id: selectedTask.complaint_id || selectedTask.id,
      //   new_status: nextStatus,
      //   note: values.note || "",
      // };
      //
      // if (nextStatus === "resolved") {
      //   payload.feedback = {
      //     rating: values.rating || 0,
      //     comment: values.feedback_comment || "",
      //   };
      // }
      //
      // await api.post("/worker/update-status.php", payload);

      message.success("Status updated successfully!");
      setStatusModal(false);
    } catch (err) {
      message.error("Failed to update status");
    }
  };

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  // Filter tasks
  const filteredTasks =
    filter === "all" ? tasks : tasks.filter((t) => t.status === filter);

  const columns = [
    {
      title: "Tracking #",
      dataIndex: "tracking_no",
      key: "tracking_no",
      width: 110,
      render: (text) => <Text strong>{text}</Text>,
      responsive: ["xs"],
    },
    {
      title: "Category",
      dataIndex: "category",
      key: "category",
      render: (cat) => CATEGORY_MAP[cat] || cat,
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
      render: (pri) => (
        <Tag color={PRIORITY_MAP[pri]?.color}>
          {PRIORITY_MAP[pri]?.emoji} {pri.toUpperCase()}
        </Tag>
      ),
      responsive: ["md"],
    },
    {
      title: "Status",
      dataIndex: "status",
      key: "status",
      render: (status) => (
        <Tag color={STATUS_MAP[status]?.color}>{STATUS_MAP[status]?.label}</Tag>
      ),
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
          <Button type="primary" size="small" icon={<PictureOutlined />}>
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
        <Space wrap>
          <Tooltip title="View Details">
            <Button
              type="default"
              size="small"
              onClick={() => handleViewDetails(record)}
            >
              {screens.sm ? "Details" : "👁"}
            </Button>
          </Tooltip>
          {record.status !== "resolved" && (
            <Tooltip title="Update Status">
              <Button
                type="primary"
                size="small"
                icon={<CheckCircleOutlined />}
                onClick={() => handleStatusUpdate(record)}
              >
                {screens.sm ? "Update" : "✓"}
              </Button>
            </Tooltip>
          )}
        </Space>
      ),
    },
  ];

  return (
    <Layout style={{ minHeight: "100vh", background: "#f5f5f0" }}>
      {/* Header */}
      <Header
        style={{
          background: "#1a1a2e",
          padding: screens.xs ? "0 12px" : "0 24px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          minHeight: screens.xs ? "56px" : "64px",
        }}
      >
        <Title
          level={screens.xs ? 4 : 3}
          style={{ color: "#fff", margin: 0, fontSize: screens.xs ? 16 : 18 }}
        >
          {screens.xs ? "My Tasks" : "CampusDesk — My Tasks"}
        </Title>
        <Space style={{ color: "#fff" }} size={screens.xs ? "small" : "middle"}>
          {!screens.xs && <UserOutlined style={{ fontSize: 18 }} />}
          {screens.sm && <Text style={{ color: "#fff" }}>{user?.name}</Text>}
          <Button
            icon={<LogoutOutlined />}
            onClick={handleLogout}
            style={{ background: "transparent", color: "#fff", border: "none" }}
            size={screens.xs ? "small" : "middle"}
          >
            {screens.sm ? "Logout" : ""}
          </Button>
        </Space>
      </Header>

      {/* Content */}
      <Content style={{ padding: screens.xs ? "12px" : "24px" }}>
        <div
          style={{
            background: "#fff",
            borderRadius: 12,
            padding: screens.xs ? "12px" : "24px",
            boxShadow: "0 2px 8px rgba(0,0,0,0.08)",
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
              <Title level={4} style={{ margin: 0 }}>
                Assigned Tasks
              </Title>
              <Text type="secondary" style={{ fontSize: screens.xs ? 11 : 12 }}>
                Total: {filteredTasks.length} • Pending:{" "}
                {tasks.filter((t) => t.status !== "resolved").length}
              </Text>
            </div>
            <Select
              value={filter}
              onChange={setFilter}
              style={{ width: screens.xs ? "100%" : 150 }}
              options={[
                { label: "All Tasks", value: "all" },
                { label: "Assigned", value: "assigned" },
                { label: "In Progress", value: "in_progress" },
                { label: "Resolved", value: "resolved" },
              ]}
            />
          </div>

          {/* Table */}
          <Table
            columns={columns}
            dataSource={filteredTasks}
            rowKey="id"
            loading={loading}
            pagination={{ pageSize: screens.xs ? 5 : 10 }}
            scroll={{ x: screens.xs ? 280 : 1200 }}
            size={screens.xs ? "small" : "middle"}
          />
        </div>
      </Content>

      {/* Details Drawer */}
      <Drawer
        title={selectedTask?.tracking_no}
        onClose={() => setDetailsDrawer(false)}
        open={detailsDrawer}
        width={screens.xs ? "100%" : 500}
        placement={screens.xs ? "bottom" : "right"}
      >
        {selectedTask && (
          <>
            {/* Key Info */}
            <div style={{ marginBottom: 20 }}>
              <Text type="secondary">CATEGORY</Text>
              <Text strong style={{ display: "block" }}>
                {CATEGORY_MAP[selectedTask.category] || selectedTask.category}
              </Text>
            </div>

            <div style={{ marginBottom: 20 }}>
              <Text type="secondary">LOCATION</Text>
              <Text strong style={{ display: "block" }}>
                {selectedTask.location}
              </Text>
            </div>

            <div style={{ marginBottom: 20 }}>
              <Text type="secondary">PRIORITY</Text>
              <div>
                <Tag color={PRIORITY_MAP[selectedTask.priority]?.color}>
                  {PRIORITY_MAP[selectedTask.priority]?.emoji}{" "}
                  {selectedTask.priority?.toUpperCase()}
                </Tag>
              </div>
            </div>

            <div style={{ marginBottom: 20 }}>
              <Text type="secondary">COMPLAINANT</Text>
              <Text strong style={{ display: "block" }}>
                {selectedTask.complainant_name}
              </Text>
              {selectedTask.complainant_phone && (
                <Text type="secondary">
                  📞 {selectedTask.complainant_phone}
                </Text>
              )}
              {selectedTask.complainant_email && (
                <Text type="secondary" style={{ display: "block" }}>
                  📧 {selectedTask.complainant_email}
                </Text>
              )}
            </div>

            <div style={{ marginBottom: 20 }}>
              <Text type="secondary">DESCRIPTION</Text>
              <Text style={{ display: "block", marginTop: 8, lineHeight: 1.6 }}>
                {selectedTask.description}
              </Text>
            </div>

            <div style={{ marginBottom: 20 }}>
              <Text type="secondary" style={{ fontSize: screens.xs ? 10 : 12 }}>
                STATUS
              </Text>
              <div>
                <Tag
                  color={STATUS_MAP[selectedTask.status]?.color}
                  style={{ marginTop: 8 }}
                >
                  {STATUS_MAP[selectedTask.status]?.label}
                </Tag>
              </div>
            </div>

            {selectedTask.images && selectedTask.images.length > 0 && (
              <div style={{ marginBottom: 20 }}>
                <Text type="secondary" style={{ fontSize: screens.xs ? 10 : 12 }}>
                  IMAGES ({selectedTask.images.length})
                </Text>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fill, minmax(80px, 1fr))",
                    gap: 8,
                    marginTop: 10,
                  }}
                >
                  {selectedTask.images.map((img, idx) => (
                    <div
                      key={idx}
                      style={{
                        borderRadius: 4,
                        overflow: "hidden",
                        border: "1px solid #ddd",
                        cursor: "pointer",
                      }}
                    >
                      <img
                        src={img}
                        alt={`Task Image ${idx + 1}`}
                        style={{
                          width: "100%",
                          height: "80px",
                          objectFit: "cover",
                        }}
                      />
                    </div>
                  ))}
                </div>
              </div>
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
                style={{ background: "#1a1a2e", marginTop: 16 }}
              >
                Update Status
              </Button>
            )}
          </>
        )}
      </Drawer>

      {/* Status Update Modal */}
      <Modal
        title="Update Task Status"
        open={statusModal}
        onCancel={() => setStatusModal(false)}
        width={screens.xs ? "90vw" : 500}
        footer={[
          <Button key="cancel" onClick={() => setStatusModal(false)}>
            Cancel
          </Button>,
          <Button
            key="submit"
            type="primary"
            onClick={() => form.submit()}
            style={{ background: "#1a1a2e" }}
          >
            {selectedTask?.status === "in_progress"
              ? "Mark Resolved & Feedback"
              : "Continue"}
          </Button>,
        ]}
      >
        {selectedTask && (
          <>
            <div style={{ marginBottom: 16 }}>
              <Text strong style={{ display: "block", marginBottom: 8 }}>
                {selectedTask.tracking_no}
              </Text>
              <Text type="secondary">
                Move from{" "}
                <strong>{STATUS_MAP[selectedTask.status]?.label}</strong> to{" "}
                <strong>
                  {STATUS_MAP[STATUS_MAP[selectedTask.status]?.nextStatus]
                    ?.label || "Unknown"}
                </strong>
              </Text>
            </div>

            <Form form={form} layout="vertical" onFinish={handleStatusSubmit}>
              {/* Note/Update */}
              <Form.Item label="Work Note (optional)" name="note">
                <TextArea
                  rows={3}
                  placeholder="What have you done? Any progress?"
                />
              </Form.Item>

              {/* Feedback section — only show when moving to resolved */}
              {selectedTask.status === "in_progress" && (
                <>
                  <Form.Item label="Your Rating" name="rating" initialValue={0}>
                    <Rate />
                  </Form.Item>

                  <Form.Item
                    label="Feedback Comment (optional)"
                    name="feedback_comment"
                  >
                    <TextArea
                      rows={2}
                      placeholder="Add any comments about the work done..."
                    />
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
