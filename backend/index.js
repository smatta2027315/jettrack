// Purpose: Configure the Express API, mount feature routers, and start the JetTrack server.
const express = require('express');
const app = express();
const PORT = 3000;

// Parse request bodies so route handlers can read JSON and form-encoded input.
app.use(express.json());
app.use(express.urlencoded({ extended: true }));


// Load the API feature routers that own authentication, user, cadet, and record endpoints.
//const postsFeatures = require('./features/posts');
const authFeatures = require('./features/auth');
const usersFeatures = require('./features/users');
const cadetsFeatures = require('./features/cadets');
const recordsFeatures = require('./features/records');

//app.use('/api', postsFeatures);
app.use('/api/auth', authFeatures);
app.use('/api/users', usersFeatures);
app.use('/api/cadets', cadetsFeatures);
app.use('/api/records', recordsFeatures);

// Start listening for API requests on the configured port.
app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});
