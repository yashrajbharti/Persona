import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpHandler;
import com.sun.net.httpserver.HttpServer;
import java.io.*;
import java.net.HttpURLConnection;
import java.net.InetSocketAddress;
import java.net.URL;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;

public class Server {
    private static final int PORT = 8081;

    public static void main(String[] args) throws IOException {
        HttpServer server = HttpServer.create(new InetSocketAddress(PORT), 0);
        server.createContext("/", new StaticFileHandler());
        server.createContext("/api/generate", new GenerateHandler());
        server.setExecutor(null); // default executor
        System.out.println("Java Backend Server running on port " + PORT + "...");
        server.start();
    }

    static class StaticFileHandler implements HttpHandler {
        @Override
        public void handle(HttpExchange exchange) throws IOException {
            String method = exchange.getRequestMethod();
            if (method.equalsIgnoreCase("OPTIONS")) {
                sendCorsHeaders(exchange);
                exchange.sendResponseHeaders(200, -1);
                return;
            }

            if (!method.equalsIgnoreCase("GET")) {
                exchange.sendResponseHeaders(405, -1);
                return;
            }

            String pathStr = exchange.getRequestURI().getPath();
            if (pathStr.equals("/")) {
                pathStr = "index.html";
            } else if (pathStr.startsWith("/")) {
                pathStr = pathStr.substring(1);
            }

            // Secure path normalization to prevent path traversal attacks
            Path rootDir = Paths.get("./www").toAbsolutePath().normalize();
            Path filePath = rootDir.resolve(pathStr).normalize();
            if (!filePath.startsWith(rootDir)) {
                sendCorsHeaders(exchange);
                exchange.sendResponseHeaders(403, -1);
                return;
            }

            if (!Files.exists(filePath) || Files.isDirectory(filePath)) {
                String response = "404 Not Found";
                sendCorsHeaders(exchange);
                exchange.sendResponseHeaders(404, response.length());
                OutputStream os = exchange.getResponseBody();
                os.write(response.getBytes());
                os.close();
                return;
            }

            String contentType = getContentType(filePath.toString());
            byte[] fileBytes = Files.readAllBytes(filePath);

            sendCorsHeaders(exchange);
            exchange.getResponseHeaders().set("Content-Type", contentType);
            exchange.sendResponseHeaders(200, fileBytes.length);
            OutputStream os = exchange.getResponseBody();
            os.write(fileBytes);
            os.close();
        }
    }

    static class GenerateHandler implements HttpHandler {
        @Override
        public void handle(HttpExchange exchange) throws IOException {
            String method = exchange.getRequestMethod();
            if (method.equalsIgnoreCase("OPTIONS")) {
                sendCorsHeaders(exchange);
                exchange.sendResponseHeaders(200, -1);
                return;
            }

            if (!method.equalsIgnoreCase("POST")) {
                exchange.sendResponseHeaders(405, -1);
                return;
            }

            try {
                // Read request body
                InputStream is = exchange.getRequestBody();
                BufferedReader reader = new BufferedReader(new InputStreamReader(is, StandardCharsets.UTF_8));
                StringBuilder bodyBuilder = new StringBuilder();
                String line;
                while ((line = reader.readLine()) != null) {
                    bodyBuilder.append(line);
                }
                String body = bodyBuilder.toString();

                // Simple JSON parser for prompt and seed keys
                String prompt = parseJsonString(body, "prompt");
                String seed = parseJsonString(body, "seed");
                if (seed.isEmpty()) {
                    seed = String.valueOf((int) (Math.random() * 9999999));
                }

                // Query Pollinations AI from Java backend
                String queryUrl = "https://image.pollinations.ai/prompt/" + URLEncoder.encode(prompt, "UTF-8")
                        + "?width=512&height=512&nologo=true&model=flux&seed=" + seed;

                URL url = new URL(queryUrl);
                HttpURLConnection conn = (HttpURLConnection) url.openConnection();
                conn.setRequestMethod("GET");
                conn.setRequestProperty("User-Agent", "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko)");
                conn.setConnectTimeout(60000);
                conn.setReadTimeout(60000);

                int status = conn.getResponseCode();
                if (status >= 400) {
                    throw new IOException("Pollinations server responded with status: " + status);
                }

                // Read binary image response
                InputStream imgIs = conn.getInputStream();
                ByteArrayOutputStream bos = new ByteArrayOutputStream();
                byte[] buffer = new byte[4096];
                int bytesRead;
                while ((bytesRead = imgIs.read(buffer)) != -1) {
                    bos.write(buffer, 0, bytesRead);
                }
                byte[] imgBytes = bos.toByteArray();

                // Send response
                sendCorsHeaders(exchange);
                exchange.getResponseHeaders().set("Content-Type", "image/jpeg");
                exchange.sendResponseHeaders(200, imgBytes.length);
                OutputStream os = exchange.getResponseBody();
                os.write(imgBytes);
                os.close();

            } catch (Exception e) {
                String safeMsg = (e.getMessage() == null ? "Generation error" : e.getMessage())
                        .replace("\\", "\\\\").replace("\"", "\\\"");
                String errResponse = "{\"error\":\"" + safeMsg + "\"}";
                sendCorsHeaders(exchange);
                exchange.getResponseHeaders().set("Content-Type", "application/json");
                byte[] errBytes = errResponse.getBytes(StandardCharsets.UTF_8);
                exchange.sendResponseHeaders(500, errBytes.length);
                OutputStream os = exchange.getResponseBody();
                os.write(errBytes);
                os.close();
            }
        }
    }

    private static void sendCorsHeaders(HttpExchange exchange) {
        exchange.getResponseHeaders().set("Access-Control-Allow-Origin", "*");
        exchange.getResponseHeaders().set("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
        exchange.getResponseHeaders().set("Access-Control-Allow-Headers", "Content-Type");
    }

    private static String getContentType(String fileName) {
        if (fileName.endsWith(".html")) return "text/html; charset=utf-8";
        if (fileName.endsWith(".css")) return "text/css; charset=utf-8";
        if (fileName.endsWith(".js")) return "application/javascript; charset=utf-8";
        if (fileName.endsWith(".png")) return "image/png";
        if (fileName.endsWith(".jpg") || fileName.endsWith(".jpeg")) return "image/jpeg";
        if (fileName.endsWith(".webp")) return "image/webp";
        if (fileName.endsWith(".json")) return "application/json; charset=utf-8";
        return "application/octet-stream";
    }

    private static String parseJsonString(String json, String key) {
        String pattern = "\"" + key + "\"\\s*:\\s*\"([^\"]*)\"";
        java.util.regex.Pattern r = java.util.regex.Pattern.compile(pattern);
        java.util.regex.Matcher m = r.matcher(json);
        if (m.find()) {
            return m.group(1);
        }
        // Fallback for numbers
        pattern = "\"" + key + "\"\\s*:\\s*([0-9]+)";
        r = java.util.regex.Pattern.compile(pattern);
        m = r.matcher(json);
        if (m.find()) {
            return m.group(1);
        }
        return "";
    }
}
