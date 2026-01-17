package services

import (
	"testing"
	"time"

	"github.com/stretchr/testify/assert"
)

func TestNewWebSocketManager(t *testing.T) {
	manager := NewWebSocketManager()

	assert.NotNil(t, manager)
	assert.NotNil(t, manager.clients)
	assert.NotNil(t, manager.subscriptions)
	assert.Equal(t, 30*time.Second, manager.pingInterval)
	assert.Equal(t, 60*time.Second, manager.pingTimeout)
}

func TestWebSocketManager_GetClientCount(t *testing.T) {
	manager := NewWebSocketManager()

	// 初始客户端数为 0
	assert.Equal(t, 0, manager.GetClientCount())
}

func TestWebSocketManager_GetSubscriberCount(t *testing.T) {
	manager := NewWebSocketManager()

	// 初始订阅者数为 0
	count := manager.GetSubscriberCount("test_sim_id")
	assert.Equal(t, 0, count)
}

func TestWebSocketManager_BroadcastToEmpty(t *testing.T) {
	manager := NewWebSocketManager()

	// 广播到空客户端列表不应报错
	err := manager.Broadcast(map[string]interface{}{"type": "TEST"})
	assert.NoError(t, err)
}
