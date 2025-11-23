# Hotel Management System

A comprehensive, self-hosted hotel management system designed for on-premise deployment at hotels.

## Features

- **Secure & Role-Based**: Multi-level access control (Super Admin, Hotel Manager, Receptionist, Housekeeping, Accountant)
- **Complete Hotel Operations**: Check-in/Check-out, Reservations, Room Management, Housekeeping, Accounting
- **Super Admin Panel**: Isolated system administration interface
- **Audit Logging**: Complete audit trail of all system actions
- **Responsive Design**: Works on desktop, tablet, and mobile devices
- **Offline-First**: Works on LAN without internet dependency
- **Self-Hosted**: Deploy on-premise at your hotel

## Technology Stack

- **Backend**: Node.js + Express.js
- **Frontend**: React + Vite + Tailwind CSS
- **Database**: PostgreSQL
- **Authentication**: JWT tokens
- **Security**: BCrypt password hashing, Helmet.js, Rate limiting

## Project Structure

```
hotel-management-system/
├── backend/                 # Backend API server
│   ├── config/             # Configuration files
│   ├── database/           # Database schema
│   ├── middleware/         # Express middleware
│   ├── routes/             # API routes
│   ├── utils/              # Utility functions
│   └── server.js           # Main server file
├── frontend/               # React frontend application
│   ├── src/
│   │   ├── contexts/       # React contexts
│   │   ├── layouts/        # Layout components
│   │   ├── pages/          # Page components
│   │   └── services/       # API services
│   └── package.json
├── logs/                   # Application logs (created at runtime)
├── uploads/                # File uploads (created at runtime)
└── package.json           # Root package.json
```

## Installation

### Prerequisites

- Node.js 18+ and npm
- Supabase account (free tier available) or PostgreSQL 12+ for local development
- Git

### Setup Steps

1. **Clone or extract the project**
   ```bash
   cd hotel-management-system
   ```

2. **Install dependencies**
   ```bash
   npm run install-all
   ```

3. **Set up Supabase Database**
   
   **Option A: Using Supabase (Recommended)**
   - Create a free account at [supabase.com](https://supabase.com)
   - Create a new project
   - Go to Project Settings → Database
   - Copy the connection string (URI format)
   - Copy `backend/.env.example` to `backend/.env`
   - Paste the connection string as `DATABASE_URL` in `backend/.env`
   
   **Option B: Local PostgreSQL**
   - Install PostgreSQL locally
   - Create a database: `CREATE DATABASE hotel_management;`
   - Copy `backend/.env.example` to `backend/.env`
   - Update database credentials in `backend/.env`

4. **Initialize database**
   - The schema will be automatically created on first server start
   - Or manually run: `psql -U postgres -d your_database -f backend/database/schema.sql`

5. **Start development servers**
   ```bash
   # From root directory
   npm run dev
   ```

   This starts:
   - Backend API on http://localhost:5000
   - Frontend on http://localhost:3000

## Default Credentials

**Super Admin:**
- Email: `admin@hotel.local`
- Password: `ChangeThisPassword123!`

**⚠️ IMPORTANT**: Change the default password immediately after first login!

## Environment Variables

Create `backend/.env` with the following:

**For Supabase (Recommended):**
```env
NODE_ENV=production
PORT=5000
SERVER_URL=http://localhost:5000

# Supabase Connection String
DATABASE_URL=postgresql://postgres:[YOUR-PASSWORD]@[PROJECT-REF].supabase.co:5432/postgres

JWT_SECRET=your_super_secret_jwt_key
JWT_EXPIRES_IN=24h

SESSION_SECRET=your_session_secret
BCRYPT_ROUNDS=12
```

**For Local PostgreSQL:**
```env
NODE_ENV=production
PORT=5000
SERVER_URL=http://localhost:5000

DB_HOST=localhost
DB_PORT=5432
DB_NAME=hotel_management
DB_USER=postgres
DB_PASSWORD=your_password

JWT_SECRET=your_super_secret_jwt_key
JWT_EXPIRES_IN=24h

SESSION_SECRET=your_session_secret
BCRYPT_ROUNDS=12
```

## Deployment

### Docker Deployment (Recommended)

1. **Build and run with Docker Compose**
   ```bash
   docker-compose up -d
   ```

### Manual Deployment

1. **Build frontend**
   ```bash
   cd frontend
   npm run build
   ```

2. **Start backend**
   ```bash
   cd backend
   npm start
   ```

3. **Serve frontend** (use nginx, Apache, or serve static files)

### Production Checklist

- [ ] Change all default passwords
- [ ] Update JWT_SECRET and SESSION_SECRET
- [ ] Configure HTTPS/SSL
- [ ] Set up database backups
- [ ] Configure firewall rules
- [ ] Set up log rotation
- [ ] Configure email/SMS notifications (optional)

## System Modules

### 1. Authentication & Security
- Secure login with password hashing
- JWT token authentication
- Role-based access control
- Session timeout
- Audit logging

### 2. Super Admin Panel
- System health monitoring
- User management
- Hotel branch management
- System settings
- Audit log viewer
- Database backup tools

### 3. Reception/Front Desk
- Guest check-in/check-out
- Reservation management
- Room availability
- Guest information management
- Payment processing

### 4. Housekeeping
- Room status management
- Task assignment
- Cleaning schedule
- Maintenance tracking

### 5. Accounting & Payments
- Payment recording
- Daily sales reports
- Financial transactions
- Export to CSV/Excel

### 6. Reports & Analytics
- Occupancy reports
- Revenue reports
- Room performance
- Guest history

## API Documentation

The API follows RESTful conventions:

- `POST /api/auth/login` - User login
- `GET /api/auth/me` - Get current user
- `GET /api/reception/rooms` - Get rooms
- `POST /api/reception/check-in` - Check-in guest
- `POST /api/reception/check-out/:id` - Check-out guest
- `GET /api/reports/occupancy` - Occupancy report
- `GET /api/reports/revenue` - Revenue report

See individual route files in `backend/routes/` for complete API documentation.

## Backup & Restore

### Database Backup

**For Supabase:**
- Use Supabase Dashboard → Database → Backups (automatic backups available)
- Or use pg_dump with connection string:
```bash
pg_dump "postgresql://postgres:[PASSWORD]@[PROJECT-REF].supabase.co:5432/postgres" > backup.sql
```

**For Local PostgreSQL:**
```bash
pg_dump -U postgres hotel_management > backup.sql
```

### Database Restore
```bash
psql "postgresql://postgres:[PASSWORD]@[PROJECT-REF].supabase.co:5432/postgres" < backup.sql
```

### Automated Backups
- Supabase provides automatic daily backups on paid plans
- For local: Set up a cron job to run daily backups

## Troubleshooting

### Database Connection Issues
- Verify PostgreSQL is running
- Check database credentials in `.env`
- Ensure database exists

### Port Already in Use
- Change PORT in `backend/.env`
- Update frontend proxy in `frontend/vite.config.js`

### Build Errors
- Clear node_modules and reinstall: `rm -rf node_modules && npm install`
- Check Node.js version (requires 18+)

## Support

For issues and questions, check:
- System logs in `logs/` directory
- Database logs
- Browser console for frontend errors

## License

MIT License - See LICENSE file for details

## Security Notes

- Always use HTTPS in production
- Regularly update dependencies
- Keep database backups secure
- Rotate JWT secrets periodically
- Monitor audit logs for suspicious activity

