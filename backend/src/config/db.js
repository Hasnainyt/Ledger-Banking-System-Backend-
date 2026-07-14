const mongoose=require("mongoose")
function dbconnect(){
    mongoose.connect(process.env.MONGODB_URL)
    .then(()=>{
        console.log("server connected to db")
    })
    .catch(err=>{
        console.log("error db connection failed")
        console.error(err);
    })
}

module.exports=dbconnect