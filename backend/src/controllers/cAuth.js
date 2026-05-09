import jwt from "jsonwebtoken";
import Colaborador from "../models/mColaboradores.js";
import bcrypt from 'bcrypt';

const authCtr = {};

authCtr.login = async (req, res) => {
  try {

    const { cedula, password, role } = req.body;

    const usuario = await Colaborador.findOne({ cedula: cedula });
    if (!usuario) {
      return res.status(404).json({
        message:
          "Cédula no encontrada, verifique la información. Por favor, inténtelo de nuevo.",
      });
    }
    // Si el intento es como operador: permitir login sin contraseña solo si el usuario es operario
    if (role === 'operador') {
      if (usuario.isAdmin === true) {
        return res.status(403).json({
          code: 'ADMIN_NOT_ALLOWED_AS_OPERATOR',
          message: 'La cédula pertenece a un administrador. No puede ser registrada como operador.',
        });
      }

      // Usuario es operario: emitir token y responder
      console.log(process.env.JWT_SECRET, "valor del jwt");
      const token = jwt.sign(
        { id: usuario._id, isAdmin: usuario.isAdmin },
        process.env.JWT_SECRET,
        {
          expiresIn: "24h",
        }
      );
      return res.status(200).json({
        token,
        message: "Login exitoso",
        status: 200,
        usuario: {
          id: usuario._id,
          cedula: usuario.cedula,
          nombre: usuario.nombre,
          isAdmin: usuario.isAdmin,
        },
      });
    }

    // Si el rol solicitado es administrador pero el usuario no es admin, bloquear antes de validar contraseña
    if (role === 'administrador' && usuario.isAdmin === false) {
      return res.status(403).json({
        code: 'NOT_ADMIN',
        message: 'La cédula pertenece a un operario. No puede iniciar sesión como administrador.',
      });
    }

    // Para accesos de administrador, validar contraseña
    const contrasena_coincide = await bcrypt.compare(password, usuario.clave);
    if (!contrasena_coincide) {
      return res.status(401).json({
        message: "Contraseña incorrecta. Por favor, inténtelo de nuevo.",
      });
    }

    // Emitir token para administrador
    console.log(process.env.JWT_SECRET, "valor del jwt");
    const token = jwt.sign(
      { id: usuario._id, isAdmin: usuario.isAdmin },
      process.env.JWT_SECRET,
      {
        expiresIn: "24h",
      }
    );

    return res.status(200).json({
      token,
      message: "Login exitoso",
      status: 200,
      usuario: {
        id: usuario._id,
        cedula: usuario.cedula,
        nombre: usuario.nombre,
        isAdmin: usuario.isAdmin,
      },
    });
  } catch (error) {
    console.error("Error al hacer login : " + error.message);
    return res.status(500).json({ message: 'Error interno del servidor' });
  }
};

export default authCtr;
