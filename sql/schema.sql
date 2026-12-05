USE KyuSeeLab;

CREATE TABLE IF NOT EXISTS users (
    id VARCHAR(24) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci PRIMARY KEY,
    name VARCHAR(90) NOT NULL,
    program VARCHAR(90) NOT NULL,
    role ENUM('student', 'staff') NOT NULL,
    password_hash VARCHAR(255) NOT NULL
);

CREATE TABLE IF NOT EXISTS campuses (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(90) NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS laboratories (
    id INT AUTO_INCREMENT PRIMARY KEY,
    campus_id INT NOT NULL,
    name VARCHAR(90) NOT NULL,
    location VARCHAR(100) NOT NULL,
    maintenance BOOLEAN NOT NULL DEFAULT FALSE,
    UNIQUE (campus_id, name),
    FOREIGN KEY (campus_id) REFERENCES campuses(id)
);

CREATE TABLE IF NOT EXISTS computers (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    lab_id INT NOT NULL,
    number VARCHAR(24) NOT NULL,
    status ENUM('Available', 'In use', 'Defective', 'Maintenance') NOT NULL,
    specs VARCHAR(300) NOT NULL,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE (lab_id, number),
    FOREIGN KEY (lab_id) REFERENCES laboratories(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS applications (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    computer_id BIGINT NOT NULL,
    name VARCHAR(100) NOT NULL,
    installed BOOLEAN NOT NULL,
    UNIQUE (computer_id, name),
    FOREIGN KEY (computer_id) REFERENCES computers(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS reports (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    lab_id INT NULL,
    campus_id INT NULL,
    lab_name VARCHAR(90) NOT NULL,
    campus_name VARCHAR(90) NOT NULL,
    number VARCHAR(24) NOT NULL,
    student_id VARCHAR(24) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
    title VARCHAR(100) NOT NULL,
    description VARCHAR(1500) NOT NULL,
    category ENUM('Hardware', 'Software', 'Network') NOT NULL,
    status ENUM('Pending', 'In progress', 'Resolved') NOT NULL DEFAULT 'Pending',
    remarks VARCHAR(1500) NOT NULL DEFAULT '',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (lab_id) REFERENCES laboratories(id) ON DELETE SET NULL,
    FOREIGN KEY (campus_id) REFERENCES campuses(id) ON DELETE SET NULL,
    FOREIGN KEY (student_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS maintenance_contacts (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(90) NOT NULL,
    phone VARCHAR(24) NOT NULL,
    facebook_url VARCHAR(255) NOT NULL DEFAULT '',
    instagram_url VARCHAR(255) NOT NULL DEFAULT '',
    other_social_url VARCHAR(255) NOT NULL DEFAULT '',
    available BOOLEAN NOT NULL DEFAULT TRUE
);
