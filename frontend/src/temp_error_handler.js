// Temporary code to add to AppShell.tsx

// Add this import to the existing imports:
import { ErrorMessage } from '@/negotiate/types';

// Add this to the useEffect in AppShell.tsx, after the SCENE_LOADED subscription:
const unsubscribeError = wsService.on(MessageType.ERROR, (message) => {
  const errorMsg = message as ErrorMessage;
  console.error('[AppShell] 收到错误消息:', errorMsg.payload);
  alert(`错误: ${errorMsg.payload.message}`);
});

// Add this to the return cleanup:
unsubscribeError();
