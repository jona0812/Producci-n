import axios from 'axios';


const granjasService = {};


granjasService.consultarGranjasActivas= async() => {

    try {
        
        let granjas = await axios.get('http://192.168.1.252:3000/granjas/get-granjas-produccion');
        
        return granjas.data;

    } catch (error) {

        console.error("Error al consultar las granjas activas service "+ error.message);
        return {status: 500, message:'Error al consultar las granjas service ', body: []}
        
    }
}


export default granjasService;