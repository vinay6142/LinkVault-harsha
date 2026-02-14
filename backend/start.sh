#!/bin/bash
# Production startup script for LinkVault backend

# Ensure uploads directory exists
mkdir -p uploads

# Start the server
node src/index.js
