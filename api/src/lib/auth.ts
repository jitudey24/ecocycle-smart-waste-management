import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import mongoose from "mongoose";
import { env } from "../config/env.js";
const database=mongoose.connection.getClient().db();
if(!database) throw new Error("MongoDB database is not initialized");
export const auth=betterAuth({database:mongodbAdapter(database,{transaction:false}),baseURL:env.BETTER_AUTH_URL,secret:env.BETTER_AUTH_SECRET,trustedOrigins:[env.CLIENT_URL],emailAndPassword:{enabled:true},user:{additionalFields:{role:{type:"string",required:false,defaultValue:"CUSTOMER",input:false},isActive:{type:"boolean",required:false,defaultValue:true,input:false}}}});