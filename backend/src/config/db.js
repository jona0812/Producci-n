import mongoose from 'mongoose';

const connectDB = async () => {
    try {
        console.log("aca" , process.env.MONGO_URI);
        const conn = await mongoose.connect(process.env.MONGO_URI);
        console.log(`MongoDB conectado: ${process.env.MONGO_URI}`);
        
    } catch (error) {

        console.error(`Error al conectar con mongo: ${error.message}`);
        process.exit(1);
        
    }


}

export default connectDB;