# Campus Complaint System - Frontend Status

## ✅ Completed

### Pages:

1. **Home (/)**
   - Complaint form (no auth needed)
   - Categories: Internet, Electricity, Water, Cleaning, Maintenance, Other
   - Locations: Hostels, Main Building, Admin Block, Library, etc.
   - Returns tracking number

2. **Track Complaint (/track)**
   - Search by tracking number
   - Shows complaint status, timeline, feedback (if resolved)

3. **Login (/login)**
   - Admin & Worker login
   - Email/Password form
   - Stores token & user in localStorage

4. **Admin Dashboard (/admin)** [JUST CREATED]
   - View all complaints in table format
   - Filter by status (pending, assigned, in_progress, resolved)
   - Assign complaint to worker modal
   - Shows: tracking #, category, complainant, location, priority, status, assigned worker

5. **Worker Dashboard (/worker)** [JUST CREATED]
   - View assigned tasks in table
   - Filter by status
   - Details drawer (view full complaint info)
   - Update status button (assigned → in_progress → resolved)
   - Feedback form (rating + comment) when marking as resolved

---

## 🔌 API Endpoints Required (Backend - PHP)

### Complaints

- ✅ `POST /complaints/create.php` - Create complaint
- ✅ `GET /complaints/track.php?tracking_no=` - Get complaint details & logs
- ❌ `GET /complaints/list.php` - List all complaints (for admin)
- ❌ `POST /complaints/assign.php` - Assign to worker

### Authentication

- ❌ `POST /auth/login.php` - Admin/Worker login

### Workers

- ❌ `GET /workers/list.php` - Get all workers (for admin dropdown)
- ❌ `GET /worker/tasks.php` - Get logged-in worker's tasks

### Worker Actions

- ❌ `POST /worker/update-status.php` - Update task status & add feedback

### Feedback

- ✅ `GET /feedback/get.php?complaint_id=` - Get feedback (already in track page)

---

## 📋 What's Working Right Now

You can test these flows with a mock backend:

1. **User flow**: Home → Fill form → Get tracking # → Track with #
2. **Admin flow (needs backend)**: Login → See all complaints → Assign → Done
3. **Worker flow (needs backend)**: Login → See tasks → Update status → Add feedback → Done

---

## 🚀 Next Steps (Pick One)

1. **Build Mock Backend** - Create PHP API endpoints (simple ones)
2. **Add Dashboard Features** - Add more filters/stats to admin dashboard
3. **Add Feedback from Complainant** - Let users give feedback too
4. **Notifications** - Toast messages for real-time updates

What would you like to focus on next?
