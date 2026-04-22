# 📸 Image Upload Feature - Complete Guide

## ✨ What's New:

### **Home Page (Complaint Form)**

- New "Upload Images" section
- Upload up to 5 images per complaint
- Shows preview thumbnails with remove button
- Images stored locally (displays count when submitting)

### **Admin Dashboard**

- New "Images" column in table
- Shows count of images (green pill button)
- Click button to open modal showing all images
- Images displayed in a 2-column grid
- Responsive: 1-column on mobile

### **Worker Dashboard**

- New "Images" column in table (visible on md screens+)
- Click "Details" drawer → scroll down to see "IMAGES" section
- Images shown as thumbnails grid
- Click any thumbnail to view full size

---

## 🧪 Test Image Upload:

### **Step 1: Raise Complaint with Images**

1. Go to Home page
2. Fill complaint form
3. Scroll to **"Upload Images"** section
4. Click **"Upload Images"** button
5. Select 1-2 images from your computer
6. See preview thumbnails appear
7. Click **"Submit Complaint"**
8. Get tracking number

### **Step 2: View in Admin Dashboard**

1. Login as admin: `admin@college.edu` / `admin123`
2. Go to Admin Dashboard
3. Look for **"Images"** column (right side)
4. See complaints with `2`, `1`, etc. badge
5. Click the badge to view images in modal
6. Close modal and check other complaints with images

### **Step 3: View in Worker Dashboard**

1. Login as worker: `worker@college.edu` / `worker123`
2. Go to Worker Dashboard
3. Click **"Details"** button on any task
4. Scroll down in drawer → see **"IMAGES"** section
5. See thumbnails of all images for that complaint

---

## 📋 Current Dummy Data (Already Has Images):

- **CMP-2024-0002** (Water) - 2 images ✅
- **CMP-2024-0003** (Cleaning) - 1 image ✅
- **CMP-2024-0004** (Electricity) - 1 image ✅
- **CMP-2024-0005** (Maintenance) - 1 image ✅
- **CMP-2024-0001** (Internet) - No images

---

## 🔌 When Integrating with API:

Currently images use **local preview**. When you have API, change:

```javascript
// In Home.jsx - handleImageUpload()
// Instead of FileReader → FormData

const formData = new FormData();
formData.append("complaint_details", JSON.stringify(values));

// Add each image
images.forEach((img, idx) => {
  formData.append(`images[${idx}]`, img.file); // original file
});

const res = await api.post("/complaints/create.php", formData);
```

---

## ✅ Features Complete:

- ✅ Upload max 5 images
- ✅ Show previews before submit
- ✅ Remove individual images
- ✅ Display in admin dashboard
- ✅ Display in worker dashboard details
- ✅ Mobile responsive
- ✅ Dummy data with images

Ready to integrate with backend! 🚀
