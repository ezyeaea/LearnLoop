-- БагшСэтгэгдэл: жишээ өгөгдөл
-- Бүх хэрэглэгчийн туршилтын нууц үг: Password123 (hash нь хэрэглэгч бүрт өөр)
USE teacher_feedback;

-- Хуучин өгөгдлийг устгана (TRUNCATE нь XAMPP/MariaDB дээр foreign key-тэй үед алдаа өгдөг тул DELETE ашиглав)
DELETE FROM submission_comments;
DELETE FROM submissions;
DELETE FROM assignments;
DELETE FROM reviews;
DELETE FROM courses;
DELETE FROM teachers;
DELETE FROM users;

-- ID дахин 1-ээс эхлэхээр тохируулна
ALTER TABLE submission_comments AUTO_INCREMENT = 1;
ALTER TABLE submissions AUTO_INCREMENT = 1;
ALTER TABLE assignments AUTO_INCREMENT = 1;
ALTER TABLE reviews AUTO_INCREMENT = 1;
ALTER TABLE courses AUTO_INCREMENT = 1;
ALTER TABLE teachers AUTO_INCREMENT = 1;
ALTER TABLE users AUTO_INCREMENT = 1;

-- 10 хэрэглэгч: 1 admin, 3 багш, 6 оюутан
INSERT INTO users (username, password_hash, role) VALUES
  ('admin', '$2b$10$2bae07GHbopa4zx4waYG4u/2u/QSMhQnLbTqUt3jzjPnw5ITpxUAK', 'admin'),
  ('teacher_bat', '$2b$10$mln8CkIH11kIpmIQ9HBp1uZYn1/zZHywEJ1HQ26hmoSsUjXj.ice6', 'teacher'),
  ('teacher_sara', '$2b$10$eWL8iMovSJAilSFwd4nwNu1F1dTNPTCBZikmT0hSN2qBq6aV896D2', 'teacher'),
  ('teacher_dorj', '$2b$10$BxihPcnAo.3RJ.8keX6aOuZWZIyCtnP3ZSu8hm1H5quLO3/J0gsca', 'teacher'),
  ('student_anu', '$2b$10$8BQB5H1PbAe33DeCQL8GluLII0FJ0vxC30N7/Zg6EVGipTb7s67yK', 'student'),
  ('student_bold', '$2b$10$B0AzLEnE.6FqE1ojdAvF6urAZ76gnWytbWUGGHDIQuVsAm1gS8yc2', 'student'),
  ('student_chimeg', '$2b$10$qVi6Af5T2vHAvW18Se85uuot/x.SYOcgG1BgNbOWg89Ld.v6/PaZG', 'student'),
  ('student_deegii', '$2b$10$Dv0ZQeqw8QN3R9bWyCfgKu85gOYvVkrJhCRC8QQKgKEdVqH39bUqW', 'student'),
  ('student_enkh', '$2b$10$y7M0oQGK95W2lbuLMQWMHudeDBnwZ1vxvqNxifdI8ug8P/mTaMGTy', 'student'),
  ('student_find', '$2b$10$05V5JIimwd4/2rSoW3qjvuG4uNa6zppb.E1ffsEEQUTSPchm.Ikeu', 'student');

-- 3 багш (user_id 2, 3, 4)
INSERT INTO teachers (user_id, name, department) VALUES
  (2, 'Б. Батбаяр', 'Компьютерын ухаан'),
  (3, 'С. Сарангэрэл', 'Программ хангамж'),
  (4, 'Д. Доржсүрэн', 'Мэдээллийн технологи');

-- 10 хичээл
INSERT INTO courses (name, credit, teacher_id) VALUES
  ('Интернэт орчны программчлал', 3, 1),
  ('Мэдээллийн сангийн үндэс', 3, 1),
  ('Веб дизайн', 2, 1),
  ('Объект хандлагат программчлал', 3, 2),
  ('Алгоритм ба өгөгдлийн бүтэц', 3, 2),
  ('Програм хангамжийн инженерчлэл', 3, 2),
  ('Компьютерийн сүлжээ', 3, 3),
  ('Мэдээллийн аюулгүй байдал', 2, 3),
  ('Үйлдлийн систем', 3, 3),
  ('Гар утасны апп хөгжүүлэлт', 2, 3);

-- 10 даалгавар
INSERT INTO assignments (course_id, title, description, due_date) VALUES
  (1, 'Статик вэбсайт бүтээх', 'HTML ба CSS ашиглан 4 хуудастай сайт хийх', '2026-11-10'),
  (1, 'Express REST API', 'CRUD route бичиж Postman-аар туршина', '2026-11-24'),
  (2, 'ERD зурах', 'Сэдвийнхээ 3 объекттой ERD зурах', '2026-11-05'),
  (2, 'SQL JOIN бодлого', 'Хоёр хүснэгтийг JOIN хийх 5 query бичих', '2026-11-19'),
  (3, 'Responsive дизайн', 'Утас ба компьютер дээр зөв харагдах хуудас хийх', '2026-11-12'),
  (4, 'Class загвар', 'Inheritance ашигласан 3 class бичих', '2026-11-08'),
  (5, 'Эрэмбэлэх алгоритм', 'Bubble ба quick sort-ыг харьцуулах', '2026-11-15'),
  (6, 'Шаардлагын шинжилгээ', 'Төслийн шаардлагыг баримтжуулах', '2026-11-20'),
  (7, 'IP хаяг тооцоолол', 'Subnet хуваах 5 бодлого', '2026-11-14'),
  (8, 'SQL injection судалгаа', 'Халдлагын жишээ ба хамгаалах аргыг тайлбарлах', '2026-11-26');

-- 12 илгээлт (student_id 5-10)
INSERT INTO submissions (assignment_id, student_id, content, score) VALUES
  (1, 5, 'Нүүр, цэс, холбоо барих, бидний тухай гэсэн 4 хуудас бэлэн боллоо', 90),
  (1, 6, 'Хуудсуудыг HTML ба CSS-ээр хийж, flexbox ашигласан', 78),
  (1, 7, 'Сайтын линкийг хавсаргав', NULL),
  (2, 5, 'GET, POST, PUT, DELETE route-уудыг бичиж Postman-аар туршсан', 85),
  (2, 8, 'Хичээлийн жагсаалтын API бичсэн, POST дээр шалгалт нэмсэн', NULL),
  (3, 6, 'users, books, loans гэсэн 3 объекттой ERD зурсан', 88),
  (3, 9, 'ERD-г draw.io дээр зурж зургийг хавсаргав', 70),
  (4, 7, '5 JOIN query бичсэн, үр дүнг дэлгэцийн зургаар харууллаа', 95),
  (5, 10, 'Media query ашиглан 3 хэмжээнд тохируулсан', 82),
  (6, 5, 'Animal, Dog, Cat гэсэн 3 class бичсэн', NULL),
  (7, 8, 'Хоёр алгоритмын хурдыг 1000 элементтэй массивт хэмжсэн', 76),
  (9, 9, 'Subnet-ийн 5 бодлогыг хүснэгтээр шийдсэн', NULL);

-- 8 багшийн сэтгэгдэл (teacher_user_id: багшийн users.id)
INSERT INTO submission_comments (submission_id, teacher_user_id, comment) VALUES
  (1, 2, 'Бүтэц цэвэрхэн байна. Цэсийг бүх хуудсанд ижил болговол сайн'),
  (2, 2, 'Flexbox зөв хэрэглэсэн. Өнгөний ялгарал сул байна'),
  (4, 2, 'Route бүр зөв ажиллаж байна. Алдааны хариуг JSON болго'),
  (6, 2, 'Foreign key-үүдийг ERD дээр тодорхой тэмдэглэ'),
  (7, 2, 'Холбоо дутуу байна. loans хүснэгтийг дахин шалга'),
  (8, 2, 'Query бүр зөв, тайлбар нь ойлгомжтой. Маш сайн'),
  (9, 2, 'Responsive сайн хийсэн. Зургийн хэмжээг тохируул'),
  (11, 3, 'Хэмжилтийг график болгон харуулбал илүү ойлгомжтой');

-- 10 хичээлийн үнэлгээ
INSERT INTO reviews (course_id, user_id, rating, comment) VALUES
  (1, 5, 5, 'Практик ажил их, сэтгэгдэл хурдан авдаг'),
  (1, 6, 4, 'Даалгавар их боловч суралцахад тустай'),
  (2, 7, 5, 'Жишээ тодорхой тайлбарладаг'),
  (2, 8, 4, 'Хичээлийн материал сайн'),
  (3, 9, 3, 'Цаг бага, хурдан явсан'),
  (4, 5, 4, NULL),
  (5, 10, 5, 'Алгоритмыг зурж тайлбарладаг нь ойлгоход хялбар'),
  (7, 6, 4, 'Сүлжээний бодлого олон байсан'),
  (8, 7, 5, 'Бодит жишээгээр тайлбарласан'),
  (9, 8, 3, 'Лабораторийн цаг хангалтгүй');