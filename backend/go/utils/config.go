package utils

import (
	"os"
)

// Config 应用配置
type Config struct {
	// Go 服务器配置
	GoServerPort string
	GoServerHost string

	// Python 物理引擎服务配置
	PythonEngineURL string

	// MongoDB 配置
	MongoDBURI      string
	MongoDBDatabase string

	// Redis 配置
	RedisURL     string
	RedisPassword string
	RedisDB      int

	// 仿真配置
	SimulationDefaultDT    float64
	SimulationMaxDuration  float64
	SimulationMaxSessions  int
}

// AppConfig 全局配置实例
var AppConfig *Config

// LoadConfig 加载配置
func LoadConfig() *Config {
	if AppConfig != nil {
		return AppConfig
	}

	AppConfig = &Config{
		GoServerPort:         getEnv("GO_SERVER_PORT", "8080"),
		GoServerHost:         getEnv("GO_SERVER_HOST", "0.0.0.0"),
		PythonEngineURL:      getEnv("PYTHON_ENGINE_URL", "http://localhost:8000"),
		MongoDBURI:           getEnv("MONGODB_URI", "mongodb://localhost:27017"),
		MongoDBDatabase:      getEnv("MONGODB_DATABASE", "physis_db"),
		RedisURL:             getEnv("REDIS_URL", "localhost:6379"),
		RedisPassword:        getEnv("REDIS_PASSWORD", ""),
		RedisDB:              0,
		SimulationDefaultDT:  0.01,
		SimulationMaxDuration: 3600.0,
		SimulationMaxSessions: 100,
	}

	return AppConfig
}

func getEnv(key, defaultValue string) string {
	if value := os.Getenv(key); value != "" {
		return value
	}
	return defaultValue
}
