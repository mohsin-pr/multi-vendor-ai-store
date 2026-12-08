import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const userSchema = new mongoose.Schema(
    {
        name:{
            type:String,
            required: [true, "Name is required"],
            trim: true,
        },
        email: {
            type: String,
            required: [true, "Email is required"],
            unique: true,
            lowercase: true,
            trim: true,
        },
        password:{
            type: String,
            required: [true, "Password is required"],
            minlength:6,
            select: false,
        },
        role: {
            type: String,
            enum:["buyer","seller","admin"],
            default:"buyer",
        },
    },
    { timestamps: true }
);
userSchema.methods.comparePassword = async function (enteredPassword) {
    return await bcrypt.compare(enteredPassword, this.password);
};
 
const User = mongoose.model("User", userSchema);
export default User;