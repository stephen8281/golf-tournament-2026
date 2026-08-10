#!/usr/bin/env python3
import http.server
import socketserver
import os
import socket

PORT = 8080

class Handler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-cache, no-store, must-revalidate')
        self.send_header('Pragma', 'no-cache')
        self.send_header('Expires', '0')
        super().end_headers()

def get_ip():
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(('8.8.8.8', 80))
        ip = s.getsockname()[0]
        s.close()
        return ip
    except Exception:
        return '127.0.0.1'

if __name__ == '__main__':
    os.chdir(os.path.dirname(os.path.abspath(__file__)))
    socketserver.TCPServer.allow_reuse_address = True
    
    # Attempt binding to PORT, fallback to next available
    port = PORT
    server = None
    for attempt in range(10):
        try:
            server = socketserver.TCPServer(("", port), Handler)
            break
        except OSError:
            port += 1
            
    if server:
        ip = get_ip()
        print("==================================================================")
        print("🏌️‍♂️ BC 3-Day Golf Championship Web App is running!")
        print(f"⛳ Local URL:   http://localhost:{port}/")
        print(f"📱 Network URL: http://{ip}:{port}/ (Open on mobile/tablet on WiFi)")
        print("==================================================================")
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            print("\nServer shutting down.")
            server.server_close()
    else:
        print("Failed to bind to a free port.")
