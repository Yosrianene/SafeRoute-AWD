-- Base et utilisateur MySQL du MS6 Feedback Service
CREATE DATABASE IF NOT EXISTS feedback_db;
CREATE USER IF NOT EXISTS 'feedback_svc'@'localhost' IDENTIFIED BY 'feedback_pwd';
GRANT ALL PRIVILEGES ON feedback_db.* TO 'feedback_svc'@'localhost';
FLUSH PRIVILEGES;
