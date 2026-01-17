package services

import (
	"context"
	"encoding/json"
	"fmt"
	"log"
	"time"

	"github.com/physis/backend/models"
	"go.mongodb.org/mongo-driver/bson"
	"go.mongodb.org/mongo-driver/mongo"
	"go.mongodb.org/mongo-driver/mongo/options"
)

// DataManager 数据管理器
type DataManager struct {
	// MongoDB 客户端
	client   *mongo.Client
	database *mongo.Database

	// 上下文
	ctx context.Context

	// 配置
	mongoURI   string
	dbName     string
	collection string
}

// NewDataManager 创建数据管理器
func NewDataManager() *DataManager {
	ctx := context.Background()

	// 从环境变量读取配置
	mongoURI := getEnv("MONGODB_URI", "mongodb://localhost:27017")
	dbName := getEnv("MONGODB_DATABASE", "physis_db")

	// 连接 MongoDB
	client, err := mongo.Connect(ctx, options.Client().ApplyURI(mongoURI))
	if err != nil {
		log.Printf("[Data] MongoDB 连接失败: %v", err)
		return nil
	}

	// 测试连接
	if err := client.Ping(ctx, nil); err != nil {
		log.Printf("[Data] MongoDB Ping 失败: %v", err)
		return nil
	}

	database := client.Database(dbName)

	return &DataManager{
		client:     client,
		database:   database,
		ctx:        ctx,
		mongoURI:   mongoURI,
		dbName:     dbName,
		collection: "simulation_data",
	}
}

// SaveSimulationState 保存仿真状态
func (dm *DataManager) SaveSimulationState(state *models.SimulationState) error {
	if dm == nil || dm.database == nil {
		return fmt.Errorf("数据管理器未初始化")
	}

	collection := dm.database.Collection(dm.collection)

	// 构建文档
	doc := bson.M{
		"simulation_id": state.SimulationID,
		"scene_id":      state.SceneID,
		"status":        state.Status,
		"time":          state.Time,
		"tick":          state.Tick,
		"objects":       state.Objects,
		"metadata":      state.Metadata,
		"created_at":    time.Now(),
	}

	_, err := collection.InsertOne(dm.ctx, doc)
	if err != nil {
		log.Printf("[Data] 保存仿真状态失败: %v", err)
		return err
	}

	return nil
}

// GetSimulationHistory 获取仿真历史数据
func (dm *DataManager) GetSimulationHistory(simulationID string, limit int) ([]models.SimulationState, error) {
	if dm == nil || dm.database == nil {
		return nil, fmt.Errorf("数据管理器未初始化")
	}

	collection := dm.database.Collection(dm.collection)

	// 查询条件
	filter := bson.M{"simulation_id": simulationID}

	// 按时间排序，限制数量
	opts := options.Find()
	opts.SetSort(bson.D{{Key: "tick", Value: 1}})
	if limit > 0 {
		opts.SetLimit(int64(limit))
	}

	cursor, err := collection.Find(dm.ctx, filter, opts)
	if err != nil {
		return nil, err
	}
	defer cursor.Close(dm.ctx)

	var results []models.SimulationState
	if err = cursor.All(dm.ctx, &results); err != nil {
		return nil, err
	}

	return results, nil
}

// DeleteSimulationData 删除仿真数据
func (dm *DataManager) DeleteSimulationData(simulationID string) error {
	if dm == nil || dm.database == nil {
		return fmt.Errorf("数据管理器未初始化")
	}

	collection := dm.database.Collection(dm.collection)

	_, err := collection.DeleteMany(dm.ctx, bson.M{"simulation_id": simulationID})
	return err
}

// GetSimulationStats 获取仿真统计信息
func (dm *DataManager) GetSimulationStats(simulationID string) (*bson.M, error) {
	if dm == nil || dm.database == nil {
		return nil, fmt.Errorf("数据管理器未初始化")
	}

	collection := dm.database.Collection(dm.collection)

	// 聚合查询
	pipeline := mongo.Pipeline{
		{{"$match", bson.D{{"simulation_id", simulationID}}}},
		{{"$group", bson.D{
			{"_id", "$simulation_id"},
			{"total_frames", bson.D{{"$sum", 1}}},
			{"start_time", bson.D{{"$min", "$time"}}},
			{"end_time", bson.D{{"$max", "$time"}}},
			{"duration", bson.D{{"$subtract", []interface{}{"$end_time", "$start_time"}}}},
		}}},
	}

	cursor, err := collection.Aggregate(dm.ctx, pipeline)
	if err != nil {
		return nil, err
	}
	defer cursor.Close(dm.ctx)

	var results []bson.M
	if err = cursor.All(dm.ctx, &results); err != nil {
		return nil, err
	}

	if len(results) == 0 {
		return &bson.M{}, nil
	}

	return &results[0], nil
}

// ExportSimulationData 导出仿真数据
func (dm *DataManager) ExportSimulationData(simulationID string, format string) ([]byte, error) {
	history, err := dm.GetSimulationHistory(simulationID, 0)
	if err != nil {
		return nil, err
	}

	if format == "json" {
		return json.MarshalIndent(history, "", "  ")
	}

	// 默认返回 JSON
	return json.Marshal(history)
}

// Close 关闭连接
func (dm *DataManager) Close() error {
	if dm != nil && dm.client != nil {
		return dm.client.Disconnect(dm.ctx)
	}
	return nil
}

func getEnv(key, defaultValue string) string {
	// 简化实现，生产环境应使用 os.Getenv
	return defaultValue
}
