-- Run this script as a MySQL administrator.
-- Replace the password before running it.

CREATE DATABASE IF NOT EXISTS templatetester
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

CREATE USER IF NOT EXISTS 'templatetester'@'localhost'
    IDENTIFIED BY 'REPLACE_WITH_YOUR_PASSWORD';

ALTER USER 'templatetester'@'localhost'
    IDENTIFIED BY 'REPLACE_WITH_YOUR_PASSWORD';

GRANT SELECT, INSERT, UPDATE, DELETE
    ON templatetester.*
    TO 'templatetester'@'localhost';

FLUSH PRIVILEGES;