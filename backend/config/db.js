import mongoose from "mongoose";

const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("MongoDB connected");
  } catch (error) {
    console.error("Check the MongoDB connection settings.");
    process.exit(1);
  }
};

export default connectDB;
