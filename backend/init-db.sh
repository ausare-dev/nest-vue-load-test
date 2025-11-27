#!/bin/sh
echo "Waiting for database to be ready..."
sleep 5

echo "Running database seed..."
npm run seed:run

echo "Database initialization complete!"

