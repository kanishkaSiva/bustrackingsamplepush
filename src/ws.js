let socket = null;
let listeners = [];

export function connectWS() {
  if (!socket || socket.readyState !== WebSocket.OPEN) {
    socket = new WebSocket("ws://localhost:8001/ws");
    socket.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        listeners.forEach((fn) => fn(data));
      } catch (e) {
        console.error("WS parse error", e);
      }
    };
  }
  return socket;
}

export function onBusUpdate(callback) {
  connectWS();
  listeners.push(callback);
  return () => {
    listeners = listeners.filter((fn) => fn !== callback);
  };
}
