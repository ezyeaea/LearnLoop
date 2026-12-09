-- Learn Loop: мэдээллийн сангийн схем (дахин ажиллуулахад алдаагүй)
CREATE DATABASE IF NOT EXISTS teacher_feedback
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE teacher_feedback;

DROP TABLE IF EXISTS questions;
DROP TABLE IF EXISTS submission_comments;
DROP TABLE IF EXISTS submissions;
DROP TABLE IF EXISTS assignments;
DROP TABLE IF EXISTS reviews;
DROP TABLE IF EXISTS course_classes;
DROP TABLE IF EXISTS courses;
DROP TABLE IF EXISTS teachers;
DROP TABLE IF EXISTS users;
DROP TABLE IF EXISTS classes;

-- Анги
CREATE TABLE classes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(50) NOT NULL UNIQUE
);

-- Хэрэглэгч: оюутан, багш, админ. Нууц үгийг зөвхөн bcrypt hash-ээр хадгална
CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(50) NOT NULL UNIQUE,
  email VARCHAR(100) NULL UNIQUE,
  password_hash VARCHAR(100) NOT NULL,
  role ENUM('student','teacher','admin') NOT NULL DEFAULT 'student',
  class_id INT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (class_id) REFERENCES classes(id)
);

-- Багш: хэрэглэгчтэй 1:1 холбогдоно
CREATE TABLE teachers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL UNIQUE,
  name VARCHAR(100) NOT NULL,
  department VARCHAR(100) NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id)
);

-- Хичээл: нэг багшид олон хичээл
CREATE TABLE courses (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  credit INT NOT NULL DEFAULT 3,
  teacher_id INT NOT NULL,
  FOREIGN KEY (teacher_id) REFERENCES teachers(id)
);

-- Хичээл аль ангид орох вэ (олон-олон холбоо)
CREATE TABLE course_classes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  course_id INT NOT NULL,
  class_id INT NOT NULL,
  UNIQUE (course_id, class_id),
  FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
  FOREIGN KEY (class_id) REFERENCES classes(id)
);

-- Даалгавар (сэдэв): долоо хоног, нийт оноо, хугацаа, файлтай
CREATE TABLE assignments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  course_id INT NOT NULL,
  week TINYINT NOT NULL DEFAULT 1,
  title VARCHAR(200) NOT NULL,
  description TEXT,
  max_score INT NOT NULL DEFAULT 100,
  start_date DATE NULL,
  due_date DATE NOT NULL,
  file_path VARCHAR(255) NULL,
  CHECK (week BETWEEN 1 AND 16),
  FOREIGN KEY (course_id) REFERENCES courses(id)
);

-- Илгээлт: нэг даалгаварт нэг оюутан нэг л илгээлт өгнө
CREATE TABLE submissions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  assignment_id INT NOT NULL,
  student_id INT NOT NULL,
  content TEXT NULL,
  file_path VARCHAR(255) NULL,
  submitted_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  score INT NULL,
  UNIQUE (assignment_id, student_id),
  CHECK (score IS NULL OR score >= 0),
  FOREIGN KEY (assignment_id) REFERENCES assignments(id),
  FOREIGN KEY (student_id) REFERENCES users(id)
);

-- Багшийн сэтгэгдэл
CREATE TABLE submission_comments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  submission_id INT NOT NULL,
  teacher_user_id INT NOT NULL,
  comment TEXT NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (submission_id) REFERENCES submissions(id),
  FOREIGN KEY (teacher_user_id) REFERENCES users(id)
);

-- Оюутны асуулт ба багшийн хариулт
CREATE TABLE questions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  assignment_id INT NOT NULL,
  student_id INT NOT NULL,
  question TEXT NOT NULL,
  answer TEXT NULL,
  answered_by INT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  answered_at DATETIME NULL,
  FOREIGN KEY (assignment_id) REFERENCES assignments(id),
  FOREIGN KEY (student_id) REFERENCES users(id),
  FOREIGN KEY (answered_by) REFERENCES users(id)
);

-- Хичээлийн үнэлгээ
CREATE TABLE reviews (
  id INT AUTO_INCREMENT PRIMARY KEY,
  course_id INT NOT NULL,
  user_id INT NOT NULL,
  rating TINYINT NOT NULL,
  comment TEXT,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (user_id, course_id),
  CHECK (rating BETWEEN 1 AND 5),
  FOREIGN KEY (course_id) REFERENCES courses(id),
  FOREIGN KEY (user_id) REFERENCES users(id)
);