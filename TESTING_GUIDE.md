# 🧪 Testing Guide - Dummy Data Setup

All components now have **dummy data** built-in! Here's how to test each flow:

---

## 1️⃣ Test Home Page (No Auth)

**URL:** `http://localhost:5173/`

✅ **What to test:**

- Fill out the complaint form with any data
- Select category, location, priority
- Click "Submit Complaint"
- You'll get a tracking number (e.g., `CMP-2024-12345`)
- Modal shows tracking number with copy button
- Click "Track Now" to go to tracking page

---

## 2️⃣ Test Tracking Page

**URL:** `http://localhost:5173/track`

✅ **What to test:**

- Search for tracking number from home page
- Or use dummy tracking numbers: `CMP-2024-0001`, `CMP-2024-0002`, etc.
- You'll see complaint details with timeline

---

## 3️⃣ Test Admin Login & Dashboard

**URL:** `http://localhost:5173/login`

✅ **Login Credentials:**

```
Email: admin@college.edu
Password: admin123
```

✅ **What to test in Admin Dashboard:**

- See table of 5 dummy complaints
- Filter by status (pending, assigned, in_progress, resolved)
- Click "Assign" button on any pending complaint
- Select a worker from dropdown
- Complaint updates: status changes to "assigned", worker name appears
- Resolved complaints show "Done" tag instead of assign button

**Dummy Complaints in Admin View:**

1. `CMP-2024-0001` - Pending (Internet) - Rajesh Kumar
2. `CMP-2024-0002` - Assigned to Ramesh (Water) - Priya Singh
3. `CMP-2024-0003` - In Progress (Cleaning) - Amit Patel
4. `CMP-2024-0004` - Resolved (Electricity) - Neha Gupta
5. `CMP-2024-0005` - Pending (Maintenance) - Akshay Sharma

---

## 4️⃣ Test Worker Login & Dashboard

**URL:** `http://localhost:5173/login`

✅ **Login Credentials:**

```
Email: worker@college.edu
Password: worker123
```

✅ **What to test in Worker Dashboard:**

- See 3 assigned tasks
- Click "Details" to see full complaint info (with phone, email, description)
- Click "Update" button to change status:
  - Assigned → In Progress
  - In Progress → Resolved (+ feedback form with rating + comment)
- Status updates show in table immediately
- Filter by status works

**Dummy Tasks for Worker:**

1. `CMP-2024-0002` - Assigned status
2. `CMP-2024-0003` - In Progress status
3. `CMP-2024-0005` - Assigned status

---

## 🔄 Test Assignment Flow

1. **Admin Login** → admin@college.edu / admin123
2. **Go to Admin Dashboard**
3. **Find pending complaint** (e.g., `CMP-2024-0001`)
4. **Click Assign** → Select Worker → Click Assign
5. Status changes to "Assigned" + worker name appears
6. **Worker Login** → worker@college.edu / worker123
7. **Go to Worker Dashboard**
8. New task appears with "Update" button
9. Click Update → Change to "In Progress"
10. Click Update again → Mark as "Resolved" + add rating/feedback
11. Task disappears from pending list, appears under "Resolved"

---

## ✨ Dummy Workers Available:

- Ramesh
- Suresh
- Vikram
- Rajesh

---

## 📝 Next Step:

Once you verify everything works, share your **API endpoints** and I'll:

1. Replace dummy data with real API calls
2. Remove the hardcoded test credentials
3. Connect everything to your backend

---

## 🚀 Start Testing:

```bash
npm run dev
```

Then open browser to your localhost dev URL!
