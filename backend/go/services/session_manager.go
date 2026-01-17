package services

import (
	"context"
	"encoding/json"
	"fmt"
	"log"
	"sync"
	"time"

	"github.com/google/uuid"
	"github.com/physis/backend/models"
	"github.com/redis/go-redis/v9"
)

// SessionManager 会话管理器
type SessionManager struct {
	// 内存中的会话存储
	sessions map[string]*models.Session

	// Redis 客户端
	redis *redis.Client

	// 读写锁
	mu sync.RWMutex

	// 上下文
	ctx context.Context

	// 配置
	sessionTTL time.Duration
}

// NewSessionManager 创建会话管理器
func NewSessionManager() *SessionManager {
	ctx := context.Background()

	// 初始化 Redis 客户端
	rdb := redis.NewClient(&redis.Options{
		Addr:     "localhost:6379",
		Password: "",
		DB:       0,
	})

	// 测试连接
	if err := rdb.Ping(ctx).Err(); err != nil {
		log.Printf("[Session] Redis 连接失败，使用内存存储: %v", err)
		rdb = nil
	}

	return &SessionManager{
		sessions:    make(map[string]*models.Session),
		redis:       rdb,
		mu:          sync.RWMutex{},
		ctx:         ctx,
		sessionTTL:  24 * time.Hour,
	}
}

// CreateSession 创建新会话
func (sm *SessionManager) CreateSession(clientID, sceneID string) (*models.Session, error) {
	sessionID := uuid.New().String()
	simulationID := uuid.New().String()

	session := &models.Session{
		SessionID:      sessionID,
		ClientID:       clientID,
		SimulationID:   simulationID,
		SceneID:        sceneID,
		Status:         "created",
		CreatedAt:      time.Now(),
		LastActivityAt: time.Now(),
	}

	// 保存到内存
	sm.mu.Lock()
	sm.sessions[sessionID] = session
	sm.mu.Unlock()

	// 保存到 Redis
	if sm.redis != nil {
		data, _ := json.Marshal(session)
		key := sm.sessionKey(sessionID)
		sm.redis.Set(sm.ctx, key, data, sm.sessionTTL)
	}

	log.Printf("[Session] 会话已创建: %s (client=%s, scene=%s)", sessionID, clientID, sceneID)
	return session, nil
}

// GetSession 获取会话
func (sm *SessionManager) GetSession(sessionID string) (*models.Session, error) {
	sm.mu.RLock()
	session, exists := sm.sessions[sessionID]
	sm.mu.RUnlock()

	if exists {
		return session, nil
	}

	// 从 Redis 加载
	if sm.redis != nil {
		key := sm.sessionKey(sessionID)
		data, err := sm.redis.Get(sm.ctx, key).Result()
		if err == nil {
			var session models.Session
			if err := json.Unmarshal([]byte(data), &session); err == nil {
				// 回填到内存
				sm.mu.Lock()
				sm.sessions[sessionID] = &session
				sm.mu.Unlock()
				return &session, nil
			}
		}
	}

	return nil, fmt.Errorf("会话不存在: %s", sessionID)
}

// UpdateSessionStatus 更新会话状态
func (sm *SessionManager) UpdateSessionStatus(sessionID, status string) error {
	session, err := sm.GetSession(sessionID)
	if err != nil {
		return err
	}

	session.Status = status
	session.LastActivityAt = time.Now()

	// 更新 Redis
	if sm.redis != nil {
		data, _ := json.Marshal(session)
		key := sm.sessionKey(sessionID)
		sm.redis.Set(sm.ctx, key, data, sm.sessionTTL)
	}

	log.Printf("[Session] 会话状态更新: %s -> %s", sessionID, status)
	return nil
}

// DeleteSession 删除会话
func (sm *SessionManager) DeleteSession(sessionID string) error {
	sm.mu.Lock()
	delete(sm.sessions, sessionID)
	sm.mu.Unlock()

	if sm.redis != nil {
		key := sm.sessionKey(sessionID)
		sm.redis.Del(sm.ctx, key)
	}

	log.Printf("[Session] 会话已删除: %s", sessionID)
	return nil
}

// GetSessionBySimulation 根据仿真 ID 获取会话
func (sm *SessionManager) GetSessionBySimulation(simulationID string) (*models.Session, error) {
	sm.mu.RLock()
	defer sm.mu.RUnlock()

	for _, session := range sm.sessions {
		if session.SimulationID == simulationID {
			return session, nil
		}
	}

	return nil, fmt.Errorf("未找到仿真会话: %s", simulationID)
}

// GetActiveSessionCount 获取活跃会话数
func (sm *SessionManager) GetActiveSessionCount() int {
	sm.mu.RLock()
	defer sm.mu.RUnlock()

	count := 0
	for _, session := range sm.sessions {
		if session.Status == "running" || session.Status == "paused" {
			count++
		}
	}
	return count
}

// CleanupExpiredSessions 清理过期会话
func (sm *SessionManager) CleanupExpiredSessions() {
	sm.mu.Lock()
	defer sm.mu.Unlock()

	now := time.Now()
	for sessionID, session := range sm.sessions {
		if now.Sub(session.LastActivityAt) > sm.sessionTTL {
			delete(sm.sessions, sessionID)
			log.Printf("[Session] 清理过期会话: %s", sessionID)
		}
	}
}

// sessionKey 生成 Redis 键
func (sm *SessionManager) sessionKey(sessionID string) string {
	return fmt.Sprintf("session:%s", sessionID)
}

// StartCleanupTask 启动清理任务
func (sm *SessionManager) StartCleanupTask() {
	ticker := time.NewTicker(1 * time.Hour)
	go func() {
		for range ticker.C {
			sm.CleanupExpiredSessions()
		}
	}()
}
