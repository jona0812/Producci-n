import app from './app.js';
import connectDB from './config/db.js';
import dotenv from 'dotenv';
dotenv.config();

const port = process.env.PORT ?? 3000;
console.log(process.env.PORT, "MMMM");

connectDB();
/* Arranque del servidor */
app.listen(port , () => {
    
    console.log(`Servidor escuchando en http://localhost:${port}`);

});
