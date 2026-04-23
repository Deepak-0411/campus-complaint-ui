CREATE DATABASE IF NOT EXISTS campus_complaints;
USE campus_complaints;

DROP TABLE IF EXISTS feedback;
DROP TABLE IF EXISTS status_logs;
DROP TABLE IF EXISTS complaints;
DROP TABLE IF EXISTS users;

CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(100) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    role ENUM('admin','worker') NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE complaints (
    id INT AUTO_INCREMENT PRIMARY KEY,
    tracking_no VARCHAR(20) NOT NULL UNIQUE,
    complainant_name VARCHAR(100) NOT NULL,
    complainant_email VARCHAR(100) NULL,
    complainant_phone VARCHAR(15) NULL,
    category ENUM('internet','water','electricity','cleaning','maintenance','other') NOT NULL,
    location VARCHAR(150) NOT NULL,
    description TEXT NOT NULL,
    status ENUM('pending','assigned','in_progress','resolved') DEFAULT 'pending',
    priority ENUM('low','medium','high') DEFAULT 'medium',
    assigned_to INT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_complaints_worker FOREIGN KEY (assigned_to) REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE status_logs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    complaint_id INT NOT NULL,
    changed_by INT NULL,
    old_status VARCHAR(20) NULL,
    new_status VARCHAR(20) NOT NULL,
    note TEXT NULL,
    changed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_statuslogs_complaint FOREIGN KEY (complaint_id) REFERENCES complaints(id) ON DELETE CASCADE,
    CONSTRAINT fk_statuslogs_user FOREIGN KEY (changed_by) REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE feedback (
    id INT AUTO_INCREMENT PRIMARY KEY,
    complaint_id INT NOT NULL,
    feedback_type ENUM('worker','user') NOT NULL DEFAULT 'worker',
    given_by INT NULL,
    given_by_name VARCHAR(100) NULL,
    rating INT NOT NULL,
    comment TEXT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_rating CHECK (rating BETWEEN 1 AND 5),
    CONSTRAINT fk_feedback_complaint FOREIGN KEY (complaint_id) REFERENCES complaints(id) ON DELETE CASCADE,
    CONSTRAINT fk_feedback_user FOREIGN KEY (given_by) REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE feedback_images (
    id INT AUTO_INCREMENT PRIMARY KEY,
    feedback_id INT NOT NULL,
    file_path VARCHAR(300) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_fbimages_feedback FOREIGN KEY (feedback_id) REFERENCES feedback(id) ON DELETE CASCADE
);

CREATE TABLE complaint_images (
    id INT AUTO_INCREMENT PRIMARY KEY,
    complaint_id INT NOT NULL,
    file_path VARCHAR(300) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_images_complaint FOREIGN KEY (complaint_id) REFERENCES complaints(id) ON DELETE CASCADE
);

-- Password for all seeded users: 123456
INSERT INTO users (name, email, password, role) VALUES
('Admin User', 'admin@test.com', '$2y$10$6j9J8xR2Tm0Zg6vIStG5xuKP4WnS5M2pQ7aQ9L4EFfA7f9ebR4DQS', 'admin'),
('Worker One', 'worker1@test.com', '$2y$10$6j9J8xR2Tm0Zg6vIStG5xuKP4WnS5M2pQ7aQ9L4EFfA7f9ebR4DQS', 'worker'),
('Worker Two', 'worker2@test.com', '$2y$10$6j9J8xR2Tm0Zg6vIStG5xuKP4WnS5M2pQ7aQ9L4EFfA7f9ebR4DQS', 'worker');
