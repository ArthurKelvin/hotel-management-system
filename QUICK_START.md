# Quick Start Guide - Supabase Setup

Get your Hotel Management System running in 5 minutes with Supabase!

## Prerequisites

- Node.js 18+ installed
- A Supabase account (free at [supabase.com](https://supabase.com))

## Step 1: Create Supabase Project (2 minutes)

1. Go to [supabase.com](https://supabase.com) and sign up/login
2. Click **"New Project"**
3. Fill in:
   - **Name**: `hotel-management`
   - **Database Password**: (create a strong password - save it!)
   - **Region**: Choose closest to you
4. Click **"Create new project"**
5. Wait 2-3 minutes for provisioning

## Step 2: Get Connection String (1 minute)

1. In your Supabase project, go to **Settings** → **Database**
2. Scroll to **"Connection string"**
3. Click the **"URI"** tab
4. Copy the connection string (looks like):
   ```
   postgresql://postgres:[YOUR-PASSWORD]@db.xxxxx.supabase.co:5432/postgres
   ```
5. Replace `[YOUR-PASSWORD]` with the password you created

## Step 3: Configure Backend (1 minute)

1. Create `backend/.env` file:
   ```bash
   # Windows PowerShell
   Copy-Item backend\.env.example backend\.env
   
   # Linux/Mac
   cp backend/.env.example backend/.env
   ```

2. Open `backend/.env` and add your Supabase connection:
   ```env
   DATABASE_URL=postgresql://postgres:your_actual_password@db.xxxxx.supabase.co:5432/postgres
   
   # Add other required variables
   JWT_SECRET=your_random_secret_key_here
   SESSION_SECRET=your_random_session_secret_here
   ```

## Step 4: Install & Run (1 minute)

```bash
# Install all dependencies
npm run install-all

# Start development servers
npm run dev
```

The backend will automatically:
- ✅ Connect to Supabase
- ✅ Create all database tables
- ✅ Create default super admin user

## Step 5: Access Your System

- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:5000
- **Default Login**:
  - Email: `admin@hotel.local`
  - Password: `ChangeThisPassword123!`

## Verify Database Setup

1. Go to Supabase Dashboard → **Table Editor**
2. You should see tables like:
   - `users`
   - `rooms`
   - `bookings`
   - `guests`
   - etc.

## Troubleshooting

### "Connection timeout" error
- Check your internet connection
- Verify the connection string is correct
- Make sure you replaced `[YOUR-PASSWORD]` with actual password

### "Password authentication failed"
- Double-check the password in your connection string
- Reset password in Supabase: Settings → Database → Reset database password

### Schema errors
- The system will auto-create tables on first run
- If errors occur, run the schema manually in Supabase SQL Editor

## Next Steps

1. **Change default password** immediately after first login
2. **Create your first hotel branch** in Super Admin panel
3. **Add room categories and rooms**
4. **Create staff users** with appropriate roles

## Need Help?

- See `SUPABASE_SETUP.md` for detailed Supabase guide
- See `README.md` for full documentation
- Check Supabase docs: https://supabase.com/docs

---

**That's it!** Your hotel management system is now running with Supabase! 🎉

