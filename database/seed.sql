-- Learn Loop: жишээ өгөгдөл. Бүх хэрэглэгчийн нууц үг: Password123 (hash нь хэрэглэгч бүрт өөр)
USE teacher_feedback;

DELETE FROM questions;
DELETE FROM submission_comments;
DELETE FROM submissions;
DELETE FROM assignments;
DELETE FROM reviews;
DELETE FROM course_classes;
DELETE FROM courses;
DELETE FROM teachers;
DELETE FROM users;
DELETE FROM classes;

ALTER TABLE questions AUTO_INCREMENT = 1;
ALTER TABLE submission_comments AUTO_INCREMENT = 1;
ALTER TABLE submissions AUTO_INCREMENT = 1;
ALTER TABLE assignments AUTO_INCREMENT = 1;
ALTER TABLE reviews AUTO_INCREMENT = 1;
ALTER TABLE course_classes AUTO_INCREMENT = 1;
ALTER TABLE courses AUTO_INCREMENT = 1;
ALTER TABLE teachers AUTO_INCREMENT = 1;
ALTER TABLE users AUTO_INCREMENT = 1;
ALTER TABLE classes AUTO_INCREMENT = 1;

INSERT INTO classes (name) VALUES
  ('IT-1 анги'),
  ('IT-2 анги'),
  ('Дизайн-1 анги');

INSERT INTO users (username, email, password_hash, role, class_id) VALUES
  ('admin', 'admin@learnloop.mn', '$2b$10$353wv6vk3KqjdW3s/gfcwu.A/pS7x7AhtykUpRRluCERbGRGP69Ke', 'admin', NULL),
  ('teacher_bat', 'teacher_bat@learnloop.mn', '$2b$10$Cb5N2xBJ9.i4HYiEMBIbguutEDDNM8rTu3RvENHMe2H8BAV1DdGea', 'teacher', NULL),
  ('teacher_sara', 'teacher_sara@learnloop.mn', '$2b$10$lXlJVga.zye6UWZhxGPjLuIDaiu24c8NDvJ4a2Vm.kTJexms7rSTm', 'teacher', NULL),
  ('teacher_dorj', 'teacher_dorj@learnloop.mn', '$2b$10$O/YnpDk/f58uw3woZVmWZuFEKZNvWFKYGTF8Ea7A9d/SRfQNqnbTu', 'teacher', NULL),
  ('teacher_enkh', 'teacher_enkh@learnloop.mn', '$2b$10$z.GKayvWkdqz2F/OJVhhjuJEUU.8jC9tTP3lGUJhcro1S7SKzK2D2', 'teacher', NULL),
  ('teacher_oyun', 'teacher_oyun@learnloop.mn', '$2b$10$yD/TT4o7pVvrLBDwsxV7iu9uR4L6oeSm65T07NO6IIsYmu2Pr7g62', 'teacher', NULL),
  ('student_anu', 'student_anu@learnloop.mn', '$2b$10$ZellcECWEZ8JugoB7hHzyuMxktjT4j6CSHoVHnYojjnB6.zpMdZoy', 'student', 1),
  ('student_bold', 'student_bold@learnloop.mn', '$2b$10$agGY3DfduITojSp3Opca6ugcZqCpzNOe4TboRVFOB3aaGVhTTbPn2', 'student', 1),
  ('student_chimeg', 'student_chimeg@learnloop.mn', '$2b$10$RLcah7gLMphh3TdoPRi6hu2/xPZrrywPgybihkcvqvx277.FV4hKa', 'student', 1),
  ('student_deegii', 'student_deegii@learnloop.mn', '$2b$10$Zb9/UU/hijmEZOV425ibLutbY8..zfhBwG1e1bpgxYrl.T8bfjJca', 'student', 1),
  ('student_enkh', 'student_enkh@learnloop.mn', '$2b$10$j7aBm98E/TKqxtP29CNXEuJ8jDlUSs6Hzf/lBW9pF9c34DsSnOgky', 'student', 2),
  ('student_find', 'student_find@learnloop.mn', '$2b$10$x1xzVAMypp9QdgHtm36Hzu8E0VRuPxaS57ImZpHNyZdYzIi1Tmm0y', 'student', 2),
  ('student_gerel', 'student_gerel@learnloop.mn', '$2b$10$YU9M3NhcHdHRLapX4wbGCuQ9pVVNL5OYaTRP/Eg0RBFpYvVIGbTre', 'student', 2),
  ('student_hulan', 'student_hulan@learnloop.mn', '$2b$10$qem3lThxx6Eu/6cuAGQsWu1FKCEf9a.X1BT0TNsDc3ZHrbD34wCoq', 'student', 2),
  ('student_ider', 'student_ider@learnloop.mn', '$2b$10$AjYVo34x.UP5NyknzDVjLuoqDIUaQZ5EN6T9avAL0C9vq.wT27cb2', 'student', 3),
  ('student_jargal', 'student_jargal@learnloop.mn', '$2b$10$NFaQic2PZH8bzg0cuOp6rufEZk.Whury3lRDecEg3RedCypoDtmGq', 'student', 3),
  ('student_khaliun', 'student_khaliun@learnloop.mn', '$2b$10$29jA2JtELUyKqG9xYm.UbupinyyP0H1/WYWMNtrK77bVPk3oX0XVu', 'student', 3),
  ('student_lkhagva', 'student_lkhagva@learnloop.mn', '$2b$10$dXn8jtg4YXGD69oP16MlwuFMZ.uTrH2nZFYQSI3UwiQqGc54np3L.', 'student', 3);

INSERT INTO teachers (user_id, name, department) VALUES
  (2, 'Б. Батбаяр', 'Компьютерын ухаан'),
  (3, 'С. Сарангэрэл', 'Программ хангамж'),
  (4, 'Д. Доржсүрэн', 'Мэдээллийн технологи'),
  (5, 'Э. Энхтайван', 'Программ хангамж'),
  (6, 'О. Оюунчимэг', 'Дизайн');

INSERT INTO courses (name, credit, teacher_id) VALUES
  ('Интернэт орчны программчлал', 3, 1),
  ('Мэдээллийн сангийн үндэс', 3, 1),
  ('Веб дизайн', 2, 5),
  ('Объект хандлагат программчлал', 3, 2),
  ('Алгоритм ба өгөгдлийн бүтэц', 3, 2),
  ('Програм хангамжийн инженерчлэл', 3, 4),
  ('Компьютерийн сүлжээ', 3, 3),
  ('Мэдээллийн аюулгүй байдал', 2, 3),
  ('Үйлдлийн систем', 3, 4),
  ('Гар утасны апп хөгжүүлэлт', 2, 5);

INSERT INTO course_classes (course_id, class_id) VALUES
  (1, 1),
  (1, 2),
  (2, 1),
  (2, 2),
  (3, 3),
  (4, 1),
  (4, 2),
  (5, 1),
  (5, 2),
  (6, 1),
  (6, 2),
  (6, 3),
  (7, 1),
  (7, 2),
  (8, 1),
  (8, 2),
  (8, 3),
  (9, 1),
  (9, 2),
  (10, 3);

INSERT INTO assignments (course_id, week, title, description, max_score, start_date, due_date) VALUES
  (1, 1, 'Статик вэбсайт бүтээх', 'Даалгаврын тайлбар: Статик вэбсайт бүтээх', 100, DATE_SUB(CURDATE(), INTERVAL 34 DAY), DATE_SUB(CURDATE(), INTERVAL 20 DAY)),
  (1, 3, 'Express REST API', 'Даалгаврын тайлбар: Express REST API', 100, DATE_SUB(CURDATE(), INTERVAL 2 DAY), DATE_ADD(CURDATE(), INTERVAL 12 DAY)),
  (2, 2, 'ERD зурах', 'Даалгаврын тайлбар: ERD зурах', 50, DATE_SUB(CURDATE(), INTERVAL 39 DAY), DATE_SUB(CURDATE(), INTERVAL 25 DAY)),
  (2, 4, 'SQL JOIN бодлого', 'Даалгаврын тайлбар: SQL JOIN бодлого', 50, DATE_SUB(CURDATE(), INTERVAL 6 DAY), DATE_ADD(CURDATE(), INTERVAL 8 DAY)),
  (3, 1, 'Responsive дизайн', 'Даалгаврын тайлбар: Responsive дизайн', 100, DATE_SUB(CURDATE(), INTERVAL 32 DAY), DATE_SUB(CURDATE(), INTERVAL 18 DAY)),
  (3, 5, 'Өнгө ба фонт сонголт', 'Даалгаврын тайлбар: Өнгө ба фонт сонголт', 40, DATE_ADD(CURDATE(), INTERVAL 1 DAY), DATE_ADD(CURDATE(), INTERVAL 15 DAY)),
  (4, 2, 'Class загвар', 'Даалгаврын тайлбар: Class загвар', 100, DATE_SUB(CURDATE(), INTERVAL 29 DAY), DATE_SUB(CURDATE(), INTERVAL 15 DAY)),
  (4, 6, 'Inheritance ашиглах', 'Даалгаврын тайлбар: Inheritance ашиглах', 100, DATE_ADD(CURDATE(), INTERVAL 6 DAY), DATE_ADD(CURDATE(), INTERVAL 20 DAY)),
  (5, 3, 'Эрэмбэлэх алгоритм', 'Даалгаврын тайлбар: Эрэмбэлэх алгоритм', 60, DATE_SUB(CURDATE(), INTERVAL 24 DAY), DATE_SUB(CURDATE(), INTERVAL 10 DAY)),
  (5, 7, 'Холбоост жагсаалт', 'Даалгаврын тайлбар: Холбоост жагсаалт', 60, DATE_ADD(CURDATE(), INTERVAL 11 DAY), DATE_ADD(CURDATE(), INTERVAL 25 DAY)),
  (6, 2, 'Шаардлагын шинжилгээ', 'Даалгаврын тайлбар: Шаардлагын шинжилгээ', 80, DATE_SUB(CURDATE(), INTERVAL 26 DAY), DATE_SUB(CURDATE(), INTERVAL 12 DAY)),
  (6, 8, 'UML диаграм', 'Даалгаврын тайлбар: UML диаграм', 80, DATE_ADD(CURDATE(), INTERVAL 4 DAY), DATE_ADD(CURDATE(), INTERVAL 18 DAY)),
  (7, 4, 'IP хаяг тооцоолол', 'Даалгаврын тайлбар: IP хаяг тооцоолол', 50, DATE_SUB(CURDATE(), INTERVAL 21 DAY), DATE_SUB(CURDATE(), INTERVAL 7 DAY)),
  (7, 9, 'Сүлжээний топологи', 'Даалгаврын тайлбар: Сүлжээний топологи', 50, DATE_ADD(CURDATE(), INTERVAL 0 DAY), DATE_ADD(CURDATE(), INTERVAL 14 DAY)),
  (8, 3, 'SQL injection судалгаа', 'Даалгаврын тайлбар: SQL injection судалгаа', 100, DATE_SUB(CURDATE(), INTERVAL 19 DAY), DATE_SUB(CURDATE(), INTERVAL 5 DAY)),
  (8, 10, 'Нууц үгийн аюулгүй байдал', 'Даалгаврын тайлбар: Нууц үгийн аюулгүй байдал', 100, DATE_ADD(CURDATE(), INTERVAL 8 DAY), DATE_ADD(CURDATE(), INTERVAL 22 DAY)),
  (9, 2, 'Процессийн төлөвүүд', 'Даалгаврын тайлбар: Процессийн төлөвүүд', 70, DATE_SUB(CURDATE(), INTERVAL 17 DAY), DATE_SUB(CURDATE(), INTERVAL 3 DAY)),
  (9, 6, 'Санах ойн удирдлага', 'Даалгаврын тайлбар: Санах ойн удирдлага', 70, DATE_ADD(CURDATE(), INTERVAL 2 DAY), DATE_ADD(CURDATE(), INTERVAL 16 DAY)),
  (10, 1, 'Апп-ын санаа танилцуулах', 'Даалгаврын тайлбар: Апп-ын санаа танилцуулах', 40, DATE_SUB(CURDATE(), INTERVAL 16 DAY), DATE_SUB(CURDATE(), INTERVAL 2 DAY)),
  (10, 4, 'Дэлгэцийн загвар', 'Даалгаврын тайлбар: Дэлгэцийн загвар', 40, DATE_SUB(CURDATE(), INTERVAL 4 DAY), DATE_ADD(CURDATE(), INTERVAL 10 DAY));

INSERT INTO submissions (assignment_id, student_id, content, score) VALUES
  (1, 8, 'Үндсэн хэсгийг хийсэн, зураг нэмсэн', 86),
  (1, 11, 'Дүгнэлт хэсгийг нэмж оруулсан', NULL),
  (1, 14, 'Багшийн зөвлөгөөний дагуу засварласан', 84),
  (2, 7, 'Үндсэн хэсгийг хийсэн, зураг нэмсэн', NULL),
  (2, 10, 'Дүгнэлт хэсгийг нэмж оруулсан', NULL),
  (2, 13, 'Багшийн зөвлөгөөний дагуу засварласан', NULL),
  (3, 9, 'Дүгнэлт хэсгийг нэмж оруулсан', NULL),
  (3, 12, 'Багшийн зөвлөгөөний дагуу засварласан', 36),
  (4, 8, 'Дүгнэлт хэсгийг нэмж оруулсан', NULL),
  (4, 11, 'Багшийн зөвлөгөөний дагуу засварласан', NULL),
  (4, 14, 'Код ба тайлбарыг файлд оруулсан', NULL),
  (5, 16, 'Жишээ тооцоолол хийж баталгаажуулсан', 58),
  (6, 15, 'Жишээ тооцоолол хийж баталгаажуулсан', NULL),
  (6, 18, 'Даалгаврыг бүрэн хийж, тайлбарыг хавсаргав', NULL),
  (7, 8, 'Багшийн зөвлөгөөний дагуу засварласан', 88),
  (7, 11, 'Код ба тайлбарыг файлд оруулсан', 87),
  (7, 14, 'Жишээ тооцоолол хийж баталгаажуулсан', 86),
  (8, 7, 'Багшийн зөвлөгөөний дагуу засварласан', NULL),
  (8, 10, 'Код ба тайлбарыг файлд оруулсан', NULL),
  (8, 13, 'Жишээ тооцоолол хийж баталгаажуулсан', NULL),
  (9, 9, 'Код ба тайлбарыг файлд оруулсан', 45),
  (9, 12, 'Жишээ тооцоолол хийж баталгаажуулсан', 44),
  (10, 8, 'Код ба тайлбарыг файлд оруулсан', NULL),
  (10, 11, 'Жишээ тооцоолол хийж баталгаажуулсан', NULL),
  (10, 14, 'Даалгаврыг бүрэн хийж, тайлбарыг хавсаргав', NULL),
  (11, 7, 'Код ба тайлбарыг файлд оруулсан', 50),
  (11, 10, 'Жишээ тооцоолол хийж баталгаажуулсан', 49),
  (11, 13, 'Даалгаврыг бүрэн хийж, тайлбарыг хавсаргав', NULL),
  (11, 16, 'Эхлээд санаагаа бичээд дараа нь хэрэгжүүлсэн', 48),
  (12, 9, 'Жишээ тооцоолол хийж баталгаажуулсан', NULL),
  (12, 12, 'Даалгаврыг бүрэн хийж, тайлбарыг хавсаргав', NULL),
  (12, 15, 'Эхлээд санаагаа бичээд дараа нь хэрэгжүүлсэн', NULL),
  (12, 18, 'Зураг, схемтэй тайлан бэлдсэн', NULL),
  (13, 8, 'Жишээ тооцоолол хийж баталгаажуулсан', 45),
  (13, 11, 'Даалгаврыг бүрэн хийж, тайлбарыг хавсаргав', NULL),
  (13, 14, 'Эхлээд санаагаа бичээд дараа нь хэрэгжүүлсэн', 44),
  (14, 7, 'Жишээ тооцоолол хийж баталгаажуулсан', NULL),
  (14, 10, 'Даалгаврыг бүрэн хийж, тайлбарыг хавсаргав', NULL),
  (14, 13, 'Эхлээд санаагаа бичээд дараа нь хэрэгжүүлсэн', NULL),
  (15, 9, 'Даалгаврыг бүрэн хийж, тайлбарыг хавсаргав', NULL),
  (15, 12, 'Эхлээд санаагаа бичээд дараа нь хэрэгжүүлсэн', 76),
  (15, 15, 'Зураг, схемтэй тайлан бэлдсэн', 75),
  (15, 18, 'Үндсэн хэсгийг хийсэн, зураг нэмсэн', 74),
  (16, 8, 'Даалгаврыг бүрэн хийж, тайлбарыг хавсаргав', NULL),
  (16, 11, 'Эхлээд санаагаа бичээд дараа нь хэрэгжүүлсэн', NULL),
  (16, 14, 'Зураг, схемтэй тайлан бэлдсэн', NULL),
  (16, 17, 'Үндсэн хэсгийг хийсэн, зураг нэмсэн', NULL),
  (17, 7, 'Даалгаврыг бүрэн хийж, тайлбарыг хавсаргав', NULL),
  (17, 10, 'Эхлээд санаагаа бичээд дараа нь хэрэгжүүлсэн', 44),
  (17, 13, 'Зураг, схемтэй тайлан бэлдсэн', 44),
  (18, 9, 'Эхлээд санаагаа бичээд дараа нь хэрэгжүүлсэн', NULL),
  (18, 12, 'Зураг, схемтэй тайлан бэлдсэн', NULL),
  (19, 17, 'Дүгнэлт хэсгийг нэмж оруулсан', NULL),
  (20, 16, 'Дүгнэлт хэсгийг нэмж оруулсан', NULL);

INSERT INTO submission_comments (submission_id, teacher_user_id, comment) VALUES
  (1, 2, 'Сайн хийсэн. Тайлбараа арай дэлгэрэнгүй бич'),
  (3, 2, 'Зураг сайн байна, тайлбарыг сайжруул'),
  (8, 2, 'Гол санаа тодорхой. Эх сурвалжаа заа'),
  (12, 6, 'Сайн хийсэн. Тайлбараа арай дэлгэрэнгүй бич'),
  (15, 3, 'Сайн хийсэн. Тайлбараа арай дэлгэрэнгүй бич'),
  (16, 3, 'Дутуу хэсэг байна, дахин нягтла'),
  (17, 3, 'Зөв шийдсэн. Дүгнэлтээ нэмээрэй'),
  (21, 3, 'Бүтэц цэвэр байна. Жишээ нэм'),
  (22, 3, 'Гол санаа тодорхой. Эх сурвалжаа заа'),
  (26, 5, 'Дутуу хэсэг байна, дахин нягтла'),
  (27, 5, 'Зураг сайн байна, тайлбарыг сайжруул'),
  (29, 5, 'Сайн хийсэн. Тайлбараа арай дэлгэрэнгүй бич'),
  (34, 4, 'Сайн хийсэн. Тайлбараа арай дэлгэрэнгүй бич'),
  (36, 4, 'Зураг сайн байна, тайлбарыг сайжруул'),
  (41, 4, 'Гол санаа тодорхой. Эх сурвалжаа заа'),
  (42, 4, 'Бүтэц цэвэр байна. Жишээ нэм'),
  (43, 4, 'Зураг сайн байна, тайлбарыг сайжруул'),
  (49, 5, 'Зөв шийдсэн. Дүгнэлтээ нэмээрэй'),
  (50, 5, 'Дутуу хэсэг байна, дахин нягтла');

INSERT INTO questions (assignment_id, student_id, question, answer, answered_by, answered_at) VALUES
  (2, 9, 'Жишээ нэмж оруулж болох уу?', 'Тийм, жишээ нэмбэл илүү сайн.', 2, NOW()),
  (3, 10, 'Хугацааг сунгах боломжтой юу?', NULL, NULL, NULL),
  (4, 11, 'Хэрэглэх сангийн хувилбар заавал байх уу?', 'Хамгийн сүүлийн тогтвортой хувилбарыг ашиглана.', 2, NOW()),
  (6, 17, 'Даалгаврыг хэдэн хуудсаар бичих вэ?', NULL, NULL, NULL),
  (7, 14, 'Файлыг ямар форматаар илгээх вэ?', 'PDF эсвэл Word форматаар илгээнэ үү.', 3, NOW()),
  (8, 7, 'Жишээ нэмж оруулж болох уу?', 'Тийм, жишээ нэмбэл илүү сайн.', 3, NOW()),
  (10, 9, 'Хэрэглэх сангийн хувилбар заавал байх уу?', 'Хамгийн сүүлийн тогтвортой хувилбарыг ашиглана.', 3, NOW()),
  (11, 18, 'Бүлгээр хийж болох уу?', 'Үгүй, хүн бүр бие даан хийнэ.', 5, NOW()),
  (12, 7, 'Даалгаврыг хэдэн хуудсаар бичих вэ?', NULL, NULL, NULL),
  (14, 13, 'Жишээ нэмж оруулж болох уу?', 'Тийм, жишээ нэмбэл илүү сайн.', 4, NOW()),
  (15, 10, 'Хугацааг сунгах боломжтой юу?', NULL, NULL, NULL),
  (16, 11, 'Хэрэглэх сангийн хувилбар заавал байх уу?', 'Хамгийн сүүлийн тогтвортой хувилбарыг ашиглана.', 4, NOW()),
  (18, 9, 'Даалгаврыг хэдэн хуудсаар бичих вэ?', NULL, NULL, NULL),
  (20, 15, 'Жишээ нэмж оруулж болох уу?', 'Тийм, жишээ нэмбэл илүү сайн.', 6, NOW());

INSERT INTO reviews (course_id, user_id, rating, comment) VALUES
  (1, 8, 4, 'Практик ажил сайн'),
  (1, 11, 5, 'Даалгавар арай их'),
  (2, 9, 5, 'Даалгавар арай их'),
  (2, 12, 3, 'Тайлбар тодорхой'),
  (3, 18, 3, 'Тайлбар тодорхой'),
  (3, 17, 4, 'Сайн заадаг, ойлгомжтой'),
  (4, 11, 4, 'Сайн заадаг, ойлгомжтой'),
  (4, 14, 5, 'Практик ажил сайн'),
  (5, 12, 5, 'Практик ажил сайн'),
  (5, 7, 3, 'Даалгавар арай их'),
  (6, 13, 3, 'Даалгавар арай их'),
  (6, 16, 4, 'Тайлбар тодорхой'),
  (7, 14, 4, 'Тайлбар тодорхой'),
  (7, 9, 5, 'Сайн заадаг, ойлгомжтой'),
  (8, 15, 5, 'Сайн заадаг, ойлгомжтой'),
  (8, 18, 3, 'Практик ажил сайн'),
  (9, 8, 3, 'Практик ажил сайн'),
  (9, 11, 4, 'Даалгавар арай их'),
  (10, 17, 4, 'Даалгавар арай их'),
  (10, 16, 5, 'Тайлбар тодорхой');