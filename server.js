const WebSocket = require('ws');
const http = require('http');
const url = require('url');

const wss = new WebSocket.Server({ port: 8080 });

const sessions = new Map();

wss.on('connection', (ws, req) => {
    const params = url.parse(req.url, true).query;
    
    ws.on('message', async (message) => {
        const data = JSON.parse(message);
        
        if (data.type === 'join') {
            sessions.set(data.session, { host: ws });
            broadcastSession(data.session, {type: 'viewer_join', session: data.session});
            
        } else if (data.type === 'viewer_join') {
            const host = sessions.get(data.session);
            if (host && host.host.readyState === WebSocket.OPEN) {
                host.host.send(JSON.stringify({
                    type: 'connected',
                    session: data.session
                }));
                ws.send(JSON.stringify({
                    type: 'offer',
                    offer: await host.hostOffer, // Store offer from host
                    session: data.session
                }));
            }
            
        } else if (data.type === 'offer') {
            const session = sessions.get(data.session);
            if (session) {
                session.hostOffer = data.offer;
            }
            
        } else {
            // Forward ICE candidates and answers
            const session = sessions.get(data.session);
            if (session && session.host && session.host.readyState === WebSocket.OPEN) {
                session.host.send(message);
            }
        }
    });
    
    ws.on('close', () => {
        // Cleanup session
    });
});

console.log('Signaling server running on ws://localhost:8080');