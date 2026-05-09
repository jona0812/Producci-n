import jwt from 'jsonwebtoken';


export const verificarToken =  (req, res, next) => {
    const authHeader = req.headers.authorization;
    if (!authHeader) {
        return res.status(403).json({message: 'NO HAY TOKEN DE AUTENTICACION'});
    }
    try {
        const token = authHeader.split(' ')[1];
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.userId = decoded.id;
        next();

    } catch (error) {
        console.error("Error al verificar el token "+ error.message);
        if (error.name==='TokenExpiredError') {
            return res.status(401).json({message:' El token ha experiado, Inicia sesión de nuevo', body: [], status :401})
        }
        return res.status(401).json({message:'Token inválido', body: [] , status: 401})
        
    }
}