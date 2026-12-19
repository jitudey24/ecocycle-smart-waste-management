import {Schema,model} from "mongoose";
const schema=new Schema({name:{type:String,required:true,trim:true,unique:true},description:{type:String,required:true},pricePerKg:{type:Number,required:true,min:0},isActive:{type:Boolean,default:true},imageUrl:String},{timestamps:true});
export const WasteCategory=model("WasteCategory",schema);