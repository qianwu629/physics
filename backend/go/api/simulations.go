package api

import (
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/physis/backend/services"
)

// SetupSimulationRoutes 设置仿真控制 API
func SetupSimulationRoutes(router *gin.RouterGroup, sessionManager *services.SessionManager, dataManager interface{}) {
	// 创建仿真
	router.POST("/simulations", createSimulation(sessionManager))

	// 获取仿真状态
	router.GET("/simulations/:id", getSimulationStatus(sessionManager))

	// 启动仿真
	router.POST("/simulations/:id/start", startSimulation(sessionManager))

	// 暂停仿真
	router.POST("/simulations/:id/pause", pauseSimulation(sessionManager))

	// 重置仿真
	router.POST("/simulations/:id/reset", resetSimulation(sessionManager))

	// 导出仿真数据
	router.GET("/simulations/:id/data", exportSimulationData(dataManager))
}

// createSimulation 创建仿真
func createSimulation(sessionManager *services.SessionManager) gin.HandlerFunc {
	return func(c *gin.Context) {
		var req struct {
			ClientID string `json:"client_id" binding:"required"`
			SceneID  string `json:"scene_id" binding:"required"`
		}

		if err := c.ShouldBindJSON(&req); err != nil {
			c.JSON(400, gin.H{"error": err.Error()})
			return
		}

		// 创建会话
		session, err := sessionManager.CreateSession(req.ClientID, req.SceneID)
		if err != nil {
			c.JSON(500, gin.H{"error": "创建会话失败"})
			return
		}

		c.JSON(201, gin.H{
			"session_id":    session.SessionID,
			"simulation_id": session.SimulationID,
			"scene_id":      session.SceneID,
			"status":        session.Status,
		})
	}
}

// getSimulationStatus 获取仿真状态
func getSimulationStatus(sessionManager *services.SessionManager) gin.HandlerFunc {
	return func(c *gin.Context) {
		simulationID := c.Param("id")

		session, err := sessionManager.GetSessionBySimulation(simulationID)
		if err != nil {
			c.JSON(404, gin.H{"error": "仿真不存在"})
			return
		}

		c.JSON(200, gin.H{
			"simulation_id": session.SimulationID,
			"session_id":    session.SessionID,
			"scene_id":      session.SceneID,
			"status":        session.Status,
			"created_at":    session.CreatedAt,
			"last_activity": session.LastActivityAt,
		})
	}
}

// startSimulation 启动仿真
func startSimulation(sessionManager *services.SessionManager) gin.HandlerFunc {
	return func(c *gin.Context) {
		simulationID := c.Param("id")

		session, err := sessionManager.GetSessionBySimulation(simulationID)
		if err != nil {
			c.JSON(404, gin.H{"error": "仿真不存在"})
			return
		}

		// 更新状态
		if err := sessionManager.UpdateSessionStatus(session.SessionID, "running"); err != nil {
			c.JSON(500, gin.H{"error": "启动失败"})
			return
		}

		// TODO: 调用 Python 物理引擎服务启动仿真

		c.JSON(200, gin.H{
			"simulation_id": simulationID,
			"status":        "running",
		})
	}
}

// pauseSimulation 暂停仿真
func pauseSimulation(sessionManager *services.SessionManager) gin.HandlerFunc {
	return func(c *gin.Context) {
		simulationID := c.Param("id")

		session, err := sessionManager.GetSessionBySimulation(simulationID)
		if err != nil {
			c.JSON(404, gin.H{"error": "仿真不存在"})
			return
		}

		// 更新状态
		if err := sessionManager.UpdateSessionStatus(session.SessionID, "paused"); err != nil {
			c.JSON(500, gin.H{"error": "暂停失败"})
			return
		}

		// TODO: 调用 Python 物理引擎服务暂停仿真

		c.JSON(200, gin.H{
			"simulation_id": simulationID,
			"status":        "paused",
		})
	}
}

// resetSimulation 重置仿真
func resetSimulation(sessionManager *services.SessionManager) gin.HandlerFunc {
	return func(c *gin.Context) {
		simulationID := c.Param("id")

		session, err := sessionManager.GetSessionBySimulation(simulationID)
		if err != nil {
			c.JSON(404, gin.H{"error": "仿真不存在"})
			return
		}

		// 更新状态
		if err := sessionManager.UpdateSessionStatus(session.SessionID, "created"); err != nil {
			c.JSON(500, gin.H{"error": "重置失败"})
			return
		}

		// TODO: 调用 Python 物理引擎服务重置仿真

		c.JSON(200, gin.H{
			"simulation_id": simulationID,
			"status":        "created",
		})
	}
}

// exportSimulationData 导出仿真数据
func exportSimulationData(dataManager interface{}) gin.HandlerFunc {
	return func(c *gin.Context) {
		simulationID := c.Param("id")
		format := c.DefaultQuery("format", "json")

		// TODO: 从数据库获取仿真数据

		c.JSON(200, gin.H{
			"simulation_id": simulationID,
			"format":        format,
			"data":          []interface{}{},
		})
	}
}
