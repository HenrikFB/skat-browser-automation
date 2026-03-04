FROM node:20-bookworm-slim

RUN apt-get update && apt-get install -y --no-install-recommends \
    chromium \
    xvfb \
    x11vnc \
    novnc \
    websockify \
    openbox \
    procps \
    fonts-liberation \
    libnss3 \
    libatk-bridge2.0-0 \
    libdrm2 \
    libxcomposite1 \
    libxdamage1 \
    libxrandr2 \
    libgbm1 \
    libasound2 \
    libpango-1.0-0 \
    libcairo2 \
    libcups2 \
    libxkbcommon0 \
    && rm -rf /var/lib/apt/lists/*

RUN mkdir -p /root/.config/openbox && \
    printf '%s\n' \
      '<?xml version="1.0" encoding="UTF-8"?>' \
      '<openbox_config xmlns="http://openbox.org/3.4/rc">' \
      '  <applications>' \
      '    <application class="*">' \
      '      <decor>no</decor>' \
      '      <maximized>yes</maximized>' \
      '    </application>' \
      '  </applications>' \
      '</openbox_config>' \
      > /root/.config/openbox/rc.xml

ENV DISPLAY=:99
ENV PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --omit=dev

COPY . .

RUN chmod +x start.sh

EXPOSE 3001 6080

CMD ["./start.sh"]
