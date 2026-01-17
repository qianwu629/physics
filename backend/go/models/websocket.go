package models

import (
	"time"

	"github.com/gorilla/websocket"
)

// WebSocketMessage WebSocket 消息基础结构
type WebSocketMessage struct {
	Type      string                 `json:"type"`
	Timestamp float64                `json:"timestamp"`
	Payload   map[string]interface{} `json:"payload"`
}

// Client 客户端连接信息
type Client struct {
	ID         string
	SessionID  string
	Conn       *websocket.Conn
	Send       chan []byte
	ConnectedAt time.Time
	LastPingAt time.Time
}

// SimulationState 仿真状态
type SimulationState struct {
	SimulationID string                 `json:"simulation_id"`
	SceneID      string                 `json:"scene_id"`
	Status       string                 `json:"status"` // running, paused, stopped
	Time         float64                `json:"time"`
	Tick         int64                  `json:"tick"`
	Objects      []SimulationObject     `json:"objects"`
	Metadata     map[string]interface{} `json:"metadata"`
}

// SimulationObject 仿真物体状态
type SimulationObject struct {
	ID             string    `json:"id"`
	Position       [3]float64 `json:"position"`
	Rotation       [4]float64 `json:"rotation"` // quaternion
	Velocity       [3]float64 `json:"velocity"`
	AngularVelocity [3]float64 `json:"angular_velocity"`
	Mass           float64    `json:"mass"`
}

// Scene 场景配置
type Scene struct {
	ID          string                 `json:"id"`
	Name        string                 `json:"name"`
	Type        string                 `json:"type"`
	Description string                 `json:"description"`
	Params      map[string]interface{} `json:"params"`
	CreatedAt   time.Time              `json:"created_at"`
	UpdatedAt   time.Time              `json:"updated_at"`
}

// Session 会话信息
type Session struct {
	SessionID      string
	ClientID       string
	SimulationID   string
	SceneID        string
	Status         string
	CreatedAt      time.Time
	LastActivityAt time.Time
}
