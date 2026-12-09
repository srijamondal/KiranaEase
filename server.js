const express = require("express");
const multer = require("multer");
const cors = require("cors");

const app = express();

app.use(cors());
app.use(express.json());

const PORT = 3000;

app.get("/", (req, res) => {
    res.send("KiranaEase Backend is running!");
});

app.listen(PORT, () => {
    console.log(`KiranaEase server running on port ${PORT}`);
});