/*
 * Click nbfs://nbhost/SystemFileSystem/Templates/Licenses/license-default.txt to change this license
 * Click nbfs://nbhost/SystemFileSystem/Templates/Classes/Class.java to edit this template
 */
package com.kyuseelab;

/**
 *
 * @author rhejie carl
 */

import java.sql.Connection;
import java.sql.ResultSet;
import java.sql.Statement;

public class DatabaseTest {

    public static void main(String[] args) {
        try (
            Connection connection = Database.getConnection();
            Statement statement = connection.createStatement();
            ResultSet result = statement.executeQuery(
                "SELECT CURRENT_USER(), DATABASE()"
            )
        ) {
            if (result.next()) {
                System.out.println("MySQL connection successful!");
                System.out.println("Account: " + result.getString(1));
                System.out.println("Database: " + result.getString(2));
            }
        } catch (Exception exception) {
            System.err.println(
                "Connection failed: " + exception.getMessage()
            );
        }
    }
}
