# Step 1: Base image
FROM node:20-slim

# Create and define the application directory
WORKDIR /app

# Copy root package files
COPY package*.json ./

# Install root dependencies (concurrently, etc.)
RUN npm install

# Copy backend and frontend source
COPY backend/ ./backend/
COPY frontend/ ./frontend/
COPY .env ./

# Build the frontend
WORKDIR /app/frontend
RUN npm install
RUN npm run build

# Back to root
WORKDIR /app

# Back to backend to install its deps
WORKDIR /app/backend
RUN npm install

# Expose the API port
EXPOSE 8080
ENV PORT=8080

# Start the server
CMD ["npm", "start"]
