const PORT = 3456;

let currentDice = 1;
let connectedClients = 0;

const server = Bun.serve({
  port: PORT,

  async fetch(req, server) {
    const url = new URL(req.url);

    // WebSocket 업그레이드
    if (url.pathname === "/ws") {
      const success = server.upgrade(req);
      if (success) return undefined;
      return new Response("WebSocket upgrade failed", { status: 400 });
    }

    // 정적 파일 서빙
    if (url.pathname === "/" || url.pathname === "/index.html") {
      const file = Bun.file("public/index.html");
      return new Response(file, {
        headers: { "Content-Type": "text/html; charset=utf-8" },
      });
    }

    return new Response("Not Found", { status: 404 });
  },

  websocket: {
    open(ws) {
      connectedClients++;
      ws.subscribe("dice");

      // 현재 상태 전송
      ws.send(JSON.stringify({
        type: "init",
        value: currentDice,
        clients: connectedClients,
      }));

      // 다른 클라이언트에 접속자 수 업데이트
      server.publish("dice", JSON.stringify({
        type: "clients",
        clients: connectedClients,
      }));
    },

    message(ws, message) {
      const data = JSON.parse(String(message));

      if (data.type === "roll") {
        currentDice = Math.floor(Math.random() * 6) + 1;

        const payload = JSON.stringify({
          type: "rolled",
          value: currentDice,
          clients: connectedClients,
        });

        // publish는 자기 자신에게는 안 보내므로 직접 전송
        ws.send(payload);
        server.publish("dice", payload);
      }
    },

    close(ws) {
      connectedClients--;
      ws.unsubscribe("dice");

      server.publish("dice", JSON.stringify({
        type: "clients",
        clients: connectedClients,
      }));
    },
  },
});

console.log(`주사위 서버 실행 중: http://localhost:${PORT}`);
