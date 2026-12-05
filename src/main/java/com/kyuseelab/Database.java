/*
 * Click nbfs://nbhost/SystemFileSystem/Templates/Licenses/license-default.txt to change this license
 * Click nbfs://nbhost/SystemFileSystem/Templates/Classes/Class.java to edit this template
 */
package com.kyuseelab;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;

public class Database {

    public static Connection getConnection() throws SQLException {
        String url = System.getenv("DB_URL");
        String username = System.getenv("DB_USER");
        String password = System.getenv("DB_PASSWORD");

        if (url == null || url.isBlank()
            || username == null || username.isBlank()
            || password == null || password.isBlank()) {
            throw new IllegalStateException(
                "Set DB_URL, DB_USER, and DB_PASSWORD, then restart KyuSeeLab."
            );
        }
        return DriverManager.getConnection(url, username, password);
    }
}

