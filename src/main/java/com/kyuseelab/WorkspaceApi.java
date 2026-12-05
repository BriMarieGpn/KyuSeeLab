package com.kyuseelab;

import com.password4j.Password;
import io.javalin.config.JavalinConfig;
import io.javalin.http.Context;
import java.net.URI;
import java.net.URISyntaxException;
import java.nio.charset.StandardCharsets;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

public final class WorkspaceApi {
    private static final Set<String> COMPUTER_STATUSES = Set.of("Available", "In use", "Defective", "Maintenance");
    private static final Set<String> REPORT_STATUSES = Set.of("Pending", "In progress", "Resolved");
    private static final Set<String> CATEGORIES = Set.of("Hardware", "Software", "Network");

    private WorkspaceApi() {}

    public record User(String id, String name, String program, String role) {}
    public record Campus(int id, String name) {}
    public record Lab(int id, int campusId, String name, String location, boolean maintenance) {}
    public record Application(String name, boolean installed) {}
    public record Computer(String id, int labId, String number, String status, String specs,
                           List<Application> applications, String updatedAt) {}
    public record Report(long id, Integer labId, Integer campusId, String labName, String campusName,
                         String number, String title, String description,
                         String category, String status, String studentId, String studentName,
                         String remarks, String createdAt) {}
    public record Login(String id, String role, String password) {}
    public record Registration(String id, String name, String program, String password) {}
    public record Issue(String computerId, String description, String category) {}
    public record ReportUpdate(String status, String remarks) {}
    public record MaintenanceContact(long id, String name, String phone, String facebookUrl,
                                     String instagramUrl, String otherSocialUrl, boolean available) {}
    public record MaintenanceContactInput(String name, String phone, String facebookUrl,
                                          String instagramUrl, String otherSocialUrl, boolean available) {}
    public record ComputerInput(String number, int labId, String status, String specs,
                                List<Application> applications) {}
    public record CampusInput(String name) {}
    public record LaboratoryInput(int campusId, String name, String location, boolean maintenance) {}

    private static final class Problem extends RuntimeException {
        final int status;
        Problem(int status, String message) {
            super(message);
            this.status = status;
        }
    }

    static void configure(JavalinConfig config, int port) {
        config.http.maxRequestSize = 65_536;
        Set<String> localOrigins = Set.of("http://localhost:" + port, "http://127.0.0.1:" + port);
        config.routes.before("/api/*", ctx -> {
            ctx.header("Cache-Control", "no-store");
            String origin = ctx.header("Origin");
            if (origin != null && !localOrigins.contains(origin)) {
                throw new Problem(403, "Open KyuSeeLab on localhost to make changes.");
            }
        });
        config.routes.exception(Problem.class, (error, ctx) -> ctx.status(error.status).json(Map.of("message", error.getMessage())));
        config.routes.exception(SQLException.class, (error, ctx) -> {
            System.err.println("Workspace database operation failed. SQL state: " + error.getSQLState());
            ctx.status(503).json(Map.of("message", "The database is unavailable. Check the connection and schema."));
        });
        config.routes.get("/api/session", ctx -> {
            Map<String, Object> response = new LinkedHashMap<>();
            response.put("user", ctx.sessionAttribute("user"));
            ctx.json(response);
        });
        config.routes.post("/api/session", WorkspaceApi::login);
        config.routes.delete("/api/session", ctx -> {
            var session = ctx.req().getSession(false);
            if (session != null) session.invalidate();
            ctx.json(Map.of());
        });
        config.routes.post("/api/accounts", WorkspaceApi::register);
        config.routes.get("/api/workspace", WorkspaceApi::workspace);
        config.routes.post("/api/campuses", WorkspaceApi::createCampus);
        config.routes.put("/api/campuses/{id}", WorkspaceApi::updateCampus);
        config.routes.delete("/api/campuses/{id}", WorkspaceApi::removeCampus);
        config.routes.post("/api/laboratories", WorkspaceApi::createLaboratory);
        config.routes.delete("/api/laboratories/{id}", WorkspaceApi::removeLaboratory);
        config.routes.post("/api/reports", WorkspaceApi::submitIssue);
        config.routes.put("/api/reports/{id}", WorkspaceApi::updateReport);
        config.routes.post("/api/maintenance-contacts", WorkspaceApi::createMaintenanceContact);
        config.routes.put("/api/maintenance-contacts/{id}", WorkspaceApi::updateMaintenanceContact);
        config.routes.delete("/api/maintenance-contacts/{id}", WorkspaceApi::removeMaintenanceContact);
        config.routes.post("/api/computers", ctx -> saveComputer(ctx, null));
        config.routes.put("/api/computers/{id}", ctx -> saveComputer(ctx, id(ctx.pathParam("id"))));
        config.routes.delete("/api/computers/{id}", WorkspaceApi::removeComputer);
    }

    private static <T> T body(Context ctx, Class<T> type) {
        String contentType = ctx.contentType();
        if (contentType == null || !contentType.split(";")[0].trim().equalsIgnoreCase("application/json")) {
            throw new Problem(415, "Send a JSON request.");
        }
        try {
            T value = ctx.bodyAsClass(type);
            if (value != null) return value;
        } catch (Exception error) {
            throw new Problem(400, "Enter valid request data.");
        }
        throw new Problem(400, "Enter valid request data.");
    }

    private static String field(String value, int max, String message) {
        if (value == null || value.isBlank() || value.length() > max) throw new Problem(400, message);
        return value.strip();
    }

    private static String choice(String value, Set<String> choices, String message) {
        if (value == null || !choices.contains(value)) throw new Problem(400, message);
        return value;
    }

    private static long id(String value) {
        try {
            long number = Long.parseLong(value);
            if (number > 0) return number;
        } catch (NumberFormatException ignored) {}
        throw new Problem(400, "Enter a valid record ID.");
    }

    private static User requireUser(Context ctx, String role) {
        User user = ctx.sessionAttribute("user");
        if (user == null) throw new Problem(401, "Sign in to continue.");
        if (role != null && !role.equals(user.role())) throw new Problem(403, "This action is unavailable for your account type.");
        return user;
    }

    private static boolean validPassword(String password) {
        return password != null && password.length() >= 8 && !password.isBlank()
            && password.getBytes(StandardCharsets.UTF_8).length <= 72;
    }

    private static String hashPassword(String password) {
        if (!validPassword(password)) throw new Problem(400, "Use a password of at least 8 characters and at most 72 UTF-8 bytes.");
        return Password.hash(password).withBcrypt().getResult();
    }

    private static void login(Context ctx) throws SQLException {
        Login request = body(ctx, Login.class);
        String role = choice(request.role(), Set.of("student", "staff"), "Choose an account type.");
        String accountId = field(request.id(), 24, "Enter your account ID.");
        if ("student".equals(role) && !accountId.matches("\\d{2}-\\d{4}")) {
            throw new Problem(400, "Use the student ID format 25-0579.");
        }
        User user;
        try (Connection connection = Database.getConnection();
             PreparedStatement query = connection.prepareStatement("SELECT id, name, program, role, password_hash FROM users WHERE id = ? AND role = ?")) {
            query.setString(1, accountId);
            query.setString(2, role);
            try (ResultSet result = query.executeQuery()) {
                if (!result.next() || !validPassword(request.password())
                    || !Password.check(request.password(), result.getString("password_hash")).withBcrypt()) {
                    throw new Problem(401, "Check your ID and password.");
                }
                user = new User(result.getString("id"), result.getString("name"), result.getString("program"), result.getString("role"));
            }
        }
        var previous = ctx.req().getSession(false);
        if (previous != null) previous.invalidate();
        ctx.req().getSession(true).setMaxInactiveInterval(8 * 60 * 60);
        ctx.sessionAttribute("user", user);
        ctx.json(Map.of("user", user));
    }

    private static void register(Context ctx) throws SQLException {
        Registration request = body(ctx, Registration.class);
        String accountId = field(request.id(), 7, "Enter your student ID.");
        if (!accountId.matches("\\d{2}-\\d{4}")) throw new Problem(400, "Use the student ID format 25-0579.");
        String name = field(request.name(), 90, "Enter your full name.");
        String program = field(request.program(), 90, "Enter your program.");
        String passwordHash = hashPassword(request.password());
        try (Connection connection = Database.getConnection()) {
            insertUser(connection, accountId, name, program, "student", passwordHash);
        } catch (SQLException error) {
            if (error.getErrorCode() == 1062) throw new Problem(409, "This student ID is already registered. Sign in or contact laboratory personnel.");
            throw error;
        }
        ctx.status(201).json(Map.of("id", accountId));
    }

    private static void insertUser(Connection connection, String id, String name, String program, String role, String hash) throws SQLException {
        try (PreparedStatement insert = connection.prepareStatement("INSERT INTO users (id, name, program, role, password_hash) VALUES (?, ?, ?, ?, ?)")) {
            insert.setString(1, id);
            insert.setString(2, name);
            insert.setString(3, program);
            insert.setString(4, role);
            insert.setString(5, hash);
            insert.executeUpdate();
        }
    }

    public static void main(String[] args) throws SQLException {
        if (args.length != 2 || System.console() == null) {
            System.err.println("Usage in a terminal: WorkspaceApi <staff-id> <staff-name>");
            throw new IllegalArgumentException("Staff ID, name, and an interactive terminal are required.");
        }
        char[] password = System.console().readPassword("New staff password: ");
        if (password == null) throw new IllegalArgumentException("Password is required.");
        try (Connection connection = Database.getConnection()) {
            insertUser(connection, field(args[0], 24, "Enter a staff ID."), field(args[1], 90, "Enter a staff name."),
                "Staff account", "staff", hashPassword(new String(password)));
            System.out.println("Staff account created.");
        } finally {
            java.util.Arrays.fill(password, '\0');
        }
    }

    private static void workspace(Context ctx) throws SQLException {
        User user = requireUser(ctx, null);
        try (Connection connection = Database.getConnection()) {
            connection.setReadOnly(true);
            connection.setAutoCommit(false);
            List<Campus> campuses = new ArrayList<>();
            try (Statement statement = connection.createStatement();
                 ResultSet result = statement.executeQuery("SELECT id, name FROM campuses ORDER BY name")) {
                while (result.next()) campuses.add(new Campus(result.getInt(1), result.getString(2)));
            }
            List<Lab> labs = new ArrayList<>();
            try (Statement statement = connection.createStatement();
                 ResultSet result = statement.executeQuery("SELECT id, campus_id, name, location, maintenance FROM laboratories ORDER BY campus_id, id")) {
                while (result.next()) labs.add(new Lab(result.getInt(1), result.getInt(2), result.getString(3), result.getString(4), result.getBoolean(5)));
            }
            Map<Long, List<Application>> applications = new LinkedHashMap<>();
            try (Statement statement = connection.createStatement();
                 ResultSet result = statement.executeQuery("SELECT computer_id, name, installed FROM applications ORDER BY id")) {
                while (result.next()) {
                    applications.computeIfAbsent(result.getLong(1), key -> new ArrayList<>())
                        .add(new Application(result.getString(2), result.getBoolean(3)));
                }
            }
            List<Computer> computers = new ArrayList<>();
            try (Statement statement = connection.createStatement();
                 ResultSet result = statement.executeQuery("SELECT id, lab_id, number, status, specs, updated_at FROM computers ORDER BY lab_id, number")) {
                while (result.next()) {
                    long computerId = result.getLong(1);
                    computers.add(new Computer(Long.toString(computerId), result.getInt(2), result.getString(3), result.getString(4),
                        result.getString(5), applications.getOrDefault(computerId, List.of()), result.getTimestamp(6).toInstant().toString()));
                }
            }
            List<Report> reports = new ArrayList<>();
            boolean student = user.role().equals("student");
            String sql = """
                SELECT r.id, r.lab_id, r.campus_id, r.lab_name, r.campus_name, r.number,
                       r.title, r.description, r.category, r.status, r.student_id, u.name,
                       r.remarks, r.created_at
                FROM reports r JOIN users u ON r.student_id = u.id
                """ + (student ? "WHERE r.student_id = ? " : "") + "ORDER BY r.id DESC";
            try (PreparedStatement query = connection.prepareStatement(sql)) {
                if (student) query.setString(1, user.id());
                try (ResultSet result = query.executeQuery()) {
                    while (result.next()) {
                        int labId = result.getInt(2);
                        Integer savedLabId = result.wasNull() ? null : labId;
                        int campusId = result.getInt(3);
                        Integer savedCampusId = result.wasNull() ? null : campusId;
                        reports.add(new Report(result.getLong(1), savedLabId, savedCampusId, result.getString(4),
                            result.getString(5), result.getString(6), result.getString(7), result.getString(8),
                            result.getString(9), result.getString(10), result.getString(11), result.getString(12),
                            result.getString(13), result.getTimestamp(14).toInstant().toString()));
                    }
                }
            }
            List<MaintenanceContact> maintenanceContacts = new ArrayList<>();
            try (Statement statement = connection.createStatement();
                 ResultSet result = statement.executeQuery(
                     "SELECT id, name, phone, facebook_url, instagram_url, other_social_url, available FROM maintenance_contacts ORDER BY available DESC, name")) {
                while (result.next()) {
                    maintenanceContacts.add(new MaintenanceContact(result.getLong(1), result.getString(2),
                        result.getString(3), result.getString(4), result.getString(5), result.getString(6),
                        result.getBoolean(7)));
                }
            }
            connection.commit();
            ctx.json(Map.of("campuses", campuses, "laboratories", labs, "computers", computers,
                "reports", reports, "maintenanceContacts", maintenanceContacts));
        }
    }

    private static MaintenanceContactInput maintenanceContactInput(Context ctx) {
        MaintenanceContactInput request = body(ctx, MaintenanceContactInput.class);
        String name = field(request.name(), 90, "Enter a maintenance person's name.");
        String phone = field(request.phone(), 24, "Enter a valid phone number.");
        long phoneDigits = phone.chars().filter(Character::isDigit).count();
        if (!phone.matches("[0-9+().\\- ]{7,24}") || phoneDigits < 7 || phoneDigits > 15) {
            throw new Problem(400, "Use a phone number with 7 to 15 digits.");
        }
        return new MaintenanceContactInput(name, phone,
            optionalHttpsUrl(request.facebookUrl(), "Facebook"),
            optionalHttpsUrl(request.instagramUrl(), "Instagram"),
            optionalHttpsUrl(request.otherSocialUrl(), "Other social"), request.available());
    }

    private static String optionalHttpsUrl(String value, String label) {
        String url = value == null ? "" : value.strip();
        if (url.length() > 255) throw new Problem(400, label + " link must be 255 characters or fewer.");
        if (url.isEmpty()) return url;
        try {
            URI parsed = new URI(url);
            if (!"https".equalsIgnoreCase(parsed.getScheme()) || parsed.getHost() == null || parsed.getUserInfo() != null) {
                throw new Problem(400, label + " link must be a valid HTTPS URL.");
            }
        } catch (URISyntaxException error) {
            throw new Problem(400, label + " link must be a valid HTTPS URL.");
        }
        return url;
    }

    private static void createMaintenanceContact(Context ctx) throws SQLException {
        requireUser(ctx, "staff");
        MaintenanceContactInput request = maintenanceContactInput(ctx);
        try (Connection connection = Database.getConnection();
             PreparedStatement insert = connection.prepareStatement(
                 "INSERT INTO maintenance_contacts (name, phone, facebook_url, instagram_url, other_social_url, available) VALUES (?, ?, ?, ?, ?, ?)",
                 Statement.RETURN_GENERATED_KEYS)) {
            insert.setString(1, request.name());
            insert.setString(2, request.phone());
            insert.setString(3, request.facebookUrl());
            insert.setString(4, request.instagramUrl());
            insert.setString(5, request.otherSocialUrl());
            insert.setBoolean(6, request.available());
            insert.executeUpdate();
            ctx.status(201).json(Map.of("id", generatedId(insert)));
        }
    }

    private static void updateMaintenanceContact(Context ctx) throws SQLException {
        requireUser(ctx, "staff");
        MaintenanceContactInput request = maintenanceContactInput(ctx);
        long contactId = id(ctx.pathParam("id"));
        try (Connection connection = Database.getConnection();
             PreparedStatement update = connection.prepareStatement(
                 "UPDATE maintenance_contacts SET name = ?, phone = ?, facebook_url = ?, instagram_url = ?, other_social_url = ?, available = ? WHERE id = ?")) {
            update.setString(1, request.name());
            update.setString(2, request.phone());
            update.setString(3, request.facebookUrl());
            update.setString(4, request.instagramUrl());
            update.setString(5, request.otherSocialUrl());
            update.setBoolean(6, request.available());
            update.setLong(7, contactId);
            if (update.executeUpdate() == 0) {
                try (PreparedStatement exists = connection.prepareStatement("SELECT 1 FROM maintenance_contacts WHERE id = ?")) {
                    exists.setLong(1, contactId);
                    try (ResultSet result = exists.executeQuery()) {
                        if (!result.next()) throw new Problem(404, "Maintenance contact not found.");
                    }
                }
            }
        }
        ctx.json(Map.of());
    }

    private static void removeMaintenanceContact(Context ctx) throws SQLException {
        requireUser(ctx, "staff");
        try (Connection connection = Database.getConnection();
             PreparedStatement delete = connection.prepareStatement("DELETE FROM maintenance_contacts WHERE id = ?")) {
            delete.setLong(1, id(ctx.pathParam("id")));
            if (delete.executeUpdate() == 0) throw new Problem(404, "Maintenance contact not found.");
        }
        ctx.json(Map.of());
    }

    private static void createCampus(Context ctx) throws SQLException {
        requireUser(ctx, "staff");
        CampusInput request = body(ctx, CampusInput.class);
        String name = field(request.name(), 90, "Enter a campus name.");
        try (Connection connection = Database.getConnection();
             PreparedStatement insert = connection.prepareStatement("INSERT INTO campuses (name) VALUES (?)", Statement.RETURN_GENERATED_KEYS)) {
            insert.setString(1, name);
            insert.executeUpdate();
            ctx.status(201).json(Map.of("id", generatedId(insert)));
        } catch (SQLException error) {
            if (error.getErrorCode() == 1062) throw new Problem(409, "A campus with this name already exists.");
            throw error;
        }
    }

    private static void removeCampus(Context ctx) throws SQLException {
        requireUser(ctx, "staff");
        try (Connection connection = Database.getConnection();
             PreparedStatement delete = connection.prepareStatement("DELETE FROM campuses WHERE id = ?")) {
            delete.setLong(1, id(ctx.pathParam("id")));
            if (delete.executeUpdate() == 0) throw new Problem(404, "Campus not found.");
        } catch (SQLException error) {
            if (error.getErrorCode() == 1451) throw new Problem(409, "Remove the campus laboratories before deleting this campus.");
            throw error;
        }
        ctx.json(Map.of());
    }

    private static void updateCampus(Context ctx) throws SQLException {
        requireUser(ctx, "staff");
        CampusInput request = body(ctx, CampusInput.class);
        String name = field(request.name(), 90, "Enter a campus name.");
        long campusId = id(ctx.pathParam("id"));
        try (Connection connection = Database.getConnection();
             PreparedStatement update = connection.prepareStatement("UPDATE campuses SET name = ? WHERE id = ?")) {
            update.setString(1, name);
            update.setLong(2, campusId);
            if (update.executeUpdate() == 0) {
                try (PreparedStatement exists = connection.prepareStatement("SELECT 1 FROM campuses WHERE id = ?")) {
                    exists.setLong(1, campusId);
                    try (ResultSet result = exists.executeQuery()) {
                        if (!result.next()) throw new Problem(404, "Campus not found.");
                    }
                }
            }
        } catch (SQLException error) {
            if (error.getErrorCode() == 1062) throw new Problem(409, "A campus with this name already exists.");
            throw error;
        }
        ctx.json(Map.of());
    }

    private static void createLaboratory(Context ctx) throws SQLException {
        requireUser(ctx, "staff");
        LaboratoryInput request = body(ctx, LaboratoryInput.class);
        String name = field(request.name(), 90, "Enter a laboratory name.");
        String location = field(request.location(), 100, "Enter a laboratory location.");
        try (Connection connection = Database.getConnection();
             PreparedStatement insert = connection.prepareStatement(
                 "INSERT INTO laboratories (campus_id, name, location, maintenance) VALUES (?, ?, ?, ?)",
                 Statement.RETURN_GENERATED_KEYS)) {
            insert.setInt(1, request.campusId());
            insert.setString(2, name);
            insert.setString(3, location);
            insert.setBoolean(4, request.maintenance());
            insert.executeUpdate();
            ctx.status(201).json(Map.of("id", generatedId(insert)));
        } catch (SQLException error) {
            if (error.getErrorCode() == 1452) throw new Problem(400, "Choose an existing campus.");
            if (error.getErrorCode() == 1062) throw new Problem(409, "A laboratory with this name already exists in the campus.");
            throw error;
        }
    }

    private static void removeLaboratory(Context ctx) throws SQLException {
        requireUser(ctx, "staff");
        try (Connection connection = Database.getConnection();
             PreparedStatement delete = connection.prepareStatement("DELETE FROM laboratories WHERE id = ?")) {
            delete.setLong(1, id(ctx.pathParam("id")));
            if (delete.executeUpdate() == 0) throw new Problem(404, "Laboratory not found.");
        }
        ctx.json(Map.of());
    }

    private static void submitIssue(Context ctx) throws SQLException {
        User user = requireUser(ctx, "student");
        Issue issue = body(ctx, Issue.class);
        String category = choice(issue.category(), CATEGORIES, "Choose an issue category.");
        String description = field(issue.description(), 1500, "Provide an issue description of up to 1500 characters.");
        String title = description.lines().findFirst().orElse(description);
        int titleEnd = title.offsetByCodePoints(0, Math.min(75, title.codePointCount(0, title.length())));
        String sql = """
            INSERT INTO reports (lab_id, campus_id, lab_name, campus_name, number, student_id, title, description, category)
            SELECT l.id, l.campus_id, l.name, c.name, pc.number, ?, ?, ?, ?
            FROM computers pc JOIN laboratories l ON l.id = pc.lab_id
            JOIN campuses c ON c.id = l.campus_id WHERE pc.id = ?
            """;
        try (Connection connection = Database.getConnection();
             PreparedStatement insert = connection.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)) {
            insert.setString(1, user.id());
            insert.setString(2, title.substring(0, titleEnd));
            insert.setString(3, description);
            insert.setString(4, category);
            insert.setLong(5, id(issue.computerId()));
            if (insert.executeUpdate() == 0) throw new Problem(404, "Computer not found.");
            ctx.status(201).json(Map.of("id", generatedId(insert), "status", "Pending"));
        }
    }

    private static void updateReport(Context ctx) throws SQLException {
        requireUser(ctx, "staff");
        ReportUpdate request = body(ctx, ReportUpdate.class);
        String status = choice(request.status(), REPORT_STATUSES, "Choose a report status.");
        if (request.remarks() == null || request.remarks().length() > 1500) throw new Problem(400, "Enter up to 1500 characters for remarks.");
        try (Connection connection = Database.getConnection();
             PreparedStatement update = connection.prepareStatement("UPDATE reports SET status = ?, remarks = ? WHERE id = ?")) {
            update.setString(1, status);
            update.setString(2, request.remarks().strip());
            update.setLong(3, id(ctx.pathParam("id")));
            if (update.executeUpdate() == 0) throw new Problem(404, "Report not found.");
        }
        ctx.json(Map.of());
    }

    private static void saveComputer(Context ctx, Long existingId) throws SQLException {
        requireUser(ctx, "staff");
        ComputerInput request = body(ctx, ComputerInput.class);
        String number = field(request.number(), 24, "Enter a computer number.").toUpperCase(Locale.ROOT);
        if (number.length() > 24) throw new Problem(400, "Use up to 24 characters for the computer number.");
        String status = choice(request.status(), COMPUTER_STATUSES, "Choose a computer status.");
        String specs = field(request.specs(), 300, "Enter computer specifications.");
        if (request.applications() == null || request.applications().size() > 60) throw new Problem(400, "Enter up to 60 applications.");
        List<Application> applications = new ArrayList<>();
        for (Application application : request.applications()) {
            String name = field(application == null ? null : application.name(), 100, "Enter a name for each application.");
            applications.add(new Application(name, application.installed()));
        }
        try (Connection connection = Database.getConnection()) {
            connection.setAutoCommit(false);
            long computerId;
            try {
                String sql = existingId == null
                    ? "INSERT INTO computers (lab_id, number, status, specs) VALUES (?, ?, ?, ?)"
                    : "UPDATE computers SET lab_id = ?, number = ?, status = ?, specs = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?";
                try (PreparedStatement save = connection.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)) {
                    save.setInt(1, request.labId());
                    save.setString(2, number);
                    save.setString(3, status);
                    save.setString(4, specs);
                    if (existingId != null) save.setLong(5, existingId);
                    if (save.executeUpdate() == 0) throw new Problem(404, "Computer not found.");
                    computerId = existingId == null ? generatedId(save) : existingId;
                }
                try (PreparedStatement delete = connection.prepareStatement("DELETE FROM applications WHERE computer_id = ?")) {
                    delete.setLong(1, computerId);
                    delete.executeUpdate();
                }
                try (PreparedStatement insert = connection.prepareStatement("INSERT INTO applications (computer_id, name, installed) VALUES (?, ?, ?)")) {
                    for (Application application : applications) {
                        insert.setLong(1, computerId);
                        insert.setString(2, application.name());
                        insert.setBoolean(3, application.installed());
                        insert.addBatch();
                    }
                    insert.executeBatch();
                }
                connection.commit();
            } catch (SQLException | RuntimeException error) {
                connection.rollback();
                if (error instanceof SQLException sql && sql.getErrorCode() == 1062) {
                    throw new Problem(409, "Use a unique computer number in this laboratory and unique application names.");
                }
                if (error instanceof SQLException sql && sql.getErrorCode() == 1452) throw new Problem(400, "Choose an existing laboratory.");
                throw error;
            }
            ctx.status(existingId == null ? 201 : 200).json(Map.of("id", Long.toString(computerId)));
        }
    }

    private static void removeComputer(Context ctx) throws SQLException {
        requireUser(ctx, "staff");
        try (Connection connection = Database.getConnection();
             PreparedStatement delete = connection.prepareStatement("DELETE FROM computers WHERE id = ?")) {
            delete.setLong(1, id(ctx.pathParam("id")));
            if (delete.executeUpdate() == 0) throw new Problem(404, "Computer not found.");
        }
        ctx.json(Map.of());
    }

    private static long generatedId(PreparedStatement insert) throws SQLException {
        try (ResultSet keys = insert.getGeneratedKeys()) {
            if (keys.next()) return keys.getLong(1);
        }
        throw new SQLException("No generated ID returned.");
    }
}
