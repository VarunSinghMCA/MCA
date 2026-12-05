import express from "express";
import cors from "cors";
import bodyParser from "body-parser";
import dotenv from "dotenv";
import db from "./db/db.js";


dotenv.config();


const app = express();
app.use(cors());
app.use(bodyParser.json());

app.get("/movies", (req, res) => {
  db.query("SELECT * FROM movies", (err, results) => {
    if (err) return res.status(500).send(err);
    res.json(results);
  });
});

app.post("/movies", (req, res) => {
  const { title, director, genre, release_year, rating } = req.body;
  const sql = "INSERT INTO movies (title, director, genre, release_year, rating) VALUES (?, ?, ?, ?, ?)";
  db.query(sql, [title, director, genre, release_year, rating], (err, result) => {
    if (err) return res.status(500).send(err);
    res.json({ id: result.insertId, ...req.body });
  });
});

app.put("/movies/:id", (req, res) => {
  const { id } = req.params;
  const { title, director, genre, release_year, rating } = req.body;
  const sql = "UPDATE movies SET title=?, director=?, genre=?, release_year=?, rating=? WHERE id=?";
  db.query(sql, [title, director, genre, release_year, rating, id], (err, result) => {
    if (err) return res.status(500).send(err);
    res.json({ message: "Movie updated successfully" });
  });
});

app.delete("/movies/:id", (req, res) => {
  const { id } = req.params;
  const sql = "DELETE FROM movies WHERE id=?";
  db.query(sql, [id], (err, result) => {
    if (err) return res.status(500).send(err);
    res.json({ message: "Movie deleted successfully" });
  });
});

app.listen(5000, () => {
  console.log("Server running on http://localhost:5432");
});
