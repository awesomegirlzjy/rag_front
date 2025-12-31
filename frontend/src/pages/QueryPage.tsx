import { useState } from 'react';
import {
  Card,
  Input,
  Button,
  Space,
  Spin,
  Typography,
  Divider,
  Tag,
  List,
  Alert,
  Switch,
  Row,
  Col,
} from 'antd';
import { SearchOutlined, ReloadOutlined } from '@ant-design/icons';
import { queryAPI } from '../services/api';
import { QueryResponse, RetrievalResult } from '../../../shared/types';

const { TextArea } = Input;
const { Title, Paragraph, Text } = Typography;

export default function QueryPage() {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [response, setResponse] = useState<QueryResponse | null>(null);
  const [useRerank, setUseRerank] = useState(true);
  const [useHybrid, setUseHybrid] = useState(true);
  const [topK, setTopK] = useState(10);

  const handleQuery = async () => {
    if (!query.trim()) {
      return;
    }

    setLoading(true);
    try {
      const result = await queryAPI.query({
        query: query.trim(),
        topK,
        useRerank,
        useHybrid,
      });
      setResponse(result);
    } catch (error: any) {
      console.error('Query error:', error);
      // 可以添加错误提示
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && e.ctrlKey) {
      handleQuery();
    }
  };

  return (
    <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
      <Title level={2}>智能查询</Title>
      <Paragraph type="secondary">
        输入您的问题，系统将使用RAG技术从知识库中检索相关信息并生成回答
      </Paragraph>

      <Card style={{ marginBottom: '24px' }}>
        <Space direction="vertical" style={{ width: '100%' }} size="large">
          <TextArea
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyPress}
            placeholder="输入您的问题... (Ctrl+Enter 提交)"
            rows={4}
            style={{ fontSize: '16px' }}
          />

          <Row gutter={16} align="middle">
            <Col>
              <Space>
                <Text>混合检索:</Text>
                <Switch checked={useHybrid} onChange={setUseHybrid} />
              </Space>
            </Col>
            <Col>
              <Space>
                <Text>重排序:</Text>
                <Switch checked={useRerank} onChange={setUseRerank} />
              </Space>
            </Col>
            <Col>
              <Space>
                <Text>返回数量:</Text>
                <Input
                  type="number"
                  value={topK}
                  onChange={(e) => setTopK(Number(e.target.value) || 10)}
                  style={{ width: '80px' }}
                  min={1}
                  max={50}
                />
              </Space>
            </Col>
            <Col flex="auto" style={{ textAlign: 'right' }}>
              <Button
                type="primary"
                icon={<SearchOutlined />}
                onClick={handleQuery}
                loading={loading}
                size="large"
              >
                查询
              </Button>
            </Col>
          </Row>
        </Space>
      </Card>

      {loading && (
        <Card>
          <div style={{ textAlign: 'center', padding: '40px' }}>
            <Spin size="large" />
            <div style={{ marginTop: '16px' }}>
              <Text type="secondary">正在处理您的查询...</Text>
            </div>
          </div>
        </Card>
      )}

      {response && !loading && (
        <Card>
          <Space direction="vertical" style={{ width: '100%' }} size="large">
            {/* 意图信息 */}
            <div>
              <Text type="secondary">查询意图: </Text>
              <Tag color="blue">{response.intent.intent}</Tag>
              <Text type="secondary" style={{ marginLeft: '16px' }}>
                置信度: {(response.intent.confidence * 100).toFixed(1)}%
              </Text>
              {response.intent.keywords && response.intent.keywords.length > 0 && (
                <div style={{ marginTop: '8px' }}>
                  <Text type="secondary">关键词: </Text>
                  {response.intent.keywords.map((keyword, idx) => (
                    <Tag key={idx}>{keyword}</Tag>
                  ))}
                </div>
              )}
            </div>

            <Divider />

            {/* 回答 */}
            <div>
              <Title level={4}>回答</Title>
              <Paragraph style={{ fontSize: '16px', lineHeight: '1.8' }}>
                {response.answer}
              </Paragraph>
            </div>

            <Divider />

            {/* 来源 */}
            <div>
              <Title level={4}>参考来源 ({response.sources.length})</Title>
              <List
                dataSource={response.sources}
                renderItem={(item: RetrievalResult, index: number) => (
                  <List.Item>
                    <List.Item.Meta
                      title={
                        <Space>
                          <Tag color="green">#{index + 1}</Tag>
                          <Text strong>相关度: {(item.score * 100).toFixed(1)}%</Text>
                          <Text type="secondary">来源: {item.source}</Text>
                        </Space>
                      }
                      description={
                        <div>
                          <Paragraph
                            ellipsis={{ rows: 3, expandable: true, symbol: '展开' }}
                            style={{ marginBottom: '8px' }}
                          >
                            {item.chunk.content}
                          </Paragraph>
                          {item.metadata && (
                            <Text type="secondary" style={{ fontSize: '12px' }}>
                              类型: {item.metadata.type} | 
                              块索引: {item.metadata.chunkIndex}
                            </Text>
                          )}
                        </div>
                      }
                    />
                  </List.Item>
                )}
              />
            </div>

            {/* 元数据 */}
            <Alert
              message={`处理时间: ${response.processingTime}ms | 检索策略: ${response.metadata?.hybrid ? '混合检索' : '语义检索'} | 重排序: ${response.metadata?.reranked ? '是' : '否'}`}
              type="info"
              showIcon
            />
          </Space>
        </Card>
      )}
    </div>
  );
}

