const express = require("express");
const cors = require("cors");
require("dotenv").config();

const registerPublicRoutes = require("./routes/publicRoutes");
const registerEmployeeRoutes = require("./routes/employeeRoutes");
const registerProviderRoutes = require("./routes/providerRoutes");
const registerHrRoutes = require("./routes/hrRoutes");
const registerParentRoutes = require("./routes/parentRoutes");

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors({
    origin: "http://localhost:5173"
}));
app.use(express.json());

// Keep server.js focused on application setup. Feature routes live in routes/.
registerPublicRoutes(app);
registerEmployeeRoutes(app);
registerProviderRoutes(app);
registerHrRoutes(app);
registerParentRoutes(app);

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});
