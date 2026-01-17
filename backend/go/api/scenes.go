package api

import (
	"net/http"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"github.com/physis/backend/models"
)

// SetupSceneRoutes 设置场景管理 API
func SetupSceneRoutes(router *gin.RouterGroup, dataManager interface{}) {
	// 获取所有场景
	router.GET("/scenes", getScenes)

	// 获取场景详情
	router.GET("/scenes/:id", getSceneByID)

	// 创建场景
	router.POST("/scenes", createScene)

	// 更新场景
	router.PUT("/scenes/:id", updateScene)

	// 删除场景
	router.DELETE("/scenes/:id", deleteScene)
}

// getScenes 获取所有场景
func getScenes(c *gin.Context) {
	// 预定义场景列表
	scenes := []models.Scene{
		{
			ID:          "scene_uniform_motion",
			Name:        "匀速直线运动",
			Type:        "uniform_motion",
			Description: "物体以恒定速度沿直线运动",
			Params: map[string]interface{}{
				"mass":     1.0,
				"velocity": []float64{1.0, 0.0, 0.0},
				"position": []float64{0.0, 0.0, 0.0},
			},
			CreatedAt: time.Now(),
			UpdatedAt: time.Now(),
		},
		{
			ID:          "scene_accelerated_motion",
			Name:        "匀变速直线运动",
			Type:        "accelerated_motion",
			Description: "物体在恒定力作用下做匀变速运动",
			Params: map[string]interface{}{
				"mass":       1.0,
				"acceleration": []float64{0.0, 0.0, -9.81},
				"velocity":    []float64{0.0, 0.0, 10.0},
				"position":    []float64{0.0, 0.0, 0.0},
			},
			CreatedAt: time.Now(),
			UpdatedAt: time.Now(),
		},
		{
			ID:          "scene_projectile_motion",
			Name:        "抛体运动",
			Type:        "projectile_motion",
			Description: "物体以初速度抛出后在重力作用下的运动",
			Params: map[string]interface{}{
				"mass":     1.0,
				"velocity": []float64{10.0, 0.0, 15.0},
				"position": []float64{0.0, 0.0, 0.0},
				"gravity":  -9.81,
			},
			CreatedAt: time.Now(),
			UpdatedAt: time.Now(),
		},
		{
			ID:          "scene_circular_motion",
			Name:        "匀速圆周运动",
			Type:        "circular_motion",
			Description: "物体绕固定中心做匀速圆周运动",
			Params: map[string]interface{}{
				"mass":          1.0,
				"radius":        5.0,
				"angular_velocity": 2.0,
				"center":        []float64{0.0, 0.0, 0.0},
			},
			CreatedAt: time.Now(),
			UpdatedAt: time.Now(),
		},
		{
			ID:          "scene_harmonic_motion",
			Name:        "简谐运动",
			Type:        "harmonic_motion",
			Description: "物体在回复力作用下的周期性运动",
			Params: map[string]interface{}{
				"mass":     1.0,
				"amplitude": 1.0,
				"frequency": 1.0,
				"position": []float64{0.0, 0.0, 0.0},
			},
			CreatedAt: time.Now(),
			UpdatedAt: time.Now(),
		},
	}

	c.JSON(200, gin.H{
		"scenes": scenes,
		"count":  len(scenes),
	})
}

// getSceneByID 获取场景详情
func getSceneByID(c *gin.Context) {
	sceneID := c.Param("id")

	// 简化实现，实际应从数据库查询
	c.JSON(200, gin.H{
		"scene_id": sceneID,
		"message":  "场景详情查询",
	})
}

// createScene 创建场景
func createScene(c *gin.Context) {
	var req struct {
		Name        string                 `json:"name" binding:"required"`
		Type        string                 `json:"type" binding:"required"`
		Description string                 `json:"description"`
		Params      map[string]interface{} `json:"params"`
	}

	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(400, gin.H{"error": err.Error()})
		return
	}

	scene := models.Scene{
		ID:          uuid.New().String(),
		Name:        req.Name,
		Type:        req.Type,
		Description: req.Description,
		Params:      req.Params,
		CreatedAt:   time.Now(),
		UpdatedAt:   time.Now(),
	}

	c.JSON(201, gin.H{
		"scene": scene,
	})
}

// updateScene 更新场景
func updateScene(c *gin.Context) {
	sceneID := c.Param("id")

	var req struct {
		Name        string                 `json:"name"`
		Description string                 `json:"description"`
		Params      map[string]interface{} `json:"params"`
	}

	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(400, gin.H{"error": err.Error()})
		return
	}

	c.JSON(200, gin.H{
		"scene_id": sceneID,
		"message":  "场景已更新",
	})
}

// deleteScene 删除场景
func deleteScene(c *gin.Context) {
	sceneID := c.Param("id")

	c.JSON(200, gin.H{
		"scene_id": sceneID,
		"message":  "场景已删除",
	})
}
