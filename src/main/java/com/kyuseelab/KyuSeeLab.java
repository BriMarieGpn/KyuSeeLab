/*
 * Click nbfs://nbhost/SystemFileSystem/Templates/Licenses/license-default.txt to change this license
 */

package com.kyuseelab;

/**
 *
 * @author rhejie carl
 */
import io.javalin.Javalin;
import io.javalin.http.staticfiles.Location;
import java.sql.Connection;
import java.sql.ResultSet;
import java.sql.Statement;
import java.util.Map;

public class KyuSeeLab {
    public static void main(String[] args) {
        String portValue = System.getenv("KYUSEELAB_PORT");
        int port = parsePort(portValue);
        Javalin app = Javalin.create(config -> {

            config.staticFiles.add(files -> {
                files.directory = "/public";
                files.location = Location.CLASSPATH;
            });

            WorkspaceApi.configure(config, port);

            config.routes.get("/api/health", ctx -> {
                try (
                    Connection connection = Database.getConnection();
                    Statement statement = connection.createStatement();
                    ResultSet result = statement.executeQuery("SELECT 1")
                ) {
                    if (!result.next() || result.getInt(1) != 1) {
                        throw new IllegalStateException(
                            "Unexpected database response"
                        );
                    }

                    ctx.json(Map.of(
                        "status", "ok",
                        "message", "Frontend, Javalin, and MySQL are connected!"
                    ));

                } catch (Exception exception) {
                    System.err.println(
                        "Database health check failed: "
                            + exception.getMessage()
                    );

                    ctx.status(503).json(Map.of(
                        "status", "error",
                        "message", "Database connection failed."
                    ));
                }
            });

        });

        app.start("127.0.0.1", port);
    }

    private static int parsePort(String value) {
        if (value == null || value.isBlank()) return 7070;
        try {
            int port = Integer.parseInt(value.trim());
            if (port >= 1 && port <= 65535) return port;
        } catch (NumberFormatException ignored) {}
        throw new IllegalArgumentException(
            "KYUSEELAB_PORT must be a whole number from 1 to 65535."
        );
    }
}
