
import com.sun.net.httpserver.HttpServer;
import com.sun.net.httpserver.HttpExchange;
import java.io.IOException;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardOpenOption;
import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

public class server {

    private static final Path STUDENT_FILE =
            Path.of("placement_students.csv");

    private static final Path COMPANY_FILE =
            Path.of("placement_companies.json");

    public static void main(String[] args) throws IOException {

        HttpServer server = HttpServer.create(
                new InetSocketAddress(8080), 0);

        server.createContext("/api/status", exchange -> {
            if (!exchange.getRequestMethod().equals("GET")) {
                send(exchange, 405,
                        "{\"message\":\"Method not allowed\"}");
                return;
            }

            send(exchange, 200,
                    "{\"message\":\"Java server is running!\"}");
        });

        server.createContext("/api/student", exchange -> {
            if (!exchange.getRequestMethod().equals("POST")) {
                send(exchange, 405,
                        "{\"message\":\"Method not allowed\"}");
                return;
            }

            String body = readBody(exchange);

            try {
                Map<String, String> student =
                        parseSimpleJson(body);

                String header =
                        "Name,Roll Number,Branch,Year,CGPA,10th %,12th %,Backlogs\n";

                String line =
                        csv(student.get("name")) + "," +
                                csv(student.get("rollNumber")) + "," +
                                csv(student.get("branch")) + "," +
                                csv(student.get("year")) + "," +
                                csv(student.get("cgpa")) + "," +
                                csv(student.get("tenth")) + "," +
                                csv(student.get("twelfth")) + "," +
                                csv(student.get("backlogs")) + "\n";

                if (Files.notExists(STUDENT_FILE)
                        || Files.size(STUDENT_FILE) == 0) {
                    Files.writeString(STUDENT_FILE, header,
                            StandardOpenOption.CREATE,
                            StandardOpenOption.APPEND);
                }

                Files.writeString(STUDENT_FILE, line,
                        StandardOpenOption.CREATE,
                        StandardOpenOption.APPEND);

                System.out.println("Student data saved to CSV!");

                send(exchange, 200,
                        "{\"message\":\"Student data saved to CSV!\"}");

            } catch (Exception e) {
                e.printStackTrace();
                send(exchange, 400,
                        "{\"message\":\"Could not save student data.\"}");
            }
        });

        server.createContext("/api/companies", exchange -> {
            String method = exchange.getRequestMethod();

            if (method.equals("GET")) {
                String json = Files.exists(COMPANY_FILE)
                        ? Files.readString(COMPANY_FILE)
                        : "[]";

                send(exchange, 200, json);
                return;
            }

            if (method.equals("POST")) {
                String body = readBody(exchange);

                // Check that the submitted company data is a JSON array.
                if (!body.trim().startsWith("[")
                        || !body.trim().endsWith("]")) {
                    send(exchange, 400,
                            "{\"message\":\"Invalid company data.\"}");
                    return;
                }

                Files.writeString(COMPANY_FILE, body,
                        StandardOpenOption.CREATE,
                        StandardOpenOption.TRUNCATE_EXISTING);

                send(exchange, 200,
                        "{\"message\":\"Company criteria saved.\"}");
                return;
            }

            send(exchange, 405,
                    "{\"message\":\"Method not allowed\"}");
        });

        server.createContext("/api/eligibility", exchange -> {
            if (!exchange.getRequestMethod().equals("POST")) {
                send(exchange, 405,
                        "{\"message\":\"Method not allowed\"}");
                return;
            }

            try {
                Map<String, String> student =
                        parseSimpleJson(readBody(exchange));

                String companyJson = Files.exists(COMPANY_FILE)
                        ? Files.readString(COMPANY_FILE)
                        : "[]";

                List<Map<String, String>> companies =
                        parseCompanyArray(companyJson);

                StringBuilder results = new StringBuilder();
                results.append("{\"results\":[");

                for (int i = 0; i < companies.size(); i++) {
                    Map<String, String> company = companies.get(i);

                    List<String> reasons = new ArrayList<>();

                    double cgpa = number(student, "cgpa");
                    double tenth = number(student, "tenth");
                    double twelfth = number(student, "twelfth");
                    double backlogs = number(student, "backlogs");

                    if (cgpa < number(company, "minCgpa")) {
                        reasons.add("CGPA must be at least "
                                + company.get("minCgpa"));
                    }

                    if (tenth < number(company, "minTenth")) {
                        reasons.add("10th percentage must be at least "
                                + company.get("minTenth") + "%");
                    }

                    if (twelfth < number(company, "minTwelfth")) {
                        reasons.add("12th / Diploma percentage must be at least "
                                + company.get("minTwelfth") + "%");
                    }

                    if (backlogs > number(company, "maxBacklogs")) {
                        reasons.add("Maximum allowed active backlogs: "
                                + company.get("maxBacklogs"));
                    }

                    if (i > 0) {
                        results.append(",");
                    }

                    results.append("{\"companyName\":\"")
                            .append(jsonEscape(company.get("name")))
                            .append("\",\"eligible\":")
                            .append(reasons.isEmpty())
                            .append(",\"reasons\":[");

                    for (int j = 0; j < reasons.size(); j++) {
                        if (j > 0) {
                            results.append(",");
                        }

                        results.append("\"")
                                .append(jsonEscape(reasons.get(j)))
                                .append("\"");
                    }

                    results.append("]}");
                }

                results.append("]}");
                send(exchange, 200, results.toString());

            } catch (Exception e) {
                e.printStackTrace();
                send(exchange, 400,
                        "{\"message\":\"Eligibility check failed.\"}");
            }
        });

        server.start();

        System.out.println("Java server started!");
        System.out.println("Open http://localhost:8080/api/status");
    }

    private static String readBody(HttpExchange exchange)
            throws IOException {
        return new String(
                exchange.getRequestBody().readAllBytes(),
                StandardCharsets.UTF_8);
    }

    private static void send(
            HttpExchange exchange, int status, String response)
            throws IOException {

        exchange.getResponseHeaders().set(
                "Content-Type", "application/json; charset=UTF-8");

        exchange.getResponseHeaders().set(
                "Access-Control-Allow-Origin", "*");

        exchange.getResponseHeaders().set(
                "Access-Control-Allow-Methods", "GET, POST, OPTIONS");

        exchange.getResponseHeaders().set(
                "Access-Control-Allow-Headers", "Content-Type");

        byte[] data = response.getBytes(StandardCharsets.UTF_8);

        exchange.sendResponseHeaders(status, data.length);

        try (OutputStream output = exchange.getResponseBody()) {
            output.write(data);
        }
    }

    private static String csv(String value) {
        if (value == null) {
            value = "";
        }

        return "\"" + value.replace("\"", "\"\"") + "\"";
    }

    private static double number(
            Map<String, String> data, String key) {
        try {
            return Double.parseDouble(data.get(key));
        } catch (Exception e) {
            return 0;
        }
    }

    private static Map<String, String> parseSimpleJson(String json) {
        Map<String, String> values = new HashMap<>();

        Pattern pattern = Pattern.compile(
                "\"([^\"]+)\"\\s*:\\s*(\"((?:\\\\.|[^\"\\\\])*)\"|[^,}\\s]+)");

        Matcher matcher = pattern.matcher(json);

        while (matcher.find()) {
            String value = matcher.group(3) != null
                    ? matcher.group(3)
                    : matcher.group(2);

            values.put(matcher.group(1), value);
        }

        return values;
    }

    private static List<Map<String, String>> parseCompanyArray(
            String json) {

        List<Map<String, String>> list = new ArrayList<>();

        Pattern objectPattern = Pattern.compile("\\{([^{}]*)\\}");
        Matcher matcher = objectPattern.matcher(json);

        while (matcher.find()) {
            list.add(parseSimpleJson(matcher.group()));
        }

        return list;
    }

    private static String jsonEscape(String value) {
        if (value == null) {
            return "";
        }

        return value.replace("\\", "\\\\")
                .replace("\"", "\\\"")
                .replace("\n", "\\n")
                .replace("\r", "\\r");
    }
}
