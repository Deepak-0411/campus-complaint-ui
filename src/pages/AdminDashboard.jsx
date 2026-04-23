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
} from "antd";
import {
  LogoutOutlined,
  UserOutlined,
  TeamOutlined,
  PictureOutlined,
} from "@ant-design/icons";
import { useAuth } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";
import dayjs from "dayjs";

const { Title, Text } = Typography;
const { Header, Content } = Layout;
const { useBreakpoint } = Grid;

const STATUS_MAP = {
  pending: { color: "default", label: "Pending" },
  assigned: { color: "blue", label: "Assigned" },
  in_progress: { color: "orange", label: "In Progress" },
  resolved: { color: "green", label: "Resolved" },
};

const PRIORITY_MAP = {
  low: { color: "green", emoji: "🟢" },
  medium: { color: "gold", emoji: "🟡" },
  high: { color: "red", emoji: "🔴" },
};

const CATEGORY_MAP = {
  internet: "📡 Internet",
  electricity: "💡 Electricity",
  water: "💧 Water",
  cleaning: "🧹 Cleaning",
  maintenance: "🔧 Maintenance",
  other: "📋 Other",
};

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

  const handleAssignClick = (complaint) => {
    setSelectedComplaint(complaint);
    setAssignModal(true);
    form.resetFields();
  };

  const handleAssignSubmit = async (values) => {
    try {
      await api.put("/complaints/assign.php", {
        complaint_id: selectedComplaint.id,
        worker_id: values.worker_id,
      });

      message.success("Complaint assigned successfully!");
      setAssignModal(false);
      fetchComplaints(pagination.current, filter);
    } catch (err) {
      message.error("Failed to assign complaint");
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

  // complaints are already filtered server-side
  const filteredComplaints = complaints;

  const columns = [
    {
      title: "Tracking #",
      dataIndex: "tracking_no",
      key: "tracking_no",
      width: 120,
      render: (text) => <Text strong>{text}</Text>,
    },
    {
      title: "Category",
      dataIndex: "category",
      key: "category",
      render: (cat) => CATEGORY_MAP[cat] || cat,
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
        <Text type="secondary" style={{ fontSize: 12 }}>
          {email}
        </Text>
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
      render: (pri) => (
        <Tag color={PRIORITY_MAP[pri]?.color}>
          {PRIORITY_MAP[pri]?.emoji} {pri.toUpperCase()}
        </Tag>
      ),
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
            type="primary"
            size="small"
            icon={<PictureOutlined />}
            onClick={() => {
              setSelectedImages(images);
              setImagesModal(true);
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
      width: 100,
      render: (_, record) =>
        record.status !== "resolved" ? (
          <Tooltip title="Assign to worker">
            <Button
              type="primary"
              size="small"
              icon={<TeamOutlined />}
              onClick={() => handleAssignClick(record)}
            >
              Assign
            </Button>
          </Tooltip>
        ) : (
          <Tag color="green">Done</Tag>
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
          {screens.xs ? "Complaints" : "CampusDesk — Admin Panel"}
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
                All Complaints
              </Title>
              <Text type="secondary" style={{ fontSize: screens.xs ? 11 : 12 }}>
                Total: {pagination.total} • Pending:{" "}
                {complaints.filter((c) => c.status === "pending").length}
              </Text>
            </div>
            <Select
              value={filter}
              onChange={handleFilterChange}
              style={{ width: screens.xs ? "100%" : 150 }}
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
            scroll={{ x: screens.xs ? 280 : 1200 }}
            size={screens.xs ? "small" : "middle"}
          />
        </div>
      </Content>

      {/* Assign Modal */}
      <Modal
        title="Assign Complaint to Worker"
        open={assignModal}
        onCancel={() => setAssignModal(false)}
        width={screens.xs ? "90vw" : 500}
        footer={[
          <Button key="cancel" onClick={() => setAssignModal(false)}>
            Cancel
          </Button>,
          <Button
            key="submit"
            type="primary"
            onClick={() => form.submit()}
            style={{ background: "#1a1a2e" }}
          >
            Assign
          </Button>,
        ]}
      >
        {selectedComplaint && (
          <>
            <div style={{ marginBottom: 16 }}>
              <Text type="secondary">Complaint #</Text>
              <Text strong style={{ display: "block", fontSize: 16 }}>
                {selectedComplaint.tracking_no}
              </Text>
              <Text type="secondary" style={{ fontSize: 12 }}>
                {selectedComplaint.category} • {selectedComplaint.location}
              </Text>
            </div>

            <Form form={form} layout="vertical" onFinish={handleAssignSubmit}>
              <Form.Item
                label="Select Worker"
                name="worker_id"
                rules={[{ required: true, message: "Please select a worker" }]}
              >
                <Select
                  placeholder="Choose a worker..."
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

      {/* Images Modal */}
      <Modal
        title="Complaint Images"
        open={imagesModal}
        onCancel={() => setImagesModal(false)}
        width={screens.xs ? "95vw" : 700}
        footer={[
          <Button key="close" onClick={() => setImagesModal(false)}>
            Close
          </Button>,
        ]}
      >
        {selectedImages.length > 0 ? (
          <div
            style={{
              display: "grid",
              gridTemplateColumns:
                screens.xs ? "repeat(1, 1fr)" : "repeat(2, 1fr)",
              gap: 16,
            }}
          >
            {selectedImages.map((img, idx) => (
              <div
                key={idx}
                style={{
                  borderRadius: 8,
                  overflow: "hidden",
                  border: "1px solid #ddd",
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
