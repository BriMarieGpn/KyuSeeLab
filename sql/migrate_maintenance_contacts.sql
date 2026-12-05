USE KyuSeeLab;

CREATE TABLE IF NOT EXISTS maintenance_contacts (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(90) NOT NULL,
    phone VARCHAR(24) NOT NULL,
    facebook_url VARCHAR(255) NOT NULL DEFAULT '',
    instagram_url VARCHAR(255) NOT NULL DEFAULT '',
    other_social_url VARCHAR(255) NOT NULL DEFAULT '',
    available BOOLEAN NOT NULL DEFAULT TRUE
);
