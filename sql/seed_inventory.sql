-- Run once on an empty inventory. This is sample data for the hackathon.
USE KyuSeeLab;
START TRANSACTION;

INSERT INTO campuses (id, name) VALUES
    (1,'Main Campus');

INSERT INTO laboratories (id, campus_id, name, location, maintenance) VALUES
    (1,1,'Computer Laboratory 1','Main Building · 2nd floor',FALSE),
    (2,1,'Computer Laboratory 2','Main Building · 2nd floor',FALSE),
    (3,1,'Computer Laboratory 3','Main Building · 3rd floor',FALSE),
    (4,1,'Computer Laboratory 4','Main Building · 3rd floor',TRUE);

INSERT INTO computers (lab_id, number, status, specs) VALUES
    (1,'PC-01','Available','Intel Core i5 · 16 GB RAM · 512 GB SSD · Windows 11'),
    (1,'PC-02','Available','Intel Core i5 · 16 GB RAM · 512 GB SSD · Windows 11'),
    (1,'PC-03','Defective','Intel Core i5 · 16 GB RAM · 512 GB SSD · Windows 11'),
    (1,'PC-04','Available','Intel Core i5 · 16 GB RAM · 512 GB SSD · Windows 11'),
    (1,'PC-05','Available','Intel Core i5 · 16 GB RAM · 512 GB SSD · Windows 11'),
    (1,'PC-06','In use','Intel Core i5 · 16 GB RAM · 512 GB SSD · Windows 11'),
    (1,'PC-07','Available','Intel Core i5 · 16 GB RAM · 512 GB SSD · Windows 11'),
    (1,'PC-08','Available','Intel Core i5 · 16 GB RAM · 512 GB SSD · Windows 11'),
    (1,'PC-09','Maintenance','Intel Core i5 · 16 GB RAM · 512 GB SSD · Windows 11'),
    (1,'PC-10','Available','Intel Core i5 · 16 GB RAM · 512 GB SSD · Windows 11'),
    (1,'PC-11','Available','Intel Core i5 · 16 GB RAM · 512 GB SSD · Windows 11'),
    (1,'PC-12','Defective','Intel Core i5 · 16 GB RAM · 512 GB SSD · Windows 11'),
    (1,'PC-13','Available','Intel Core i5 · 16 GB RAM · 512 GB SSD · Windows 11'),
    (1,'PC-14','Available','Intel Core i5 · 16 GB RAM · 512 GB SSD · Windows 11'),
    (1,'PC-15','In use','Intel Core i5 · 16 GB RAM · 512 GB SSD · Windows 11'),
    (1,'PC-16','Available','Intel Core i5 · 16 GB RAM · 512 GB SSD · Windows 11'),
    (1,'PC-17','Available','Intel Core i5 · 16 GB RAM · 512 GB SSD · Windows 11'),
    (1,'PC-18','In use','Intel Core i5 · 16 GB RAM · 512 GB SSD · Windows 11'),
    (1,'PC-19','Available','Intel Core i5 · 16 GB RAM · 512 GB SSD · Windows 11'),
    (1,'PC-20','Available','Intel Core i5 · 16 GB RAM · 512 GB SSD · Windows 11'),
    (1,'PC-21','Maintenance','Intel Core i5 · 16 GB RAM · 512 GB SSD · Windows 11'),
    (1,'PC-22','Available','Intel Core i5 · 16 GB RAM · 512 GB SSD · Windows 11'),
    (1,'PC-23','Available','Intel Core i5 · 16 GB RAM · 512 GB SSD · Windows 11'),
    (1,'PC-24','In use','Intel Core i5 · 16 GB RAM · 512 GB SSD · Windows 11'),
    (2,'PC-01','Available','Intel Core i5 · 16 GB RAM · 512 GB SSD · Windows 11'),
    (2,'PC-02','Available','Intel Core i5 · 16 GB RAM · 512 GB SSD · Windows 11'),
    (2,'PC-03','Available','Intel Core i5 · 16 GB RAM · 512 GB SSD · Windows 11'),
    (2,'PC-04','Available','Intel Core i5 · 16 GB RAM · 512 GB SSD · Windows 11'),
    (2,'PC-05','Available','Intel Core i5 · 16 GB RAM · 512 GB SSD · Windows 11'),
    (2,'PC-06','Available','Intel Core i5 · 16 GB RAM · 512 GB SSD · Windows 11'),
    (2,'PC-07','Available','Intel Core i5 · 16 GB RAM · 512 GB SSD · Windows 11'),
    (2,'PC-08','Defective','Intel Core i5 · 16 GB RAM · 512 GB SSD · Windows 11'),
    (2,'PC-09','Available','Intel Core i5 · 16 GB RAM · 512 GB SSD · Windows 11'),
    (2,'PC-10','Available','Intel Core i5 · 16 GB RAM · 512 GB SSD · Windows 11'),
    (2,'PC-11','In use','Intel Core i5 · 16 GB RAM · 512 GB SSD · Windows 11'),
    (2,'PC-12','Available','Intel Core i5 · 16 GB RAM · 512 GB SSD · Windows 11'),
    (2,'PC-13','Available','Intel Core i5 · 16 GB RAM · 512 GB SSD · Windows 11'),
    (2,'PC-14','Available','Intel Core i5 · 16 GB RAM · 512 GB SSD · Windows 11'),
    (2,'PC-15','Available','Intel Core i5 · 16 GB RAM · 512 GB SSD · Windows 11'),
    (2,'PC-16','Available','Intel Core i5 · 16 GB RAM · 512 GB SSD · Windows 11'),
    (2,'PC-17','Defective','Intel Core i5 · 16 GB RAM · 512 GB SSD · Windows 11'),
    (2,'PC-18','Available','Intel Core i5 · 16 GB RAM · 512 GB SSD · Windows 11'),
    (2,'PC-19','Available','Intel Core i5 · 16 GB RAM · 512 GB SSD · Windows 11'),
    (2,'PC-20','Available','Intel Core i5 · 16 GB RAM · 512 GB SSD · Windows 11'),
    (2,'PC-21','Available','Intel Core i5 · 16 GB RAM · 512 GB SSD · Windows 11'),
    (2,'PC-22','In use','Intel Core i5 · 16 GB RAM · 512 GB SSD · Windows 11'),
    (2,'PC-23','Available','Intel Core i5 · 16 GB RAM · 512 GB SSD · Windows 11'),
    (2,'PC-24','Available','Intel Core i5 · 16 GB RAM · 512 GB SSD · Windows 11'),
    (3,'PC-01','Available','Intel Core i5 · 16 GB RAM · 512 GB SSD · Windows 11'),
    (3,'PC-02','Available','Intel Core i5 · 16 GB RAM · 512 GB SSD · Windows 11'),
    (3,'PC-03','Available','Intel Core i5 · 16 GB RAM · 512 GB SSD · Windows 11'),
    (3,'PC-04','Available','Intel Core i5 · 16 GB RAM · 512 GB SSD · Windows 11'),
    (3,'PC-05','Available','Intel Core i5 · 16 GB RAM · 512 GB SSD · Windows 11'),
    (3,'PC-06','Available','Intel Core i5 · 16 GB RAM · 512 GB SSD · Windows 11'),
    (3,'PC-07','Available','Intel Core i5 · 16 GB RAM · 512 GB SSD · Windows 11'),
    (3,'PC-08','Available','Intel Core i5 · 16 GB RAM · 512 GB SSD · Windows 11'),
    (3,'PC-09','Available','Intel Core i5 · 16 GB RAM · 512 GB SSD · Windows 11'),
    (3,'PC-10','Available','Intel Core i5 · 16 GB RAM · 512 GB SSD · Windows 11'),
    (3,'PC-11','Available','Intel Core i5 · 16 GB RAM · 512 GB SSD · Windows 11'),
    (3,'PC-12','Available','Intel Core i5 · 16 GB RAM · 512 GB SSD · Windows 11'),
    (3,'PC-13','Available','Intel Core i5 · 16 GB RAM · 512 GB SSD · Windows 11'),
    (3,'PC-14','Available','Intel Core i5 · 16 GB RAM · 512 GB SSD · Windows 11'),
    (3,'PC-15','Available','Intel Core i5 · 16 GB RAM · 512 GB SSD · Windows 11'),
    (3,'PC-16','Available','Intel Core i5 · 16 GB RAM · 512 GB SSD · Windows 11'),
    (3,'PC-17','Available','Intel Core i5 · 16 GB RAM · 512 GB SSD · Windows 11'),
    (3,'PC-18','Available','Intel Core i5 · 16 GB RAM · 512 GB SSD · Windows 11'),
    (3,'PC-19','Available','Intel Core i5 · 16 GB RAM · 512 GB SSD · Windows 11'),
    (3,'PC-20','Available','Intel Core i5 · 16 GB RAM · 512 GB SSD · Windows 11'),
    (3,'PC-21','Available','Intel Core i5 · 16 GB RAM · 512 GB SSD · Windows 11'),
    (3,'PC-22','Available','Intel Core i5 · 16 GB RAM · 512 GB SSD · Windows 11'),
    (3,'PC-23','Available','Intel Core i5 · 16 GB RAM · 512 GB SSD · Windows 11'),
    (3,'PC-24','Available','Intel Core i5 · 16 GB RAM · 512 GB SSD · Windows 11'),
    (4,'PC-01','Maintenance','Intel Core i5 · 16 GB RAM · 512 GB SSD · Windows 11'),
    (4,'PC-02','Maintenance','Intel Core i5 · 16 GB RAM · 512 GB SSD · Windows 11'),
    (4,'PC-03','Maintenance','Intel Core i5 · 16 GB RAM · 512 GB SSD · Windows 11'),
    (4,'PC-04','Maintenance','Intel Core i5 · 16 GB RAM · 512 GB SSD · Windows 11'),
    (4,'PC-05','Defective','Intel Core i5 · 16 GB RAM · 512 GB SSD · Windows 11'),
    (4,'PC-06','Maintenance','Intel Core i5 · 16 GB RAM · 512 GB SSD · Windows 11'),
    (4,'PC-07','Maintenance','Intel Core i5 · 16 GB RAM · 512 GB SSD · Windows 11'),
    (4,'PC-08','Maintenance','Intel Core i5 · 16 GB RAM · 512 GB SSD · Windows 11'),
    (4,'PC-09','Maintenance','Intel Core i5 · 16 GB RAM · 512 GB SSD · Windows 11'),
    (4,'PC-10','Maintenance','Intel Core i5 · 16 GB RAM · 512 GB SSD · Windows 11'),
    (4,'PC-11','Maintenance','Intel Core i5 · 16 GB RAM · 512 GB SSD · Windows 11'),
    (4,'PC-12','Available','Intel Core i5 · 16 GB RAM · 512 GB SSD · Windows 11'),
    (4,'PC-13','Maintenance','Intel Core i5 · 16 GB RAM · 512 GB SSD · Windows 11'),
    (4,'PC-14','Maintenance','Intel Core i5 · 16 GB RAM · 512 GB SSD · Windows 11'),
    (4,'PC-15','Defective','Intel Core i5 · 16 GB RAM · 512 GB SSD · Windows 11'),
    (4,'PC-16','Maintenance','Intel Core i5 · 16 GB RAM · 512 GB SSD · Windows 11'),
    (4,'PC-17','Maintenance','Intel Core i5 · 16 GB RAM · 512 GB SSD · Windows 11'),
    (4,'PC-18','Available','Intel Core i5 · 16 GB RAM · 512 GB SSD · Windows 11'),
    (4,'PC-19','Available','Intel Core i5 · 16 GB RAM · 512 GB SSD · Windows 11'),
    (4,'PC-20','Available','Intel Core i5 · 16 GB RAM · 512 GB SSD · Windows 11'),
    (4,'PC-21','Available','Intel Core i5 · 16 GB RAM · 512 GB SSD · Windows 11'),
    (4,'PC-22','Available','Intel Core i5 · 16 GB RAM · 512 GB SSD · Windows 11'),
    (4,'PC-23','Available','Intel Core i5 · 16 GB RAM · 512 GB SSD · Windows 11'),
    (4,'PC-24','Available','Intel Core i5 · 16 GB RAM · 512 GB SSD · Windows 11');

INSERT INTO applications (computer_id, name, installed)
SELECT c.id, a.name, a.position <= CASE
    WHEN c.lab_id = 1 AND c.number = 'PC-03' THEN 5
    WHEN c.lab_id = 1 AND c.number IN ('PC-07', 'PC-09') THEN 4
    WHEN c.lab_id > 1 AND c.number IN ('PC-01', 'PC-02', 'PC-03') THEN 4
    ELSE 6 END
FROM computers c
CROSS JOIN (
    SELECT 1 AS position, 'Visual Studio Code' AS name UNION ALL
    SELECT 2, 'Google Chrome' UNION ALL SELECT 3, 'MySQL Workbench' UNION ALL
    SELECT 4, 'Java JDK 21' UNION ALL SELECT 5, 'Adobe Photoshop' UNION ALL SELECT 6, 'Blender'
) a ORDER BY c.id, a.position;

COMMIT;
