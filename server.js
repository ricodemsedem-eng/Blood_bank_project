// 1. Load your secret database keys from your hidden .env file
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { Pool } = require('pg'); // This helps Node.js talk to PostgreSQL

const app = express();
const PORT = process.env.PORT || 5000;

// 2. Middleware setup (These handle requests before they reach your endpoints)
app.use(cors());          // Stops browsers from blocking your frontend teammates
app.use(express.json());  // Lets your backend read incoming JSON data easily

// 3. Connect to your database using the connection string from your .env file
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false } // Crucial for cloud database security
});

// 4. Your First Endpoint (Home Page)
// Go to http://localhost:5000/ in your browser to see this
app.get('/', (req, res) => {
  res.send('Blood Bank Backend is online and running! 🩸');
});

// 5. Your Second Endpoint (Get Inventory)
// Go to http://localhost:5000/api/inventory to see this
app.get('/api/inventory', async (req, res) => {
  try {
    // This sends a SQL command directly to your Supabase database
    const result = await pool.query('SELECT * FROM blood_inventory'); 
    
    // Send the database rows back to whoever requested them (like your frontend team)
    res.json(result.rows); 
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Database query failed' });
  }
});
// ==========================================
// NEW ROUTE: Add a new blood bag to inventory
// ==========================================
app.post('/api/inventory', async (req, res) => {
  // 1. Extract the data sent by the frontend from the "request body" (req.body)
  const { blood_type, volume_ml, expiry_date } = req.body;

  // 2. Simple validation: Make sure the frontend sent all required information
  if (!blood_type || !volume_ml || !expiry_date) {
    return res.status(400).json({ error: 'Please provide blood_type, volume_ml, and expiry_date' });
  }

  try {
    // 3. Write our SQL command using placeholders ($1, $2, $3) to prevent SQL Injection hacking
    const queryText = `
      INSERT INTO blood_inventory (blood_type, volume_ml, expiry_date)
      VALUES ($1, $2, $3)
      RETURNING *; 
    `;
    // (RETURNING * tells Postgres to send back the newly created row, including its automatic ID)

    const values = [blood_type, volume_ml, expiry_date];

    // 4. Execute the query
    const result = await pool.query(queryText, values);

    // 5. Send back the newly added blood bag data with a "201 Created" success status
    res.status(201).json({
      message: 'Blood bag added successfully! 🩸',
      data: result.rows[0]
    });

  } catch (error) {
    console.error('Error inserting blood bag:', error);
    res.status(500).json({ error: 'Database query failed' });
  }
});
// 6. Start the server so it listens for connections
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});