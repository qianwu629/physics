package services

import (
	"testing"

	"github.com/stretchr/testify/assert"
)

func TestNewSessionManager(t *testing.T) {
	manager := NewSessionManager()

	assert.NotNil(t, manager)
	assert.NotNil(t, manager.sessions)
	assert.NotNil(t, manager.ctx)
}

func TestSessionManager_CreateSession(t *testing.T) {
	manager := NewSessionManager()

	session, err := manager.CreateSession("client_123", "scene_456")

	assert.NoError(t, err)
	assert.NotNil(t, session)
	assert.Equal(t, "client_123", session.ClientID)
	assert.Equal(t, "scene_456", session.SceneID)
	assert.Equal(t, "created", session.Status)
	assert.NotEmpty(t, session.SessionID)
	assert.NotEmpty(t, session.SimulationID)
}

func TestSessionManager_GetSession(t *testing.T) {
	manager := NewSessionManager()

	// 创建会话
	session, _ := manager.CreateSession("client_123", "scene_456")

	// 获取会话
	retrieved, err := manager.GetSession(session.SessionID)

	assert.NoError(t, err)
	assert.NotNil(t, retrieved)
	assert.Equal(t, session.SessionID, retrieved.SessionID)
	assert.Equal(t, session.ClientID, retrieved.ClientID)
}

func TestSessionManager_UpdateStatus(t *testing.T) {
	manager := NewSessionManager()

	// 创建会话
	session, _ := manager.CreateSession("client_123", "scene_456")

	// 更新状态
	err := manager.UpdateSessionStatus(session.SessionID, "running")
	assert.NoError(t, err)

	// 验证状态已更新
	retrieved, _ := manager.GetSession(session.SessionID)
	assert.Equal(t, "running", retrieved.Status)
}

func TestSessionManager_DeleteSession(t *testing.T) {
	manager := NewSessionManager()

	// 创建会话
	session, _ := manager.CreateSession("client_123", "scene_456")

	// 删除会话
	err := manager.DeleteSession(session.SessionID)
	assert.NoError(t, err)

	// 验证会话已删除
	_, err = manager.GetSession(session.SessionID)
	assert.Error(t, err)
}

func TestSessionManager_GetActiveSessionCount(t *testing.T) {
	manager := NewSessionManager()

	// 初始活跃会话数为 0
	assert.Equal(t, 0, manager.GetActiveSessionCount())

	// 创建一个运行中的会话
	session1, _ := manager.CreateSession("client_1", "scene_1")
	manager.UpdateSessionStatus(session1.SessionID, "running")

	// 创建一个暂停的会话
	session2, _ := manager.CreateSession("client_2", "scene_2")
	manager.UpdateSessionStatus(session2.SessionID, "paused")

	// 创建一个已创建的会话
	session3, _ := manager.CreateSession("client_3", "scene_3")

	// 活跃会话数应为 2 (running + paused)
	assert.Equal(t, 2, manager.GetActiveSessionCount())
}
