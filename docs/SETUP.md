# Detailed Setup Guide

## Prerequisites

### System Requirements
- Node.js v18 or higher
- npm v9 or higher
- PostgreSQL 12 or higher
- Git
- At least 2GB free disk space

### Installation on Different OS

#### Windows
```bash
# Install Node.js from https://nodejs.org/
# Install PostgreSQL from https://www.postgresql.org/download/windows/
# Verify installation
node --version
npm --version
psql --version
```

#### macOS
```bash
# Using Homebrew
brew install node postgresql

# Or download from official websites
# Verify installation
node --version
npm --version
psql --version
```

#### Linux (Ubuntu/Debian)
```bash
sudo apt-get update
sudo apt-get install nodejs npm postgresql postgresql-contrib

# Verify installation
node --version
npm --version
psql --version
```

## Step-by-Step Setup

### 1. Clone the Repository

```bash
git clone https://github.com/RustyCuffs/cid-gtf-website.git
cd cid-gtf-website
```

### 2. Install Dependencies

```bash
# Install root dependencies
npm install

# Install backend dependencies
cd backend
npm install
cd ..

# Install frontend dependencies
cd frontend
npm install
cd ..
```

### 3. Database Setup

#### Create PostgreSQL User and Database

```bash
# Start PostgreSQL
# Windows: PostgreSQL should auto-start
# macOS: brew services start postgresql
# Linux: sudo systemctl start postgresql

# Connect to PostgreSQL
psql -U postgres

# In psql prompt:
CREATE USER cid_user WITH PASSWORD 'your-secure-password';
CREATE DATABASE cid_gtf OWNER cid_user;
ALTER USER cid_user CREATEDB;
\q
```

Or use a GUI like pgAdmin:
1. Open pgAdmin
2. Right-click Servers → Create → Server
3. Connection tab: name it "cid-gtf"
4. Hostname: localhost, Port: 5432
5. Username: postgres, Password: your postgres password
6. Save and connect
7. Right-click Databases → Create → Database
8. Name: cid_gtf, Owner: postgres

### 4. Environment Configuration

#### Backend Configuration

```bash
cd backend
cp .env.example .env
```

Edit `backend/.env`:
```env
NODE_ENV=development
PORT=5000
DATABASE_URL=postgresql://cid_user:your-secure-password@localhost:5432/cid_gtf
DB_HOST=localhost
DB_PORT=5432
DB_NAME=cid_gtf
DB_USER=cid_user
DB_PASSWORD=your-secure-password
JWT_SECRET=generate-a-random-string-here-min-32-chars
JWT_EXPIRY=7d
BCRYPT_ROUNDS=10
```

Generate JWT_SECRET:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

#### Frontend Configuration

```bash
cd ../frontend
cp .env.example .env
```

Edit `frontend/.env`:
```env
REACT_APP_API_URL=http://localhost:5000/api
```

### 5. Database Migrations

```bash
cd backend

# Run all migrations
npm run migrate:up

# Verify migrations (optional)
npm run migrate:status
```

### 6. Seed Initial Data

```bash
# Still in backend directory
npm run seed
```

This creates:
- Default admin account (Admin01 / ChangeMe123!)
- Sample organizations
- Sample personnel
- Sample cases

### 7. Start Development Servers

**Terminal 1 - Backend:**
```bash
cd backend
npm run dev
# Output: Server running on http://localhost:5000
```

**Terminal 2 - Frontend:**
```bash
cd frontend
npm start
# Output: Compiled successfully!
# Browser should open http://localhost:3000
```

### 8. Verify Installation

- ✅ Visit http://localhost:3000 - Should see public homepage
- ✅ Visit http://localhost:3000/admin - Should see login page
- ✅ Visit http://localhost:5000/api/docs - Should see API documentation
- ✅ Login with Admin01 / ChangeMe123! - Should enter admin dashboard

## Troubleshooting

### PostgreSQL Connection Error

**Error**: `connect ECONNREFUSED 127.0.0.1:5432`

**Solution**:
```bash
# Check if PostgreSQL is running
# Windows: Check Services (services.msc) for PostgreSQL
# macOS: brew services list
# Linux: sudo systemctl status postgresql

# Start PostgreSQL
# macOS: brew services start postgresql
# Linux: sudo systemctl start postgresql

# Verify connection
psql -U cid_user -d cid_gtf -h localhost
```

### Port Already in Use

**Error**: `EADDRINUSE: address already in use :::5000`

**Solution**:
```bash
# Find process using port 5000
# Windows: netstat -ano | findstr :5000
# macOS/Linux: lsof -i :5000

# Kill process
# Windows: taskkill /PID <PID> /F
# macOS/Linux: kill -9 <PID>

# Or use different port
# Edit backend/.env: PORT=5001
```

### npm install Issues

**Error**: `npm ERR! gyp ERR! build error`

**Solution**:
```bash
# Clear npm cache
npm cache clean --force

# Remove node_modules and package-lock
rm -rf node_modules package-lock.json

# Reinstall
npm install
```

### Migration Failed

**Error**: `Migration failed: relation already exists`

**Solution**:
```bash
# Reset database (careful - deletes all data)
cd backend
npm run migrate:reset

# Then rerun migrations
npm run migrate:up
npm run seed
```

### React App Won't Start

**Error**: `Something is already running on port 3000`

**Solution**:
```bash
# Use different port
PORT=3001 npm start

# Or kill existing process
# Windows: netstat -ano | findstr :3000
# macOS/Linux: lsof -i :3000 | grep node
```

## Common Operations

### Reset Everything

```bash
cd backend
# Reset database
npm run migrate:reset
# Reseed data
npm run seed
```

### View Database

```bash
# Connect to database
psql -U cid_user -d cid_gtf

# List tables
\dt

# Describe table
\d table_name

# Exit
\q
```

### Check Logs

```bash
# Backend logs are printed to terminal
# Frontend logs are in browser console (F12)

# View audit log (via API)
curl http://localhost:5000/api/audit?limit=50
```

## Production Preparation

### Before Deploying

1. **Change Default Credentials**
   ```bash
   # Login to admin panel
   # Change Admin01 password immediately
   ```

2. **Generate Strong JWT Secret**
   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   # Update backend/.env
   ```

3. **Enable HTTPS**
   - Get SSL certificate (Let's Encrypt recommended)
   - Update CORS_ORIGIN in .env

4. **Set NODE_ENV=production**
   - Update backend/.env
   - Update database backups

5. **Configure Proper Database**
   - Use managed database service
   - Set up automated backups
   - Use strong password

6. **Run Security Tests**
   ```bash
   cd backend
   npm run test:security
   ```

## Next Steps

1. Read [API.md](./API.md) for API endpoints
2. Read [DATABASE.md](./DATABASE.md) for database schema
3. Read [PERMISSIONS.md](./PERMISSIONS.md) for role system
4. Explore admin dashboard to create users and cases

## Support

For issues:
1. Check troubleshooting section above
2. Review API logs: `backend/logs/`
3. Check browser console (F12) for frontend errors
4. Review server terminal output
