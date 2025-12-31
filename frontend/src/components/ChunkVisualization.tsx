import { useState, useEffect } from 'react';
import {
  Modal,
  Card,
  Typography,
  List,
  Tag,
  Space,
  Spin,
  Divider,
  Tooltip,
  Button,
  Row,
  Col,
  Statistic,
} from 'antd';
import {
  FileTextOutlined,
  CopyOutlined,
  CheckOutlined,
} from '@ant-design/icons';
import { dataAPI } from '../services/api';

const { Paragraph, Text } = Typography;

interface ChunkInfo {
  id: string;
  content: string;
  chunkIndex: number;
  startIndex: number;
  endIndex: number;
  contentLength: number;
  metadata?: any;
}

interface ChunkData {
  documentId: string;
  documentName: string;
  totalChunks: number;
  chunks: ChunkInfo[];
}

interface ChunkVisualizationProps {
  documentId: string;
  documentName: string;
  visible: boolean;
  onClose: () => void;
}

export default function ChunkVisualization({
  documentId,
  documentName,
  visible,
  onClose,
}: ChunkVisualizationProps) {
  const [loading, setLoading] = useState(false);
  const [chunkData, setChunkData] = useState<ChunkData | null>(null);
  const [selectedChunk, setSelectedChunk] = useState<ChunkInfo | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    if (visible && documentId) {
      loadChunks();
    }
  }, [visible, documentId]);

  const loadChunks = async () => {
    setLoading(true);
    try {
      const data = await dataAPI.getChunks(documentId);
      console.log('Loaded chunk data:', data);
      
      // 验证数据格式
      if (!data || !data.chunks || !Array.isArray(data.chunks)) {
        console.error('Invalid chunk data format:', data);
        setChunkData(null);
        return;
      }

      // 确保所有切片数据有效
      const validChunks = data.chunks.filter((chunk: any) => {
        return chunk && 
               chunk.id && 
               chunk.content && 
               typeof chunk.contentLength === 'number' &&
               !isNaN(chunk.contentLength);
      });

      if (validChunks.length === 0) {
        console.warn('No valid chunks found');
        setChunkData(null);
        return;
      }

      // 更新数据，确保 totalChunks 正确
      const processedData = {
        ...data,
        chunks: validChunks,
        totalChunks: validChunks.length,
      };

      setChunkData(processedData);
      if (validChunks.length > 0) {
        setSelectedChunk(validChunks[0]);
      }
    } catch (error: any) {
      console.error('Failed to load chunks:', error);
      setChunkData(null);
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async (text: string, chunkId: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(chunkId);
      setTimeout(() => setCopiedId(null), 2000);
    } catch (error) {
      console.error('Failed to copy:', error);
    }
  };

  const calculateTotalLength = () => {
    if (!chunkData || !chunkData.chunks || chunkData.chunks.length === 0) return 0;
    return chunkData.chunks.reduce((sum, chunk) => {
      const length = chunk.contentLength || 0;
      return sum + (isNaN(length) ? 0 : length);
    }, 0);
  };

  const getChunkPosition = (chunk: ChunkInfo) => {
    if (!chunkData || !chunkData.chunks || chunkData.chunks.length === 0) return 0;
    const totalLength = calculateTotalLength();
    if (totalLength === 0) return 0;
    const startIndex = chunk.startIndex || 0;
    return Math.max(0, Math.min(100, (startIndex / totalLength) * 100));
  };

  const getChunkWidth = (chunk: ChunkInfo) => {
    if (!chunkData || !chunkData.chunks || chunkData.chunks.length === 0) return 0;
    const totalLength = calculateTotalLength();
    if (totalLength === 0) return 0;
    const contentLength = chunk.contentLength || 0;
    return Math.max(0.1, Math.min(100, (contentLength / totalLength) * 100)); // 最小宽度 0.1%
  };

  const getAverageChunkSize = () => {
    if (!chunkData || !chunkData.chunks || chunkData.chunks.length === 0) return 0;
    const total = calculateTotalLength();
    return total > 0 ? Math.round(total / chunkData.chunks.length) : 0;
  };

  const getMaxChunkSize = () => {
    if (!chunkData || !chunkData.chunks || chunkData.chunks.length === 0) return 0;
    const sizes = chunkData.chunks.map(c => c.contentLength || 0).filter(size => !isNaN(size));
    return sizes.length > 0 ? Math.max(...sizes) : 0;
  };

  return (
    <Modal
      title={
        <Space>
          <FileTextOutlined />
          <span>文档切片可视化 - {documentName}</span>
        </Space>
      }
      open={visible}
      onCancel={onClose}
      footer={null}
      width={1200}
      style={{ top: 20 }}
    >
      {loading ? (
        <div style={{ textAlign: 'center', padding: '40px' }}>
          <Spin size="large" />
        </div>
      ) : chunkData ? (
        <div style={{ marginTop: '16px' }}>
          {/* 统计信息 */}
          <Row gutter={16} style={{ marginBottom: '24px' }}>
            <Col span={6}>
              <Statistic
                title="切片总数"
                value={chunkData.totalChunks}
                prefix={<FileTextOutlined />}
              />
            </Col>
            <Col span={6}>
              <Statistic
                title="总字符数"
                value={calculateTotalLength() || 0}
                suffix="字符"
              />
            </Col>
            <Col span={6}>
              <Statistic
                title="平均切片大小"
                value={getAverageChunkSize()}
                suffix="字符"
              />
            </Col>
            <Col span={6}>
              <Statistic
                title="最大切片"
                value={getMaxChunkSize()}
                suffix="字符"
              />
            </Col>
          </Row>

          <Divider />

          {/* 可视化时间轴 */}
          <Card title="切片分布图" style={{ marginBottom: '24px' }}>
            <div
              style={{
                position: 'relative',
                height: '60px',
                backgroundColor: '#f5f5f5',
                borderRadius: '4px',
                overflow: 'hidden',
                border: '1px solid #d9d9d9',
              }}
            >
              {chunkData.chunks.map((chunk, index) => {
                const position = getChunkPosition(chunk);
                const width = getChunkWidth(chunk);
                const isSelected = selectedChunk?.id === chunk.id;

                return (
                  <Tooltip
                    key={chunk.id}
                    title={`切片 #${chunk.chunkIndex + 1}: ${chunk.contentLength} 字符`}
                  >
                    <div
                      onClick={() => setSelectedChunk(chunk)}
                      style={{
                        position: 'absolute',
                        left: `${position}%`,
                        width: `${width}%`,
                        height: '100%',
                        backgroundColor: isSelected
                          ? '#1890ff'
                          : index % 2 === 0
                          ? '#52c41a'
                          : '#faad14',
                        opacity: isSelected ? 1 : 0.7,
                        cursor: 'pointer',
                        border: isSelected ? '2px solid #0050b3' : '1px solid rgba(0,0,0,0.1)',
                        transition: 'all 0.2s',
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.opacity = '1';
                        e.currentTarget.style.transform = 'scaleY(1.1)';
                      }}
                      onMouseLeave={(e) => {
                        if (!isSelected) {
                          e.currentTarget.style.opacity = '0.7';
                        }
                        e.currentTarget.style.transform = 'scaleY(1)';
                      }}
                    />
                  </Tooltip>
                );
              })}
            </div>
            <div style={{ marginTop: '8px', fontSize: '12px', color: '#666' }}>
              <Space>
                <span>绿色: 偶数切片</span>
                <span>橙色: 奇数切片</span>
                <span>蓝色: 当前选中</span>
              </Space>
            </div>
          </Card>

          <Row gutter={16}>
            {/* 切片列表 */}
            <Col span={12}>
              <Card
                title="切片列表"
                extra={
                  <Text type="secondary">
                    {chunkData.chunks.length > 0 ? '点击查看详情' : '暂无数据'}
                  </Text>
                }
                style={{ height: '600px', overflow: 'auto' }}
              >
                {chunkData.chunks.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '40px', color: '#999' }}>
                    暂无切片数据
                  </div>
                ) : (
                <List
                  dataSource={chunkData.chunks}
                  renderItem={(chunk) => {
                    const isSelected = selectedChunk?.id === chunk.id;
                    return (
                      <List.Item
                        style={{
                          cursor: 'pointer',
                          backgroundColor: isSelected ? '#e6f7ff' : 'transparent',
                          border: isSelected ? '2px solid #1890ff' : '1px solid #f0f0f0',
                          marginBottom: '8px',
                          borderRadius: '4px',
                          padding: '12px',
                        }}
                        onClick={() => setSelectedChunk(chunk)}
                      >
                        <List.Item.Meta
                          title={
                            <Space>
                              <Tag color={isSelected ? 'blue' : 'default'}>
                                切片 #{chunk.chunkIndex + 1}
                              </Tag>
                              <Text type="secondary">
                                {chunk.contentLength} 字符
                              </Text>
                              <Text type="secondary" style={{ fontSize: '12px' }}>
                                位置: {chunk.startIndex} - {chunk.endIndex}
                              </Text>
                            </Space>
                          }
                          description={
                            <Paragraph
                              ellipsis={{ rows: 2, expandable: false }}
                              style={{ marginBottom: 0, fontSize: '13px' }}
                            >
                              {chunk.content}
                            </Paragraph>
                          }
                        />
                      </List.Item>
                    );
                  }}
                />
                )}
              </Card>
            </Col>

            {/* 切片详情 */}
            <Col span={12}>
              <Card
                title={
                  selectedChunk ? (
                    <Space>
                      <Tag color="blue">切片 #{selectedChunk.chunkIndex + 1}</Tag>
                      <span>详情</span>
                    </Space>
                  ) : (
                    '选择切片查看详情'
                  )
                }
                extra={
                  selectedChunk && (
                    <Button
                      icon={copiedId === selectedChunk.id ? <CheckOutlined /> : <CopyOutlined />}
                      size="small"
                      onClick={() => handleCopy(selectedChunk.content, selectedChunk.id)}
                    >
                      {copiedId === selectedChunk.id ? '已复制' : '复制'}
                    </Button>
                  )
                }
                style={{ height: '600px', overflow: 'auto' }}
              >
                {selectedChunk ? (
                  <div>
                    <Space direction="vertical" style={{ width: '100%' }} size="middle">
                      <div>
                        <Text strong>基本信息</Text>
                        <div style={{ marginTop: '8px' }}>
                          <Row gutter={16}>
                            <Col span={12}>
                              <Text type="secondary">字符数: </Text>
                              <Text strong>{selectedChunk.contentLength}</Text>
                            </Col>
                            <Col span={12}>
                              <Text type="secondary">位置: </Text>
                              <Text strong>
                                {selectedChunk.startIndex} - {selectedChunk.endIndex}
                              </Text>
                            </Col>
                          </Row>
                        </div>
                      </div>

                      <Divider style={{ margin: '12px 0' }} />

                      <div>
                        <Text strong>内容预览</Text>
                        <div
                          style={{
                            marginTop: '8px',
                            padding: '12px',
                            backgroundColor: '#fafafa',
                            borderRadius: '4px',
                            maxHeight: '400px',
                            overflow: 'auto',
                            whiteSpace: 'pre-wrap',
                            wordBreak: 'break-word',
                            fontSize: '14px',
                            lineHeight: '1.6',
                          }}
                        >
                          {selectedChunk.content}
                        </div>
                      </div>

                      {selectedChunk.metadata && (
                        <>
                          <Divider style={{ margin: '12px 0' }} />
                          <div>
                            <Text strong>元数据</Text>
                            <div style={{ marginTop: '8px' }}>
                              <pre
                                style={{
                                  backgroundColor: '#f5f5f5',
                                  padding: '8px',
                                  borderRadius: '4px',
                                  fontSize: '12px',
                                  overflow: 'auto',
                                }}
                              >
                                {JSON.stringify(selectedChunk.metadata, null, 2)}
                              </pre>
                            </div>
                          </div>
                        </>
                      )}
                    </Space>
                  </div>
                ) : (
                  <div style={{ textAlign: 'center', padding: '40px', color: '#999' }}>
                    请从左侧列表选择一个切片查看详情
                  </div>
                )}
              </Card>
            </Col>
          </Row>
        </div>
      ) : (
        <div style={{ textAlign: 'center', padding: '40px', color: '#999' }}>
          {loading ? (
            <Spin size="large" />
          ) : (
            <div>
              <p style={{ fontSize: '16px', marginBottom: '8px' }}>暂无切片数据</p>
              <p style={{ fontSize: '14px' }}>
                可能的原因：
                <br />
                1. 文档尚未处理完成
                <br />
                2. 文档处理失败
                <br />
                3. 向量数据库中未找到相关切片
              </p>
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}

