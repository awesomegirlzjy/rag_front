import { useState, useEffect } from 'react';
import {
  Card,
  Table,
  Button,
  Upload,
  Space,
  Typography,
  Tag,
  Popconfirm,
  message,
  Statistic,
  Row,
  Col,
  Progress,
} from 'antd';
import {
  UploadOutlined,
  DeleteOutlined,
  ReloadOutlined,
  DatabaseOutlined,
  EyeOutlined,
} from '@ant-design/icons';
import ChunkVisualization from '../components/ChunkVisualization';
import type { UploadFile } from 'antd/es/upload/interface';
import { dataAPI } from '../services/api';
import { DataSource, IndexStats } from '../../../shared/types';

const { Title, Paragraph } = Typography;

export default function DataManagementPage() {
  const [dataSources, setDataSources] = useState<DataSource[]>([]);
  const [loading, setLoading] = useState(false);
  const [indexStats, setIndexStats] = useState<IndexStats | null>(null);
  const [uploading, setUploading] = useState(false);
  const [chunkModalVisible, setChunkModalVisible] = useState(false);
  const [selectedDocument, setSelectedDocument] = useState<{ id: string; name: string } | null>(null);

  useEffect(() => {
    loadData();
    loadStats();
    // 定期刷新状态
    const interval = setInterval(() => {
      loadData();
      loadStats();
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await dataAPI.list();
      setDataSources(data);
    } catch (error: any) {
      message.error('加载数据源失败: ' + (error.message || '未知错误'));
    } finally {
      setLoading(false);
    }
  };

  const loadStats = async () => {
    try {
      const stats = await dataAPI.getIndexStats();
      setIndexStats(stats);
    } catch (error) {
      console.error('Failed to load stats:', error);
    }
  };

  const handleUpload = async (file: File) => {
    setUploading(true);
    try {
      await dataAPI.upload(file);
      message.success('文件上传成功，正在处理...');
      setTimeout(() => {
        loadData();
        loadStats();
      }, 2000);
    } catch (error: any) {
      message.error('上传失败: ' + (error.message || '未知错误'));
    } finally {
      setUploading(false);
    }
    return false; // 阻止默认上传行为
  };

  const handleDelete = async (id: string) => {
    try {
      await dataAPI.delete(id);
      message.success('删除成功');
      loadData();
      loadStats();
    } catch (error: any) {
      message.error('删除失败: ' + (error.message || '未知错误'));
    }
  };

  const getStatusTag = (status: DataSource['status']) => {
    const statusMap = {
      pending: { color: 'default', text: '等待处理' },
      processing: { color: 'processing', text: '处理中' },
      completed: { color: 'success', text: '已完成' },
      failed: { color: 'error', text: '失败' },
    };
    const config = statusMap[status];
    return <Tag color={config.color}>{config.text}</Tag>;
  };

  const handleViewChunks = (record: DataSource) => {
    if (record.status !== 'completed') {
      message.warning('文档尚未处理完成，无法查看切片');
      return;
    }
    setSelectedDocument({ id: record.id, name: record.name });
    setChunkModalVisible(true);
  };

  const columns = [
    {
      title: '文件名',
      dataIndex: 'name',
      key: 'name',
      ellipsis: {
        showTitle: true,
      },
      render: (text: string) => {
        // 确保正确显示UTF-8编码的文件名
        return <span title={text}>{text || '未知文件'}</span>;
      },
    },
    {
      title: '类型',
      dataIndex: 'type',
      key: 'type',
      render: (type: string) => <Tag>{type.toUpperCase()}</Tag>,
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status: DataSource['status']) => getStatusTag(status),
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (time: string) => new Date(time).toLocaleString('zh-CN'),
    },
    {
      title: '操作',
      key: 'action',
      render: (_: any, record: DataSource) => (
        <Space>
          <Button
            type="link"
            icon={<EyeOutlined />}
            size="small"
            onClick={() => handleViewChunks(record)}
            disabled={record.status !== 'completed'}
          >
            查看切片
          </Button>
          <Popconfirm
            title="确定要删除这个数据源吗？"
            onConfirm={() => handleDelete(record.id)}
            okText="确定"
            cancelText="取消"
          >
            <Button
              danger
              icon={<DeleteOutlined />}
              size="small"
            >
              删除
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
      <Title level={2}>数据管理</Title>
      <Paragraph type="secondary">
        上传和管理您的数据源，系统将自动进行清洗、切片和向量化处理
      </Paragraph>

      {/* 统计信息 */}
      {indexStats && (
        <Card style={{ marginBottom: '24px' }}>
          <Row gutter={16}>
            <Col span={8}>
              <Statistic
                title="文档总数"
                value={indexStats.totalDocuments}
                prefix={<DatabaseOutlined />}
              />
            </Col>
            <Col span={8}>
              <Statistic
                title="文档块总数"
                value={indexStats.totalChunks}
              />
            </Col>
            <Col span={8}>
              <Statistic
                title="向量维度"
                value={indexStats.vectorDimensions}
                suffix="维"
              />
            </Col>
          </Row>
        </Card>
      )}

      {/* 上传区域 */}
      <Card style={{ marginBottom: '24px' }}>
        <Space direction="vertical" style={{ width: '100%' }}>
          <Title level={4}>上传文件</Title>
          <Paragraph type="secondary">
            支持格式: TXT, PDF, Word, Excel, HTML, 图片, 音频
          </Paragraph>
          <Upload
            beforeUpload={handleUpload}
            showUploadList={false}
            accept=".txt,.pdf,.doc,.docx,.xls,.xlsx,.html,.jpg,.jpeg,.png,.mp3,.wav"
          >
            <Button
              type="primary"
              icon={<UploadOutlined />}
              loading={uploading}
              size="large"
            >
              选择文件上传
            </Button>
          </Upload>
        </Space>
      </Card>

      {/* 数据源列表 */}
      <Card
        title="数据源列表"
        extra={
          <Button
            icon={<ReloadOutlined />}
            onClick={loadData}
            loading={loading}
          >
            刷新
          </Button>
        }
      >
        <Table
          columns={columns}
          dataSource={dataSources}
          loading={loading}
          rowKey="id"
          pagination={{ pageSize: 10 }}
        />
      </Card>

      {/* 切片可视化模态框 */}
      {selectedDocument && (
        <ChunkVisualization
          documentId={selectedDocument.id}
          documentName={selectedDocument.name}
          visible={chunkModalVisible}
          onClose={() => {
            setChunkModalVisible(false);
            setSelectedDocument(null);
          }}
        />
      )}
    </div>
  );
}

