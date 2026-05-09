import Maquina from "../models/mMaquina.js";

const maquinasCtr = {};

maquinasCtr.getMaquinas = async (req, res) => {
  try {
    const maquinas = await Maquina.find();
    return res.status(200).json({ mensaje: "success", body: maquinas });
  } catch (error) {
    console.error("Error al obtener maquinas: " + error.message);
    return res.status(500).json({ mensaje: "Error del servidor" });
  }
};

export default maquinasCtr;
