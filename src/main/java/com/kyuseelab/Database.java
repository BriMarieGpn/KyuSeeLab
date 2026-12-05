/*
 * Click nbfs://nbhost/SystemFileSystem/Templates/Licenses/license-default.txt to change this license
 * Click nbfs://nbhost/SystemFileSystem/Templates/Classes/Class.java to edit this template
 */
package com.kyuseelab;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;

public class Database {
    private static final String USERNAME = "kyuseelab_app";

    public static Connection getConnection() throws SQLException {
        String url = System.getenv("DB_URL");
        String password = System.getenv("DB_PASSWORD");

        if (url == null || password == null) {
            throw new IllegalStateException(
                "Set DB_URL and DB_PASSWORD, then restart the application."
            );
        }
        return DriverManager.getConnection(url, USERNAME, password);
    }
}

