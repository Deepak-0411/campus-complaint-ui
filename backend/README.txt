SMARTCAMPUS BACKEND SETUP (XAMPP)

1. Copy the entire backend folder to C:\xampp\htdocs\SmartCampusBackend
   (the folder name must match the URL you use, e.g. http://172.27.3.27/SmartCampusBackend)

2. Start Apache and MySQL in XAMPP.

3. Open phpMyAdmin and import seed.sql to create the database and tables.

4. Update src/api/axios.js in the frontend to point to your server:
   baseURL: "http://<your-ip>/SmartCampusBackend/api"

5. Login endpoint: POST http://<your-ip>/SmartCampusBackend/api/auth/login.php

Seeded users (password for all: 123456):
- admin@test.com   / 123456
- worker1@test.com / 123456
- worker2@test.com / 123456

UPLOADS
-------
The uploads/ folder is included and must be writable by Apache.
  uploads/complaints/  — complaint images
  uploads/feedback/    — feedback images

On Windows XAMPP this is usually writable by default.
On Linux: chmod -R 755 uploads/

IMAGE URLS
----------
Images are served at:
  http://<your-ip>/SmartCampusBackend/uploads/complaints/<filename>
  http://<your-ip>/SmartCampusBackend/uploads/feedback/<filename>

The base URL is auto-detected from the request — no hardcoding needed.

IMPORTANT
---------
If login fails, regenerate the password hash:
  <?php echo password_hash('123456', PASSWORD_BCRYPT); ?>
and replace the password values in seed.sql.

JWT secret is in config/jwt.php — change it before any real deployment.
