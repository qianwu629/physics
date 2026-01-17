// Physis 3 Backend - Go API Gateway
// 职责: HTTP/WebSocket 路由、会话管理、任务调度
// 物理计算委托给 Python FastAPI 服务

package main

import (
	"log"
	"os"

	"github.com/gin-gonic/gin"
	"github.com/joho/godotenv"
	"github.com/physis/backend/api"
	"github.com/physis/backend/services"
)

func init() {
	// 加载环境变量
	if err := godotenv.Load("../../.env"); err != nil {
		log.Println("未找到 .env 文件，使用默认配置")
	}
}

func main() {
	// 初始化服务
	wsManager := services.NewWebSocketManager()
	sessionManager := services.NewSessionManager()
	dataManager := services.NewDataManager()

	// 初始化路由
	router := gin.Default()

	// CORS 中间件
	router.Use(func(c *gin.Context) {
		c.Writer.Header().Set("Access-Control-Allow-Origin", "*")
		c.Writer.Header().Set("Access-Control-Allow-Credentials", "true")
		c.Writer.Header().Set("Access-Control-Allow-Headers", "Content-Type, Content-Length, Accept-Encoding, X-CSRF-Token, Authorization, accept, origin, Cache-Control, X-Requested-With")
		c.Writer.Header().Set("Access-Control-Allow-Methods", "POST, OPTIONS, GET, PUT, DELETE, PATCH")

		if c.Request.Method == "OPTIONS" {
			c.AbortWithStatus(204)
			return
		}

		c.Next()
	})

	// 健康检查
	router.GET("/health", func(c *gin.Context) {
		c.JSON(200, gin.H{"status": "ok", "service": "physis-backend-go"})
	})

	// API 路由组
	v1 := router.Group("/api/v1")
	{
		// WebSocket 端点
		api.SetupWebSocketRoutes(v1, wsManager, sessionManager)

		// 场景管理 API
		api.SetupSceneRoutes(v1, dataManager)

		// 仿真控制 API
		api.SetupSimulationRoutes(v1, sessionManager, dataManager)
	}

	// 启动服务
	port := os.Getenv("GO_SERVER_PORT")
	if port == "" {
		port = "8080"
	}

	log.Printf("🚀 Physis 3 Backend (Go) 启动在端口 %s", port)
	if err := router.Run(":" + port); err != nil {
		log.Fatal("启动失败:", err)
	}
}
