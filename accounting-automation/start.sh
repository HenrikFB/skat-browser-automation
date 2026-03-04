#!/bin/bash
set -e

rm -f /tmp/.X99-lock /tmp/.X11-unix/X99

echo "Starting Xvfb..."
Xvfb :99 -screen 0 1920x1080x24 &
sleep 1

echo "Starting openbox window manager..."
openbox &
sleep 1

echo "Starting x11vnc..."
x11vnc -display :99 -forever -nopw -shared -rfbport 5900 &
sleep 1

echo "Starting noVNC (websockify)..."
websockify --web /usr/share/novnc 6080 localhost:5900 &
sleep 1

echo "Starting accounting-automation server..."
exec node --import tsx src/server.ts
