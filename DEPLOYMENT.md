# Deployment Guide

## Quick Start (Docker)

1. **Clone/Extract the project**
   ```bash
   cd hotel-management-system
   ```

2. **Create environment file**
   ```bash
   cp backend/.env.example backend/.env
   # Edit backend/.env with your settings
   ```

3. **Start with Docker Compose**
   ```bash
   docker-compose up -d
   ```

4. **Access the application**
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:5000
   - Default login: admin@hotel.local / ChangeThisPassword123!

## Manual Deployment

### Step 1: Server Requirements

- Ubuntu 20.04+ / CentOS 8+ / Debian 11+
- Node.js 18+
- PostgreSQL 12+
- Nginx (for production frontend serving)
- 2GB+ RAM
- 20GB+ disk space

### Step 2: Install Dependencies

```bash
# Install Node.js
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# Install PostgreSQL
sudo apt-get install postgresql postgresql-contrib

# Install Nginx
sudo apt-get install nginx
```

### Step 3: Database Setup

```bash
# Create database user
sudo -u postgres psql
CREATE USER hotel_user WITH PASSWORD 'your_secure_password';
CREATE DATABASE hotel_management OWNER hotel_user;
\q
```

### Step 4: Application Setup

```bash
# Navigate to project directory
cd /opt/hotel-management-system

# Install dependencies
npm run install-all

# Configure environment
cp backend/.env.example backend/.env
nano backend/.env  # Edit with your settings
```

### Step 5: Initialize Database

```bash
cd backend
npm run migrate
# Or manually:
psql -U hotel_user -d hotel_management -f database/schema.sql
```

### Step 6: Build Frontend

```bash
cd frontend
npm run build
```

### Step 7: Configure Nginx

Create `/etc/nginx/sites-available/hotel-management`:

```nginx
server {
    listen 80;
    server_name your-domain.com;

    # Frontend
    location / {
        root /opt/hotel-management-system/frontend/dist;
        try_files $uri $uri/ /index.html;
    }

    # API proxy
    location /api {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_cache_bypass $http_upgrade;
    }
}
```

Enable site:
```bash
sudo ln -s /etc/nginx/sites-available/hotel-management /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

### Step 8: Create Systemd Service

Create `/etc/systemd/system/hotel-management.service`:

```ini
[Unit]
Description=Hotel Management System Backend
After=network.target postgresql.service

[Service]
Type=simple
User=www-data
WorkingDirectory=/opt/hotel-management-system/backend
Environment=NODE_ENV=production
ExecStart=/usr/bin/node server.js
Restart=always
RestartSec=10

[Install]
WantedBy=multi-user.target
```

Start service:
```bash
sudo systemctl daemon-reload
sudo systemctl enable hotel-management
sudo systemctl start hotel-management
```

### Step 9: Setup SSL (Optional but Recommended)

```bash
sudo apt-get install certbot python3-certbot-nginx
sudo certbot --nginx -d your-domain.com
```

## Backup Strategy

### Automated Database Backup

Create `/usr/local/bin/backup-hotel-db.sh`:

```bash
#!/bin/bash
BACKUP_DIR="/backups/hotel-management"
DATE=$(date +%Y%m%d_%H%M%S)
mkdir -p $BACKUP_DIR
pg_dump -U hotel_user hotel_management > $BACKUP_DIR/backup_$DATE.sql
# Keep only last 30 days
find $BACKUP_DIR -name "backup_*.sql" -mtime +30 -delete
```

Make executable and add to crontab:
```bash
chmod +x /usr/local/bin/backup-hotel-db.sh
crontab -e
# Add: 0 2 * * * /usr/local/bin/backup-hotel-db.sh
```

## Monitoring

### Check Application Status

```bash
# Backend service
sudo systemctl status hotel-management

# Database
sudo systemctl status postgresql

# Nginx
sudo systemctl status nginx

# View logs
sudo journalctl -u hotel-management -f
tail -f /opt/hotel-management-system/logs/combined.log
```

## Troubleshooting

### Backend won't start
- Check database connection in `.env`
- Verify PostgreSQL is running
- Check logs: `sudo journalctl -u hotel-management`

### Frontend shows 404
- Verify frontend build completed
- Check Nginx configuration
- Ensure files in `/opt/hotel-management-system/frontend/dist`

### Database connection errors
- Verify PostgreSQL is running: `sudo systemctl status postgresql`
- Check credentials in `.env`
- Test connection: `psql -U hotel_user -d hotel_management`

## Security Checklist

- [ ] Changed default passwords
- [ ] Updated JWT_SECRET and SESSION_SECRET
- [ ] Configured firewall (allow only 80, 443, 22)
- [ ] Set up SSL/HTTPS
- [ ] Configured database backups
- [ ] Limited database user permissions
- [ ] Set up log rotation
- [ ] Configured fail2ban (optional)
- [ ] Regular security updates

## Maintenance

### Update Application

```bash
cd /opt/hotel-management-system
git pull  # or extract new version
npm run install-all
cd frontend && npm run build
sudo systemctl restart hotel-management
```

### Database Migrations

```bash
cd /opt/hotel-management-system/backend
npm run migrate
```

## Support

For deployment issues:
1. Check application logs
2. Check database logs
3. Verify all services are running
4. Review firewall rules

