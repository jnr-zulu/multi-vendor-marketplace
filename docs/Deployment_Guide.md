# Deployment Guide

## Multi-Vendor Marketplace Platform

This guide provides comprehensive instructions for deploying the Multi-Vendor Marketplace application to production environments.

---

## Table of Contents

1. [Prerequisites](#prerequisites)
2. [Environment Setup](#environment-setup)
3. [Database Configuration](#database-configuration)
4. [Application Deployment](#application-deployment)
5. [Platform-Specific Deployment](#platform-specific-deployment)
6. [Post-Deployment Steps](#post-deployment-steps)
7. [Monitoring and Maintenance](#monitoring-and-maintenance)
8. [Troubleshooting](#troubleshooting)

---

## Prerequisites

### System Requirements

**Server Requirements:**
- Node.js v18.x or higher
- npm v9.x or higher
- SQL Server 2019 or higher / MySQL Workbench 8.0+
- Minimum 4GB RAM (8GB recommended)
- Minimum 20GB disk space
- Ubuntu 20.04 LTS or Windows Server 2019+

**Development Tools:**
- Git
- SQL Server Management Studio (SSMS) or MySQL Workbench
- PM2 (for process management)
- Nginx or Apache (for reverse proxy)

### Required Accounts

- Cloud hosting provider account (AWS, Azure, DigitalOcean, etc.)
- Domain name and DNS access
- SSL certificate (Let's Encrypt recommended)
- Email service provider (SendGrid, Mailgun, etc.)
- Payment gateway accounts (Stripe, PayPal)
- Cloud storage service (AWS S3, Cloudinary)

---

## Environment Setup

### 1. Clone Repository

```bash
# Clone the repository
git clone https://github.com/yourusername/multi-vendor-marketplace.git
cd multi-vendor-marketplace

# Checkout production branch
git checkout main
```

### 2. Install Dependencies

```bash
# Install server dependencies
npm install

# Install client dependencies
cd client
npm install
cd ..
```

### 3. Environment Variables

Create a `.env` file in the root directory:

```bash
# Copy example environment file
cp .env.example .env
```

Edit `.env` with production values:

```env
# Application
NODE_ENV=production
PORT=5000
APP_NAME=Multi-Vendor Marketplace
APP_URL=https://yourdomain.com

# Database Configuration (SQL Server)
DB_TYPE=mssql
DB_HOST=your-sql-server.database.windows.net
DB_PORT=1433
DB_NAME=marketplace_db
DB_USER=your_db_username
DB_PASSWORD=your_secure_password
DB_ENCRYPT=true
DB_TRUST_SERVER_CERTIFICATE=false

# OR Database Configuration (MySQL)
# DB_TYPE=mysql
# DB_HOST=localhost
# DB_PORT=3306
# DB_NAME=marketplace_db
# DB_USER=your_db_username
# DB_PASSWORD=your_secure_password

# JWT Configuration
JWT_SECRET=your_super_secret_jwt_key_min_32_characters
JWT_EXPIRE=7d
JWT_COOKIE_EXPIRE=7

# Email Configuration
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASSWORD=your_app_password
FROM_EMAIL=noreply@yourdomain.com
FROM_NAME=Multi-Vendor Marketplace

# Cloud Storage (AWS S3)
AWS_ACCESS_KEY_ID=your_aws_access_key
AWS_SECRET_ACCESS_KEY=your_aws_secret_key
AWS_REGION=us-east-1
AWS_BUCKET_NAME=marketplace-uploads

# OR Cloud Storage (Cloudinary)
# CLOUDINARY_CLOUD_NAME=your_cloud_name
# CLOUDINARY_API_KEY=your_api_key
# CLOUDINARY_API_SECRET=your_api_secret

# Payment Gateways
STRIPE_SECRET_KEY=sk_live_your_stripe_secret_key
STRIPE_PUBLISHABLE_KEY=pk_live_your_stripe_publishable_key
STRIPE_WEBHOOK_SECRET=whsec_your_webhook_secret

PAYPAL_CLIENT_ID=your_paypal_client_id
PAYPAL_CLIENT_SECRET=your_paypal_client_secret
PAYPAL_MODE=live

# Session
SESSION_SECRET=your_session_secret_min_32_characters

# Redis (for caching and sessions)
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=your_redis_password

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100

# Logging
LOG_LEVEL=info
LOG_FILE=./logs/app.log

# Security
CORS_ORIGIN=https://yourdomain.com
ALLOWED_ORIGINS=https://yourdomain.com,https://www.yourdomain.com

# Admin Configuration
ADMIN_EMAIL=admin@yourdomain.com
ADMIN_PASSWORD=secure_admin_password_change_me

# Google Analytics (optional)
GA_TRACKING_ID=UA-XXXXXXXXX-X

# Sentry Error Tracking (optional)
SENTRY_DSN=https://your-sentry-dsn
```

---

## Database Configuration

### SQL Server Setup

#### 1. Create Database

Using SQL Server Management Studio (SSMS):

```sql
-- Connect to SQL Server instance
-- Create new database
CREATE DATABASE marketplace_db;
GO

USE marketplace_db;
GO
```

#### 2. Create Database User

```sql
-- Create login
CREATE LOGIN marketplace_user WITH PASSWORD = 'Your_Secure_Password_123!';
GO

-- Create user for the database
USE marketplace_db;
GO
CREATE USER marketplace_user FOR LOGIN marketplace_user;
GO

-- Grant permissions
ALTER ROLE db_owner ADD MEMBER marketplace_user;
GO
```

#### 3. Configure Firewall Rules (Azure SQL)

If using Azure SQL Database:

```bash
# Add your server IP to firewall rules
az sql server firewall-rule create \
  --resource-group your-resource-group \
  --server your-server-name \
  --name AllowMyIP \
  --start-ip-address YOUR_IP \
  --end-ip-address YOUR_IP
```

#### 4. Connection String

Update `.env` with SQL Server connection:

```env
DB_TYPE=mssql
DB_HOST=your-server.database.windows.net
DB_PORT=1433
DB_NAME=marketplace_db
DB_USER=marketplace_user
DB_PASSWORD=Your_Secure_Password_123!
DB_ENCRYPT=true
```

### MySQL Workbench Setup

#### 1. Create Database

Using MySQL Workbench:

```sql
-- Create database
CREATE DATABASE marketplace_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Use the database
USE marketplace_db;
```

#### 2. Create Database User

```sql
-- Create user
CREATE USER 'marketplace_user'@'%' IDENTIFIED BY 'Your_Secure_Password_123!';

-- Grant privileges
GRANT ALL PRIVILEGES ON marketplace_db.* TO 'marketplace_user'@'%';

-- For production, use specific permissions:
-- GRANT SELECT, INSERT, UPDATE, DELETE, CREATE, INDEX, ALTER ON marketplace_db.* TO 'marketplace_user'@'%';

-- Apply changes
FLUSH PRIVILEGES;
```

#### 3. Configure MySQL for Remote Access

Edit MySQL configuration file (`/etc/mysql/mysql.conf.d/mysqld.cnf`):

```ini
[mysqld]
bind-address = 0.0.0.0
max_connections = 500
```

Restart MySQL:

```bash
sudo systemctl restart mysql
```

#### 4. Connection String

Update `.env` with MySQL connection:

```env
DB_TYPE=mysql
DB_HOST=localhost
DB_PORT=3306
DB_NAME=marketplace_db
DB_USER=marketplace_user
DB_PASSWORD=Your_Secure_Password_123!
```

### Run Database Migrations

```bash
# Run migrations to create tables
npm run migrate

# Seed initial data (optional)
npm run seed

# Or combined command
npm run db:setup
```

### Verify Database Connection

```bash
# Test database connection
npm run db:test
```

---

## Application Deployment

### 1. Build Frontend

```bash
# Navigate to client directory
cd client

# Build production bundle
npm run build

# This creates optimized static files in client/build
cd ..
```

### 2. Configure Static File Serving

The Express server should serve the built React files:

```javascript
// In server.js
if (process.env.NODE_ENV === 'production') {
  app.use(express.static('client/build'));
  
  app.get('*', (req, res) => {
    res.sendFile(path.resolve(__dirname, 'client', 'build', 'index.html'));
  });
}
```

### 3. Setup Process Manager (PM2)

Install PM2 globally:

```bash
npm install -g pm2
```

Create PM2 ecosystem file (`ecosystem.config.js`):

```javascript
module.exports = {
  apps: [{
    name: 'marketplace',
    script: './server.js',
    instances: 'max',
    exec_mode: 'cluster',
    env: {
      NODE_ENV: 'production',
      PORT: 5000
    },
    error_file: './logs/pm2-error.log',
    out_file: './logs/pm2-out.log',
    log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
    merge_logs: true,
    autorestart: true,
    watch: false,
    max_memory_restart: '1G'
  }]
};
```

Start application with PM2:

```bash
# Start application
pm2 start ecosystem.config.js

# Save PM2 process list
pm2 save

# Setup PM2 to start on system boot
pm2 startup
```

### 4. Setup Nginx Reverse Proxy

Install Nginx:

```bash
sudo apt update
sudo apt install nginx
```

Create Nginx configuration (`/etc/nginx/sites-available/marketplace`):

```nginx
upstream marketplace_backend {
    server 127.0.0.1:5000;
}

server {
    listen 80;
    server_name yourdomain.com www.yourdomain.com;
    
    # Redirect HTTP to HTTPS
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name yourdomain.com www.yourdomain.com;
    
    # SSL Configuration
    ssl_certificate /etc/letsencrypt/live/yourdomain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/yourdomain.com/privkey.pem;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers HIGH:!aNULL:!MD5;
    ssl_prefer_server_ciphers on;
    
    # Security Headers
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-XSS-Protection "1; mode=block" always;
    
    # Root directory for static files
    root /var/www/marketplace/client/build;
    index index.html;
    
    # Client upload size limit
    client_max_body_size 10M;
    
    # API routes
    location /api {
        proxy_pass http://marketplace_backend;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
        proxy_connect_timeout 60s;
        proxy_send_timeout 60s;
        proxy_read_timeout 60s;
    }
    
    # Socket.io connections (if using)
    location /socket.io {
        proxy_pass http://marketplace_backend;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }
    
    # Static files
    location / {
        try_files $uri $uri/ /index.html;
    }
    
    # Cache static assets
    location ~* \.(jpg|jpeg|png|gif|ico|css|js|svg|woff|woff2|ttf|eot)$ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
    
    # Gzip compression
    gzip on;
    gzip_vary on;
    gzip_min_length 1000;
    gzip_types text/plain text/css application/json application/javascript text/xml application/xml application/xml+rss text/javascript;
}
```

Enable site and restart Nginx:

```bash
# Create symbolic link
sudo ln -s /etc/nginx/sites-available/marketplace /etc/nginx/sites-enabled/

# Test configuration
sudo nginx -t

# Restart Nginx
sudo systemctl restart nginx
```

### 5. SSL Certificate (Let's Encrypt)

Install Certbot:

```bash
sudo apt install certbot python3-certbot-nginx
```

Obtain SSL certificate:

```bash
# Get certificate and auto-configure Nginx
sudo certbot --nginx -d yourdomain.com -d www.yourdomain.com

# Test auto-renewal
sudo certbot renew --dry-run
```

---

## Platform-Specific Deployment

### Deploy to Render

#### 1. Create `render.yaml`

```yaml
services:
  - type: web
    name: marketplace-api
    env: node
    buildCommand: npm install
    startCommand: npm start
    envVars:
      - key: NODE_ENV
        value: production
      - key: DATABASE_URL
        fromDatabase:
          name: marketplace-db
          property: connectionString
      - key: JWT_SECRET
        generateValue: true
      - key: SESSION_SECRET
        generateValue: true
    
  - type: web
    name: marketplace-frontend
    env: static
    buildCommand: cd client && npm install && npm run build
    staticPublishPath: ./client/build
    routes:
      - type: rewrite
        source: /*
        destination: /index.html

databases:
  - name: marketplace-db
    databaseName: marketplace_db
    user: marketplace_user
```

#### 2. Deploy

```bash
# Connect your GitHub repository to Render
# Render will automatically deploy on push to main branch
```

### Deploy to Heroku

#### 1. Install Heroku CLI

```bash
# Install Heroku CLI
npm install -g heroku

# Login to Heroku
heroku login
```

#### 2. Create Heroku App

```bash
# Create new app
heroku create your-marketplace-app

# Add database addon (PostgreSQL for Heroku, or use external SQL Server)
heroku addons:create heroku-postgresql:hobby-dev

# Set environment variables
heroku config:set NODE_ENV=production
heroku config:set JWT_SECRET=your_jwt_secret
heroku config:set SESSION_SECRET=your_session_secret
# ... add all other environment variables
```

#### 3. Create Procfile

```
web: node server.js
```

#### 4. Deploy

```bash
# Push to Heroku
git push heroku main

# Run migrations
heroku run npm run migrate

# Open app
heroku open
```

### Deploy to AWS EC2

#### 1. Launch EC2 Instance

- Choose Ubuntu Server 20.04 LTS
- Instance type: t2.medium or larger
- Configure security group:
  - SSH (22) - Your IP
  - HTTP (80) - Anywhere
  - HTTPS (443) - Anywhere
  - Custom TCP (5000) - Anywhere (or restrict to load balancer)

#### 2. Connect to Instance

```bash
ssh -i your-key.pem ubuntu@your-ec2-ip
```

#### 3. Install Dependencies

```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install Node.js
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs

# Install Git
sudo apt install -y git

# Install Nginx
sudo apt install -y nginx

# Install PM2
sudo npm install -g pm2
```

#### 4. Clone and Setup Application

```bash
# Clone repository
git clone https://github.com/yourusername/multi-vendor-marketplace.git
cd multi-vendor-marketplace

# Install dependencies
npm install
cd client && npm install && npm run build && cd ..

# Setup environment variables
nano .env
# (paste your production environment variables)

# Start with PM2
pm2 start ecosystem.config.js
pm2 save
pm2 startup
```

#### 5. Configure Nginx

Follow the Nginx configuration steps mentioned earlier in this guide.

### Deploy to DigitalOcean

#### 1. Create Droplet

- Choose Ubuntu 20.04
- Select plan (Basic $12/month or higher recommended)
- Choose datacenter region
- Add SSH key
- Create droplet

#### 2. Follow AWS EC2 Steps 2-5

The deployment process is identical to AWS EC2 after the droplet is created.

### Deploy to Azure App Service

#### 1. Create App Service

```bash
# Install Azure CLI
curl -sL https://aka.ms/InstallAzureCLIDeb | sudo bash

# Login
az login

# Create resource group
az group create --name marketplace-rg --location eastus

# Create App Service plan
az appservice plan create --name marketplace-plan --resource-group marketplace-rg --sku B2 --is-linux

# Create web app
az webapp create --resource-group marketplace-rg --plan marketplace-plan --name your-marketplace-app --runtime "NODE|18-lts"
```

#### 2. Configure App Service

```bash
# Set environment variables
az webapp config appsettings set --resource-group marketplace-rg --name your-marketplace-app --settings NODE_ENV=production JWT_SECRET=your_secret

# Configure deployment
az webapp deployment source config --name your-marketplace-app --resource-group marketplace-rg --repo-url https://github.com/yourusername/multi-vendor-marketplace.git --branch main --manual-integration
```

#### 3. Create Azure SQL Database

```bash
# Create SQL server
az sql server create --name marketplace-sql-server --resource-group marketplace-rg --location eastus --admin-user sqladmin --admin-password Your_Secure_Password_123!

# Create database
az sql db create --resource-group marketplace-rg --server marketplace-sql-server --name marketplace_db --service-objective S0

# Configure firewall
az sql server firewall-rule create --resource-group marketplace-rg --server marketplace-sql-server --name AllowAzureServices --start-ip-address 0.0.0.0 --end-ip-address 0.0.0.0
```

---

## Post-Deployment Steps

### 1. Verify Deployment

```bash
# Check application status
pm2 status

# Check application logs
pm2 logs marketplace

# Check Nginx status
sudo systemctl status nginx

# Test application endpoints
curl https://yourdomain.com/api/health
```

### 2. Create Admin User

```bash
# Run admin creation script
npm run create-admin

# Or manually via API
curl -X POST https://yourdomain.com/api/auth/register-admin \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Admin User",
    "email": "admin@yourdomain.com",
    "password": "secure_password",
    "adminSecret": "your_admin_secret_from_env"
  }'
```

### 3. Configure Email Templates

```bash
# Test email configuration
npm run test-email

# Verify emails are being sent
# Check logs for email delivery status
```

### 4. Setup Monitoring

#### Application Monitoring (PM2)

```bash
# Install PM2 monitoring
pm2 install pm2-logrotate

# Configure log rotation
pm2 set pm2-logrotate:max_size 10M
pm2 set pm2-logrotate:retain 7
```

#### Error Tracking (Sentry)

```bash
# Install Sentry
npm install @sentry/node @sentry/tracing

# Configure in server.js
const Sentry = require("@sentry/node");
Sentry.init({
  dsn: process.env.SENTRY_DSN,
  environment: process.env.NODE_ENV,
  tracesSampleRate: 1.0,
});
```

#### Uptime Monitoring

Setup monitoring with services like:
- UptimeRobot (free tier available)
- Pingdom
- StatusCake

Monitor endpoints:
- `https://yourdomain.com`
- `https://yourdomain.com/api/health`

### 5. Setup Backups

#### Database Backups (SQL Server)

```sql
-- Create backup job
BACKUP DATABASE marketplace_db
TO DISK = 'C:\Backups\marketplace_db_backup.bak'
WITH FORMAT, INIT, COMPRESSION;
```

For automated backups, create a SQL Server Agent job or use Azure SQL automated backups.

#### Database Backups (MySQL)

```bash
# Create backup script
cat > /home/ubuntu/backup-db.sh << 'EOF'
#!/bin/bash
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
BACKUP_DIR="/home/ubuntu/backups"
mkdir -p $BACKUP_DIR

mysqldump -u marketplace_user -p'Your_Secure_Password_123!' marketplace_db > $BACKUP_DIR/marketplace_db_$TIMESTAMP.sql

# Keep only last 7 days of backups
find $BACKUP_DIR -name "marketplace_db_*.sql" -mtime +7 -delete

# Upload to cloud storage (optional)
# aws s3 cp $BACKUP_DIR/marketplace_db_$TIMESTAMP.sql s3://your-bucket/backups/
EOF

# Make script executable
chmod +x /home/ubuntu/backup-db.sh

# Setup cron job for daily backups at 2 AM
crontab -e
# Add line:
# 0 2 * * * /home/ubuntu/backup-db.sh
```

#### Application Backups

```bash
# Backup uploaded files (if stored locally)
tar -czf /home/ubuntu/backups/uploads_$(date +%Y%m%d).tar.gz /var/www/marketplace/uploads

# Backup application code
tar -czf /home/ubuntu/backups/app_$(date +%Y%m%d).tar.gz /var/www/marketplace
```

### 6. Setup CDN (Optional but Recommended)

Use Cloudflare, AWS CloudFront, or similar:

1. Add your domain to CDN
2. Update DNS records
3. Configure caching rules
4. Enable DDoS protection
5. Setup SSL/TLS

### 7. Performance Optimization

```bash
# Enable Redis caching
npm install redis

# Configure Redis in .env
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=your_redis_password

# Implement caching in application
const redis = require('redis');
const client = redis.createClient({
  host: process.env.REDIS_HOST,
  port: process.env.REDIS_PORT,
  password: process.env.REDIS_PASSWORD
});
```

---

## Monitoring and Maintenance

### Server Monitoring

#### System Resources

```bash
# Monitor system resources
htop

# Check disk usage
df -h

# Check memory usage
free -h

# Monitor network
netstat -tuln
```

#### Application Logs

```bash
# View PM2 logs
pm2 logs marketplace

# View Nginx access logs
sudo tail -f /var/log/nginx/access.log

# View Nginx error logs
sudo tail -f /var/log/nginx/error.log

# View application logs
tail -f logs/app.log
```

### Database Monitoring

#### SQL Server

```sql
-- Check database size
SELECT 
    DB_NAME() AS DatabaseName,
    SUM(size * 8 / 1024) AS SizeMB
FROM sys.master_files
WHERE database_id = DB_ID()
GROUP BY database_id;

-- Check active connections
SELECT 
    DB_NAME(dbid) as Database_Name,
    COUNT(dbid) as Connection_Count
FROM sys.sysprocesses
WHERE dbid > 0
GROUP BY dbid;

-- Monitor slow queries
SELECT TOP 10
    qs.total_elapsed_time / qs.execution_count AS avg_elapsed_time,
    qs.execution_count,
    SUBSTRING(qt.text, (qs.statement_start_offset/2)+1,
        ((CASE qs.statement_end_offset
            WHEN -1 THEN DATALENGTH(qt.text)
            ELSE qs.statement_end_offset
        END - qs.statement_start_offset)/2) + 1) AS query_text
FROM sys.dm_exec_query_stats qs
CROSS APPLY sys.dm_exec_sql_text(qs.sql_handle) qt
ORDER BY avg_elapsed_time DESC;
```

#### MySQL

```sql
-- Check database size
SELECT 
    table_schema AS 'Database',
    ROUND(SUM(data_length + index_length) / 1024 / 1024, 2) AS 'Size (MB)'
FROM information_schema.tables
WHERE table_schema = 'marketplace_db'
GROUP BY table_schema;

-- Check active connections
SHOW PROCESSLIST;

-- Monitor slow queries (enable slow query log)
SET GLOBAL slow_query_log = 'ON';
SET GLOBAL long_query_time = 2;
SET GLOBAL slow_query_log_file = '/var/log/mysql/slow-query.log';
```

### Regular Maintenance Tasks

#### Weekly Tasks

- Review error logs
- Check disk space
- Monitor database performance
- Review user reports
- Check payment gateway transactions

#### Monthly Tasks

- Update dependencies (security patches)
- Review and optimize database indexes
- Analyze application performance
- Review and rotate logs
- Update documentation

#### Quarterly Tasks

- Security audit
- Performance testing
- Database maintenance and optimization
- Review and update SSL certificates
- Disaster recovery drill

### Scaling Considerations

#### Horizontal Scaling

When traffic increases:

1. **Load Balancer Setup:**
```bash
# Nginx load balancer configuration
upstream marketplace_cluster {
    least_conn;
    server 10.0.1.1:5000;
    server 10.0.1.2:5000;
    server 10.0.1.3:5000;
}
```

2. **Database Replication:**
- Setup read replicas for SQL Server/MySQL
- Route read queries to replicas
- Keep write queries to primary

3. **Session Management:**
- Use Redis for session storage
- Enable sticky sessions on load balancer

#### Vertical Scaling

- Upgrade server instances
- Increase database resources
- Add more CPU/RAM as needed

---

## Troubleshooting

### Common Issues

#### Application Won't Start

**Symptoms:**
- PM2 shows app as errored
- Port already in use

**Solutions:**
```bash
# Check if port is in use
sudo lsof -i :5000

# Kill process using port
sudo kill -9 <PID>

# Restart application
pm2 restart marketplace

# Check for syntax errors
npm run lint
```

#### Database Connection Failed

**Symptoms:**
- "Unable to connect to database" error
- Connection timeout

**Solutions:**
```bash
# Test database connection
npm run db:test

# Check database status
# For SQL Server:
# Open SSMS and verify server is running

# For MySQL:
sudo systemctl status mysql

# Check firewall rules
sudo ufw status

# Verify credentials in .env
cat .env | grep DB_

# Test connection string
node -e "const { Sequelize } = require('sequelize'); const sequelize = new Sequelize(process.env.DATABASE_URL); sequelize.authenticate().then(() => console.log('Connected!')).catch(err => console.error(err));"
```

#### High Memory Usage

**Symptoms:**
- PM2 shows high memory consumption
- Application slow or unresponsive

**Solutions:**
```bash
# Check memory usage
pm2 monit

# Restart application
pm2 restart marketplace

# Enable memory limit in PM2
pm2 start ecosystem.config.js --max-memory-restart 1G

# Check for memory leaks
node --inspect server.js

# Optimize database queries
# Review N+1 query problems
# Add indexes where needed
```

#### SSL Certificate Issues

**Symptoms:**
- Browser shows "Not Secure"
- Certificate expired warning

**Solutions:**
```bash
# Check certificate expiration
sudo certbot certificates

# Renew certificate
sudo certbot renew

# Force renewal if needed
sudo certbot renew --force-renewal

# Restart Nginx
sudo systemctl restart nginx
```

#### File Upload Failures

**Symptoms:**
- 413 Request Entity Too Large
- Upload timeout

**Solutions:**
```nginx
# Update Nginx configuration
client_max_body_size 10M;
client_body_timeout 60s;

# Restart Nginx
sudo systemctl restart nginx
```

```javascript
// Update Express configuration
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
```

#### Payment Gateway Errors

**Symptoms:**
- Payment processing failures
- Webhook not receiving data

**Solutions:**
```bash
# Verify webhook URL is accessible
curl -X POST https://yourdomain.com/api/payments/stripe/webhook

# Check webhook signatures
# Review Stripe/PayPal dashboard for failed webhooks

# Test in sandbox mode first
# Verify API keys are correct (live vs test)

# Check logs for detailed error messages
pm2 logs marketplace | grep payment
```

### Performance Issues

#### Slow Database Queries

```sql
-- SQL Server: Add indexes
CREATE NONCLUSTERED INDEX IX_Products_CategoryId ON Products(category_id);
CREATE NONCLUSTERED INDEX IX_Orders_UserId ON Orders(user_id);

-- MySQL: Add indexes
CREATE INDEX idx_products_category ON products(category_id);
CREATE INDEX idx_orders_user ON orders(user_id);

-- Analyze query execution plans
EXPLAIN SELECT * FROM products WHERE category_id = 1;
```

#### High CPU Usage

```bash
# Identify resource-intensive processes
top

# Check PM2 cluster mode is enabled
pm2 delete marketplace
pm2 start ecosystem.config.js

# Enable caching
# Implement Redis caching for frequent queries
# Add CDN for static assets
```

### Security Issues

#### Suspicious Activity Detected

1. Review access logs:
```bash
sudo grep "POST /api/auth" /var/log/nginx/access.log | grep "401"
```

2. Block suspicious IPs:
```bash
# Add to Nginx config
deny 192.168.1.100;

# Or use fail2ban
sudo apt install fail2ban
```

3. Review user accounts for unauthorized access

4. Check for SQL injection attempts in logs

5. Rotate secrets and keys if compromised

---

## Rollback Procedures

### Application Rollback

```bash
# List PM2 processes
pm2 list

# Stop current version
pm2 stop marketplace

# Checkout previous version
cd /var/www/marketplace
git log --oneline
git checkout <previous-commit-hash>

# Reinstall dependencies
npm install
cd client && npm install && npm run build && cd ..

# Restart application
pm2 restart marketplace

# Verify rollback
curl https://yourdomain.com/api/health
```

### Database Rollback

```bash
# SQL Server: Restore from backup
sqlcmd -S your-server -U sa -P password -Q "RESTORE DATABASE marketplace_db FROM DISK = 'C:\Backups\marketplace_db_backup.bak' WITH REPLACE"

# MySQL: Restore from backup
mysql -u marketplace_user -p marketplace_db < /home/ubuntu/backups/marketplace_db_20241107.sql
```

---

## Support and Resources

### Getting Help

**Documentation:**
- [Node.js Documentation](https://nodejs.org/docs)
- [React Documentation](https://react.dev)
- [SQL Server Documentation](https://docs.microsoft.com/sql)
- [MySQL Documentation](https://dev.mysql.com/doc)

**Community:**
- GitHub Issues: Report bugs and request features
- Discord/Slack: Join community for support
- Stack Overflow: Search for solutions

**Professional Support:**
- Email: support@yourcompany.com
- Phone: +1-XXX-XXX-XXXX
- Priority support available for enterprise customers

---

## Changelog

### Version 1.0.0 (Initial Release)
- Production deployment guide
- SQL Server and MySQL configuration
- Multi-platform deployment instructions
- Monitoring and maintenance procedures
- Troubleshooting guide

---

## License

This deployment guide is part of the Multi-Vendor Marketplace project.
See LICENSE file for details.

---

**Last Updated:** November 7, 2025
**Document Version:** 1.0.0
**Maintained By:** Development Team