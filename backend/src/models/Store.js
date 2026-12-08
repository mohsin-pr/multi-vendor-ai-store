import mongoose from "mongoose";

const storeSchema = new mongoose.Schema(
    {
        ownerId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            unique: true,
        },
        storeName: {
            type: String,
            required: [true, "Store name is required"],
            trim: true,
        },
        slug: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true,
        },
        description: {
            type: String,
            default:"",
            trim: true,
        },
        isActive: {
            type: Boolean,
            default: true,
        },
    },
    {timestamps: true }
);

const Store = mongoose.model("Store", storeSchema);
export default Store;
