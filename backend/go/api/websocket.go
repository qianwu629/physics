package api

import (
	"log"
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/gorilla/websocket"
	"github.com/physis/backend/services"
)

// WebSocketUpgrader WebSocket 升级器
var WebSocketUpgrader = websocket.Upgrader{
	ReadBufferSize:  1024,
	WriteBufferSize: 1024,
	CheckOrigin: func(r *http.Request) bool {
		return true // 允许跨域
	},
}

// SetupWebSocketRoutes 设置 WebSocket 路由
func SetupWebSocketRoutes(router *gin.RouterGroup, wsManager *services.WebSocketManager, sessionManager *services.SessionManager) {
	// WebSocket 端点
	router.GET("/ws", func(c *gin.Context) {
		handleWebSocket(c, wsManager, sessionManager)
	})

	// 获取连接状态
	router.GET("/ws/status", func(c *gin.Context) {
		c.JSON(200, gin.H{
			"active_connections": wsManager.GetClientCount(),
			"active_sessions":    sessionManager.GetActiveSessionCount(),
		})
	})
}

// handleWebSocket 处理 WebSocket 连接
func handleWebSocket(c *gin.Context, wsManager *services.WebSocketManager, sessionManager *services.SessionManager) {
	// 升级 HTTP 连接为 WebSocket
	conn, err := WebSocketUpgrader.Upgrade(c.Writer, c.Request, nil)
	if err != nil {
		log.Printf("[WS] 升级失败: %v", err)
		return
	}

	// 创建客户端连接
	client := wsManager.Connect(conn)

	// 发送欢迎消息
	wsManager.SendToClient(client.ID, map[string]interface{}{
		"type":      "CONNECTED",
		"timestamp": float64(c.Request.Context().Value("timestamp").(int64)) / 1000,
		"payload": map[string]interface{}{
			"client_id": client.ID,
			"message":   "已连接到 Physis 3 后端",
		},
	})

	log.Printf("[WS] 新连接建立: %s from %s", client.ID, c.ClientIP())
}
