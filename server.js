
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import mysql from 'mysql2/promise';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static('public'));

const db = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    waitForConnections: true,
    connectionLimit: 10
});

// Estado de la API
app.get('/', (req, res) => {
    res.json({
        mensaje: 'API REST de Farmacia Innova',
        estado: 'OK'
    });
});

// Consultar medicamentos
app.get('/api/medicamentos', async (req, res) => {
    try {
        const [rows] = await db.execute(
            `SELECT cod_medicamento AS id,
                    nom_medicamento AS nombre,
                    precio_venta AS precio,
                    stock_act AS stock,
                    stock_min,
                    stock_max,
                    u_medida
             FROM medicamento
             ORDER BY cod_medicamento`
        );

        res.json(rows);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Error al consultar medicamentos' });
    }
});

// Consultar un medicamento
app.get('/api/medicamentos/:id', async (req, res) => {
    try {
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({ error: 'ID inválido' });
        }

        const [rows] = await db.execute(
            `SELECT cod_medicamento AS id,
                    nom_medicamento AS nombre,
                    precio_venta AS precio,
                    stock_act AS stock,
                    stock_min,
                    stock_max,
                    u_medida
             FROM medicamento
             WHERE cod_medicamento = ?`,
            [id]
        );

        if (!rows.length) {
            return res.status(404).json({ error: 'Medicamento no encontrado' });
        }

        res.json(rows[0]);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Error al consultar medicamento' });
    }
});

// Registrar medicamento
app.post('/api/medicamentos', async (req, res) => {
    try {
        const {
            nombre, precio, stock, stock_min, stock_max, u_medida
        } = req.body;

        if (
            typeof nombre !== 'string' || !nombre.trim() ||
            !Number.isFinite(Number(precio)) || Number(precio) < 0 ||
            !Number.isInteger(Number(stock)) || Number(stock) < 0 ||
            !Number.isInteger(Number(stock_min)) || Number(stock_min) < 0 ||
            !Number.isInteger(Number(stock_max)) || Number(stock_max) < 0 ||
            typeof u_medida !== 'string' || !u_medida.trim()
        ) {
            return res.status(400).json({
                error: 'Verifica nombre, precio, stock, stock mínimo, stock máximo y unidad de medida'
            });
        }

        if (nombre.trim().length > 30 || u_medida.trim().length > 30) {
            return res.status(400).json({ error: 'Nombre o unidad demasiado largos' });
        }

        if (Number(stock_min) > Number(stock_max)) {
            return res.status(400).json({ error: 'El stock mínimo no puede superar el máximo' });
        }

        const [result] = await db.execute(
            `INSERT INTO medicamento
             (nom_medicamento, precio_venta, stock_act, stock_min, stock_max, u_medida)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [
                nombre.trim(), Number(precio), Number(stock),
                Number(stock_min), Number(stock_max), u_medida.trim()
            ]
        );

        res.status(201).json({
            mensaje: 'Medicamento registrado correctamente',
            id: result.insertId
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Error al registrar medicamento' });
    }
});

// Actualizar medicamento
app.put('/api/medicamentos/:id', async (req, res) => {
    try {
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({ error: 'ID inválido' });
        }

        const campos = {
            nombre: 'nom_medicamento',
            precio: 'precio_venta',
            stock: 'stock_act',
            stock_min: 'stock_min',
            stock_max: 'stock_max',
            u_medida: 'u_medida'
        };

        const asignaciones = [];
        const valores = [];

        for (const [clave, columna] of Object.entries(campos)) {
            if (req.body[clave] !== undefined) {
                asignaciones.push(`${columna} = ?`);
                valores.push(
                    ['nombre', 'u_medida'].includes(clave)
                        ? String(req.body[clave]).trim()
                        : Number(req.body[clave])
                );
            }
        }

        if (!asignaciones.length) {
            return res.status(400).json({ error: 'No hay datos para actualizar' });
        }

        if (
            (req.body.nombre !== undefined &&
                (!req.body.nombre.trim() || req.body.nombre.length > 30)) ||
            (req.body.u_medida !== undefined &&
                (!req.body.u_medida.trim() || req.body.u_medida.length > 30)) ||
            ['precio', 'stock', 'stock_min', 'stock_max'].some(k =>
                req.body[k] !== undefined &&
                (!Number.isFinite(Number(req.body[k])) ||
                 Number(req.body[k]) < 0 ||
                 (k !== 'precio' && !Number.isInteger(Number(req.body[k]))))
            )
        ) {
            return res.status(400).json({ error: 'Datos de actualización inválidos' });
        }

        valores.push(id);

        const [result] = await db.execute(
            `UPDATE medicamento SET ${asignaciones.join(', ')}
             WHERE cod_medicamento = ?`,
            valores
        );

        if (!result.affectedRows) {
            return res.status(404).json({ error: 'Medicamento no encontrado' });
        }

        res.json({ mensaje: 'Medicamento actualizado correctamente' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Error al actualizar medicamento' });
    }
});

// Eliminar medicamento
app.delete('/api/medicamentos/:id', async (req, res) => {
    try {
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({ error: 'ID inválido' });
        }

        const [result] = await db.execute(
            'DELETE FROM medicamento WHERE cod_medicamento = ?',
            [id]
        );

        if (!result.affectedRows) {
            return res.status(404).json({ error: 'Medicamento no encontrado' });
        }

        res.json({ mensaje: 'Medicamento eliminado correctamente' });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            error: 'No se pudo eliminar. Comprueba si el medicamento tiene registros relacionados.'
        });
    }
});

app.listen(PORT, '0.0.0.0', () => {
    console.log(`API REST disponible en el puerto ${PORT}`);
});
