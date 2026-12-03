-- Run this script as a MySQL administrator.
-- Replace the password before running it.

CREATE DATABASE IF NOT EXISTS KyuSeeLab
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

CREATE USER IF NOT EXISTS 'KyuSeeLab'@'localhost'
    IDENTIFIED BY '1234';

ALTER USER 'KyuSeeLab'@'localhost'
    IDENTIFIED BY '1234';

GRANT SELECT, INSERT, UPDATE, DELETE
    ON KyuSeeLab.*
    TO 'KyuSeeLab'@'localhost';

FLUSH PRIVILEGES;
