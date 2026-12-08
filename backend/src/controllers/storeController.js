import Store from "../models/Store.js";

const makeSlug = (text) =>
    text
       .toLowerCase()
       .trim()
       .replace(/[^a-z0-9]+/g, "-")
       .replace(/^-|-$/g, "");

  export const createStore = async (req, res) => {
    try{
        const { storeName, description } = req.body;

        const existingStore = await Store.findOne({ ownerId: req.user._id });
        if (existingStore) {
            return res.status(400).json({ success: false,  message: "You already have a store"});
        }
        const  baseSlug = makeSlug(storeName) || "store";
        const slug = `${baseSlug}-${Date.now().toString().slice(-4)}`;

        const store = await Store.create({
            ownerId: req.user._id,
            storeName,
            slug,
            description,
        });
        
        res.status(201).json({ success: true, store });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
  };

  export const getMyStore = async (req, res) =>{
    try{
        const store = await Store.findOne({ ownerId: req.user._id });
        if(!store){
            return res.status(404).json({ success: false, message: "Store not found" });
        }
        res.json({ success: true, store });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
  };
