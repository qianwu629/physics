package services

import (
	"encoding/json"
	"log"
	"sync"
	"time"

	"github.com/google/uuid"
	"github.com/physis/backend/models"
	"github.com/gorilla/websocket"
)

// WebSocketManager WebSocket 连接管理器
type WebSocketManager struct {
	// 已连接的客户端
	clients map[string]*models.Client

	// 仿真订阅者: simulationID -> []clientID
	subscriptions map[string]map[string]bool

	// 读写锁
	mu sync.RWMutex

	// 心跳检测
	pingInterval time.Duration
	pingTimeout  time.Duration
}

// NewWebSocketManager 创建 WebSocket 管理器
func NewWebSocketManager() *WebSocketManager {
	return &WebSocketManager{
		clients:       make(map[string]*models.Client),
		subscriptions: make(map[string]map[string]bool),
		mu:            sync.RWMutex{},
		pingInterval:  30 * time.Second,
		pingTimeout:   60 * time.Second,
	}
}

// Connect 建立连接
func (m *WebSocketManager) Connect(conn *websocket.Conn) *models.Client {
	clientID := uuid.New().String()

	client := &models.Client{
		ID:         clientID,
		Conn:       conn,
		Send:       make(chan []byte, 256),
		ConnectedAt: time.Now(),
		LastPingAt:  time.Now(),
	}

	m.mu.Lock()
	m.clients[clientID] = client
	m.mu.Unlock()

	// 启动读写协程
	go m.readPump(client)
	go m.writePump(client)
	go m.monitorClient(client)

	log.Printf("[WS] 客户端已连接: %s", clientID)
	return client
}

// Disconnect 断开连接
func (m *WebSocketManager) Disconnect(clientID string) {
	m.mu.Lock()
	defer m.mu.Unlock()

	if client, exists := m.clients[clientID]; exists {
		// 取消所有订阅
		for simID := range m.subscriptions {
			if subs, ok := m.subscriptions[simID]; ok {
				delete(subs, clientID)
			}
		}

		// 关闭连接
		close(client.Send)
		client.Conn.Close()

		// 删除客户端
		delete(m.clients, clientID)

		log.Printf("[WS] 客户端已断开: %s", clientID)
	}
}

// Subscribe 订阅仿真
func (m *WebSocketManager) Subscribe(clientID string, simulationID string) {
	m.mu.Lock()
	defer m.mu.Unlock()

	if _, exists := m.subscriptions[simulationID]; !exists {
		m.subscriptions[simulationID] = make(map[string]bool)
	}
	m.subscriptions[simulationID][clientID] = true

	if client, exists := m.clients[clientID]; exists {
		client.SessionID = simulationID
	}

	log.Printf("[WS] 客户端 %s 订阅仿真: %s", clientID, simulationID)
}

// Unsubscribe 取消订阅
func (m *WebSocketManager) Unsubscribe(clientID string, simulationID string) {
	m.mu.Lock()
	defer m.mu.Unlock()

	if subs, exists := m.subscriptions[simulationID]; exists {
		delete(subs, clientID)
	}

	if client, exists := m.clients[clientID]; exists {
		client.SessionID = ""
	}

	log.Printf("[WS] 客户端 %s 取消订阅: %s", clientID, simulationID)
}

// SendToSubscriber 发送消息给订阅者
func (m *WebSocketManager) SendToSubscriber(simulationID string, message interface{}) error {
	m.mu.RLock()
	defer m.mu.RUnlock()

	subs, exists := m.subscriptions[simulationID]
	if !exists || len(subs) == 0 {
		return nil
	}

	data, err := json.Marshal(message)
	if err != nil {
		return err
	}

	for clientID := range subs {
		if client, ok := m.clients[clientID]; ok {
			select {
			case client.Send <- data:
			default:
				// 发送缓冲区满，关闭连接
				go m.Disconnect(clientID)
			}
		}
	}

	return nil
}

// SendToClient 发送消息给指定客户端
func (m *WebSocketManager) SendToClient(clientID string, message interface{}) error {
	m.mu.RLock()
	defer m.mu.RUnlock()

	client, exists := m.clients[clientID]
	if !exists {
		return nil
	}

	data, err := json.Marshal(message)
	if err != nil {
		return err
	}

	select {
	case client.Send <- data:
	default:
		go m.Disconnect(clientID)
	}

	return nil
}

// Broadcast 广播消息给所有客户端
func (m *WebSocketManager) Broadcast(message interface{}) error {
	m.mu.RLock()
	defer m.mu.RUnlock()

	data, err := json.Marshal(message)
	if err != nil {
		return err
	}

	for _, client := range m.clients {
		select {
		case client.Send <- data:
		default:
			go m.Disconnect(client.ID)
		}
	}

	return nil
}

// GetClientCount 获取客户端数量
func (m *WebSocketManager) GetClientCount() int {
	m.mu.RLock()
	defer m.mu.RUnlock()
	return len(m.clients)
}

// GetSubscriberCount 获取仿真订阅者数量
func (m *WebSocketManager) GetSubscriberCount(simulationID string) int {
	m.mu.RLock()
	defer m.mu.RUnlock()

	if subs, exists := m.subscriptions[simulationID]; exists {
		return len(subs)
	}
	return 0
}

// readPump 读取泵：从 WebSocket 读取消息
func (m *WebSocketManager) readPump(client *models.Client) {
	defer func() {
		m.Disconnect(client.ID)
	}()

	client.Conn.SetReadDeadline(time.Now().Add(m.pingTimeout))
	client.Conn.SetPongHandler(func(string) error {
		client.LastPingAt = time.Now()
		client.Conn.SetReadDeadline(time.Now().Add(m.pingTimeout))
		return nil
	})

	for {
		_, message, err := client.Conn.ReadMessage()
		if err != nil {
			if websocket.IsUnexpectedCloseError(err, websocket.CloseGoingAway, websocket.CloseAbnormalClosure) {
				log.Printf("[WS] 读取错误: %v", err)
			}
			break
		}

		// 处理消息
		go m.handleMessage(client, message)
	}
}

// writePump 写入泵：向 WebSocket 写入消息
func (m *WebSocketManager) writePump(client *models.Client) {
	ticker := time.NewTicker(m.pingInterval)
	defer func() {
		ticker.Stop()
		client.Conn.Close()
	}()

	for {
		select {
		case message, ok := <-client.Send:
			client.Conn.SetWriteDeadline(time.Now().Add(10 * time.Second))
			if !ok {
				// 通道关闭
				client.Conn.WriteMessage(websocket.CloseMessage, []byte{})
				return
			}

			if err := client.Conn.WriteMessage(websocket.TextMessage, message); err != nil {
				return
			}

		case <-ticker.C:
			// 发送 PING
			client.Conn.SetWriteDeadline(time.Now().Add(10 * time.Second))
			if err := client.Conn.WriteMessage(websocket.PingMessage, nil); err != nil {
				return
			}
		}
	}
}

// monitorClient 监控客户端心跳
func (m *WebSocketManager) monitorClient(client *models.Client) {
	ticker := time.NewTicker(10 * time.Second)
	defer ticker.Stop()

	for range ticker.C {
		m.mu.RLock()
		exists := m.clients[client.ID] != nil
		m.mu.RUnlock()

		if !exists {
			return
		}

		// 检查超时
		if time.Since(client.LastPingAt) > m.pingTimeout {
			log.Printf("[WS] 客户端 %s 心跳超时", client.ID)
			m.Disconnect(client.ID)
			return
		}
	}
}

// handleMessage 处理客户端消息
func (m *WebSocketManager) handleMessage(client *models.Client, data []byte) {
	var msg models.WebSocketMessage
	if err := json.Unmarshal(data, &msg); err != nil {
		log.Printf("[WS] 消息解析失败: %v", err)
		return
	}

	log.Printf("[WS] 收到消息: type=%s, from=%s", msg.Type, client.ID)

	// 根据消息类型处理
	switch msg.Type {
	case "CMD_START", "CMD_PAUSE", "CMD_RESET", "CMD_UPDATE_PARAM":
		// 转发到仿真服务
		go m.forwardToSimulation(client, msg)
	case "PING":
		// 响应 PONG
		m.SendToClient(client.ID, models.WebSocketMessage{
			Type:      "PONG",
			Timestamp: float64(time.Now().UnixNano()) / 1e9,
			Payload:   map[string]interface{}{},
		})
	default:
		log.Printf("[WS] 未知消息类型: %s", msg.Type)
	}
}

// forwardToSimulation 转发消息到仿真服务
func (m *WebSocketManager) forwardToSimulation(client *models.Client, msg models.WebSocketMessage) {
	// TODO: 调用仿真服务处理命令
	log.Printf("[WS] 转发命令到仿真服务: %s", msg.Type)
}
