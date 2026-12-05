-- Run once on an existing KyuSeeLab database before starting the updated app.
USE KyuSeeLab;

CREATE TABLE campuses (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(90) NOT NULL UNIQUE
);

INSERT INTO campuses (id, name) VALUES (1, 'Main Campus');

ALTER TABLE laboratories
    ADD COLUMN campus_id INT NULL AFTER id;

UPDATE laboratories SET campus_id = 1;

ALTER TABLE laboratories
    MODIFY id INT NOT NULL AUTO_INCREMENT,
    MODIFY campus_id INT NOT NULL,
    ADD UNIQUE KEY uq_laboratories_campus_name (campus_id, name),
    ADD CONSTRAINT fk_laboratories_campus
        FOREIGN KEY (campus_id) REFERENCES campuses(id);

ALTER TABLE computers
    DROP FOREIGN KEY computers_ibfk_1,
    ADD CONSTRAINT fk_computers_laboratory
        FOREIGN KEY (lab_id) REFERENCES laboratories(id) ON DELETE CASCADE;

ALTER TABLE reports
    ADD COLUMN campus_id INT NULL AFTER lab_id,
    ADD COLUMN lab_name VARCHAR(90) NOT NULL DEFAULT '' AFTER campus_id,
    ADD COLUMN campus_name VARCHAR(90) NOT NULL DEFAULT '' AFTER lab_name;

UPDATE reports r
JOIN laboratories l ON l.id = r.lab_id
JOIN campuses c ON c.id = l.campus_id
SET r.campus_id = c.id, r.lab_name = l.name, r.campus_name = c.name;

ALTER TABLE reports
    MODIFY lab_id INT NULL,
    DROP FOREIGN KEY reports_ibfk_1,
    ADD CONSTRAINT fk_reports_laboratory
        FOREIGN KEY (lab_id) REFERENCES laboratories(id) ON DELETE SET NULL,
    ADD CONSTRAINT fk_reports_campus
        FOREIGN KEY (campus_id) REFERENCES campuses(id) ON DELETE SET NULL;
