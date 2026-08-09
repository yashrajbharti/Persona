FROM python:3.9-slim

WORKDIR /app

# Copy all project files into the container
COPY . .

# Expose port 8081 for the HTTP server
EXPOSE 8081

# Start the python backend/static server
CMD ["python", "server.py"]
